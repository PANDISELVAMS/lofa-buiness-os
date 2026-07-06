import Client from "../models/Client.js";
import Project from "../models/Project.js";
import Invoice from "../models/Invoice.js";
import asyncHandler from "../utils/asyncHandler.js";
import { escapeRegex } from "../utils/validation.js";
import { getPagination, buildPaginationMeta } from "../utils/pagination.js";

// @desc    Get all clients (with search + pagination) - scoped to the whole organization
// @route   GET /api/clients?search=&status=&page=&limit=
export const getClients = asyncHandler(async (req, res) => {
  const { search, status } = req.query;
  const query = { organization: req.user.organization };
  const { page, limit, skip } = getPagination(req.query);

  if (status) query.status = status;
  if (search) {
    const safe = escapeRegex(search);
    query.$or = [
      { name: { $regex: safe, $options: "i" } },
      { email: { $regex: safe, $options: "i" } },
      { company: { $regex: safe, $options: "i" } },
    ];
  }

  const [clients, total] = await Promise.all([
    Client.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Client.countDocuments(query),
  ]);

  res.status(200).json({ success: true, count: clients.length, clients, pagination: buildPaginationMeta(total, page, limit) });
});

// @desc    Get single client with project history
// @route   GET /api/clients/:id
export const getClient = asyncHandler(async (req, res) => {
  const client = await Client.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!client) {
    return res.status(404).json({ success: false, message: "Client not found" });
  }

  const projects = await Project.find({ client: client._id }).sort({ createdAt: -1 });
  res.status(200).json({ success: true, client, projects });
});

// @desc    Create client
// @route   POST /api/clients
export const createClient = asyncHandler(async (req, res) => {
  const { name, email, phone, company, address, status } = req.body;

  if (!name) {
    return res.status(400).json({ success: false, message: "Client name is required" });
  }

  const client = await Client.create({
    organization: req.user.organization,
    createdBy: req.user._id,
    name,
    email,
    phone,
    company,
    address,
    status,
  });

  res.status(201).json({ success: true, client });
});

// @desc    Update client
// @route   PUT /api/clients/:id
export const updateClient = asyncHandler(async (req, res) => {
  let client = await Client.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!client) {
    return res.status(404).json({ success: false, message: "Client not found" });
  }

  const fields = ["name", "email", "phone", "company", "address", "status"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) client[f] = req.body[f];
  });

  await client.save();
  res.status(200).json({ success: true, client });
});

// @desc    Delete client - blocked if the client has linked projects or invoices,
//          so deleting a client can never silently orphan financial/project records.
// @route   DELETE /api/clients/:id
export const deleteClient = asyncHandler(async (req, res) => {
  const client = await Client.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!client) {
    return res.status(404).json({ success: false, message: "Client not found" });
  }

  const [projectCount, invoiceCount] = await Promise.all([
    Project.countDocuments({ client: client._id }),
    Invoice.countDocuments({ client: client._id }),
  ]);

  if (projectCount > 0 || invoiceCount > 0) {
    return res.status(400).json({
      success: false,
      message: `Cannot delete client with ${projectCount} linked project(s) and ${invoiceCount} linked invoice(s). Reassign or delete those first.`,
    });
  }

  await client.deleteOne();
  res.status(200).json({ success: true, message: "Client deleted" });
});

// @desc    Add note to client
// @route   POST /api/clients/:id/notes
export const addClientNote = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text) {
    return res.status(400).json({ success: false, message: "Note text is required" });
  }

  const client = await Client.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!client) {
    return res.status(404).json({ success: false, message: "Client not found" });
  }

  client.notes.unshift({ text, createdBy: req.user._id });
  await client.save();

  res.status(201).json({ success: true, notes: client.notes });
});
