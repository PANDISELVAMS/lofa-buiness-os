import Expense from "../models/Expense.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getPagination, buildPaginationMeta } from "../utils/pagination.js";

export const getExpenses = asyncHandler(async (req, res) => {
  const query = { organization: req.user.organization };
  const { page, limit, skip } = getPagination(req.query);

  const [expenses, total] = await Promise.all([
    Expense.find(query).sort({ date: -1 }).skip(skip).limit(limit),
    Expense.countDocuments(query),
  ]);

  res.status(200).json({ success: true, count: expenses.length, expenses, pagination: buildPaginationMeta(total, page, limit) });
});

export const createExpense = asyncHandler(async (req, res) => {
  const { title, category, amount, date, notes } = req.body;
  if (!title || !amount || amount <= 0) {
    return res.status(400).json({ success: false, message: "Title and a positive amount are required" });
  }

  const expense = await Expense.create({
    organization: req.user.organization,
    createdBy: req.user._id,
    title,
    category,
    amount,
    date,
    notes,
  });

  res.status(201).json({ success: true, expense });
});

export const updateExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!expense) return res.status(404).json({ success: false, message: "Expense not found" });

  if (req.body.amount !== undefined && req.body.amount <= 0) {
    return res.status(400).json({ success: false, message: "Amount must be positive" });
  }

  const fields = ["title", "category", "amount", "date", "notes"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) expense[f] = req.body[f];
  });

  await expense.save();
  res.status(200).json({ success: true, expense });
});

export const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!expense) return res.status(404).json({ success: false, message: "Expense not found" });
  await expense.deleteOne();
  res.status(200).json({ success: true, message: "Expense deleted" });
});
