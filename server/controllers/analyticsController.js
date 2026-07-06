import Invoice from "../models/Invoice.js";
import Expense from "../models/Expense.js";
import Client from "../models/Client.js";
import Project from "../models/Project.js";
import asyncHandler from "../utils/asyncHandler.js";

// @desc    Monthly revenue vs expense trend (last 6 months)
// @route   GET /api/analytics/revenue-expense
export const getRevenueExpenseTrend = asyncHandler(async (req, res) => {
  const ownerId = req.user.organization;
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);

  const [revenueByMonth, expenseByMonth] = await Promise.all([
    Invoice.aggregate([
      { $match: { organization: ownerId, status: "Paid", createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          total: { $sum: "$amount" },
        },
      },
    ]),
    Expense.aggregate([
      { $match: { organization: ownerId, date: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: "$date" }, month: { $month: "$date" } },
          total: { $sum: "$amount" },
        },
      },
    ]),
  ]);

  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    months.push({ year: d.getFullYear(), month: d.getMonth() + 1, label: d.toLocaleString("default", { month: "short" }) });
  }

  const findTotal = (arr, y, m) => arr.find((x) => x._id.year === y && x._id.month === m)?.total || 0;

  const labels = months.map((m) => m.label);
  const revenue = months.map((m) => findTotal(revenueByMonth, m.year, m.month));
  const expenses = months.map((m) => findTotal(expenseByMonth, m.year, m.month));

  res.status(200).json({ success: true, labels, revenue, expenses });
});

// @desc    Client growth over time (clients added per month, last 6 months)
// @route   GET /api/analytics/client-growth
export const getClientGrowth = asyncHandler(async (req, res) => {
  const ownerId = req.user.organization;
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);

  const growth = await Client.aggregate([
    { $match: { organization: ownerId, createdAt: { $gte: sixMonthsAgo } } },
    {
      $group: {
        _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
        count: { $sum: 1 },
      },
    },
  ]);

  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    months.push({ year: d.getFullYear(), month: d.getMonth() + 1, label: d.toLocaleString("default", { month: "short" }) });
  }

  const labels = months.map((m) => m.label);
  const data = months.map(
    (m) => growth.find((g) => g._id.year === m.year && g._id.month === m.month)?.count || 0
  );

  res.status(200).json({ success: true, labels, data });
});

// @desc    Project analytics - counts by status and priority
// @route   GET /api/analytics/projects
export const getProjectAnalytics = asyncHandler(async (req, res) => {
  const ownerId = req.user.organization;

  const [byStatus, byPriority] = await Promise.all([
    Project.aggregate([{ $match: { organization: ownerId } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
    Project.aggregate([{ $match: { organization: ownerId } }, { $group: { _id: "$priority", count: { $sum: 1 } } }]),
  ]);

  res.status(200).json({ success: true, byStatus, byPriority });
});

// @desc    Client status breakdown (active/inactive/lead)
// @route   GET /api/analytics/clients
export const getClientAnalytics = asyncHandler(async (req, res) => {
  const byStatus = await Client.aggregate([
    { $match: { organization: req.user.organization } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  res.status(200).json({ success: true, byStatus });
});
