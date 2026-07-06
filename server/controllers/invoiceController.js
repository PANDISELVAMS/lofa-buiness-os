import Invoice from "../models/Invoice.js";
import Payment from "../models/Payment.js";
import Organization from "../models/Organization.js";
import Client from "../models/Client.js";
import Project from "../models/Project.js";
import { getNextSequence } from "../models/Counter.js";
import asyncHandler from "../utils/asyncHandler.js";
import { generateInvoicePDF } from "../utils/generateInvoicePDF.js";
import { getPagination, buildPaginationMeta } from "../utils/pagination.js";
import { assertBelongsToOrg } from "../utils/orgOwnership.js";

const computeTotal = (items, gstPercent = 0) => {
  const subtotal = items.reduce((sum, i) => sum + i.quantity * i.rate, 0);
  return subtotal + (subtotal * gstPercent) / 100;
};

// Gap-free, non-reusable invoice numbers via an atomic per-organization counter -
// deleting an invoice never frees up its number for reuse (important for GST audit trails).
const generateInvoiceNumber = async (organizationId) => {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(organizationId, `invoice-${year}`);
  return `INV-${year}-${String(seq).padStart(4, "0")}`;
};

export const getInvoices = asyncHandler(async (req, res) => {
  const { status, client } = req.query;
  const query = { organization: req.user.organization };
  const { page, limit, skip } = getPagination(req.query);

  if (status) query.status = status;
  if (client) query.client = client;

  const [invoices, total] = await Promise.all([
    Invoice.find(query).populate("client", "name company").sort({ createdAt: -1 }).skip(skip).limit(limit),
    Invoice.countDocuments(query),
  ]);

  res.status(200).json({ success: true, count: invoices.length, invoices, pagination: buildPaginationMeta(total, page, limit) });
});

export const getInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOne({ _id: req.params.id, organization: req.user.organization }).populate(
    "client",
    "name company email address"
  );
  if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found" });

  const payments = await Payment.find({ invoice: invoice._id }).sort({ paidAt: -1 });
  res.status(200).json({ success: true, invoice, payments });
});

export const createInvoice = asyncHandler(async (req, res) => {
  const { client, project, items, gstPercent, dueDate, notes, status } = req.body;

  if (!client || !items || items.length === 0 || !dueDate) {
    return res.status(400).json({ success: false, message: "Client, items and due date are required" });
  }
  if (items.some((i) => i.rate < 0 || i.quantity < 1)) {
    return res.status(400).json({ success: false, message: "Item rate/quantity must be positive" });
  }

  await assertBelongsToOrg(Client, client, req.user.organization, "Client");
  await assertBelongsToOrg(Project, project, req.user.organization, "Project");

  const amount = computeTotal(items, gstPercent || 0);
  const invoiceNumber = await generateInvoiceNumber(req.user.organization);

  const invoice = await Invoice.create({
    organization: req.user.organization,
    createdBy: req.user._id,
    invoiceNumber,
    client,
    project,
    items,
    gstPercent: gstPercent || 0,
    amount,
    dueDate,
    notes,
    status: status || "Pending",
  });

  res.status(201).json({ success: true, invoice });
});

export const updateInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found" });

  if (req.body.client) await assertBelongsToOrg(Client, req.body.client, req.user.organization, "Client");
  if (req.body.project) await assertBelongsToOrg(Project, req.body.project, req.user.organization, "Project");

  const fields = ["client", "project", "items", "gstPercent", "dueDate", "notes", "status"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) invoice[f] = req.body[f];
  });

  if (req.body.items || req.body.gstPercent !== undefined) {
    invoice.amount = computeTotal(invoice.items, invoice.gstPercent);
  }

  await invoice.save();
  res.status(200).json({ success: true, invoice });
});

// @desc    Delete invoice - cascades to its payment history (payments are meaningless
//          without the invoice they were recorded against).
export const deleteInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found" });

  await Payment.deleteMany({ invoice: invoice._id });
  await invoice.deleteOne();
  res.status(200).json({ success: true, message: "Invoice and its payment history deleted" });
});

// @desc    Download invoice as PDF (branded with the organization's business details)
// @route   GET /api/invoices/:id/pdf
export const downloadInvoicePDF = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOne({ _id: req.params.id, organization: req.user.organization }).populate(
    "client",
    "name company email address"
  );
  if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found" });

  const organization = await Organization.findById(req.user.organization);
  generateInvoicePDF(invoice, organization, res);
});

// @desc    Record a payment against an invoice.
//          Overpayment is rejected outright rather than silently accepted, and the
//          invoice status now distinguishes Partial from fully Paid.
// @route   POST /api/invoices/:id/payments
export const recordPayment = asyncHandler(async (req, res) => {
  const { amount, method } = req.body;
  const invoice = await Invoice.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found" });

  if (!amount || amount <= 0) {
    return res.status(400).json({ success: false, message: "A valid payment amount is required" });
  }

  const remaining = Math.round((invoice.amount - invoice.amountPaid) * 100) / 100;
  if (amount > remaining) {
    return res.status(400).json({
      success: false,
      message: `Payment of $${amount} exceeds the remaining balance of $${remaining}`,
    });
  }

  const payment = await Payment.create({
    organization: req.user.organization,
    recordedBy: req.user._id,
    invoice: invoice._id,
    client: invoice.client,
    amount,
    method,
  });

  invoice.amountPaid = Math.round((invoice.amountPaid + amount) * 100) / 100;
  invoice.status = invoice.amountPaid >= invoice.amount ? "Paid" : "Partial";
  await invoice.save();

  res.status(201).json({ success: true, payment, invoiceStatus: invoice.status, amountPaid: invoice.amountPaid });
});
