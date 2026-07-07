import Client from "../models/Client.js";
import Project from "../models/Project.js";
import Invoice from "../models/Invoice.js";
import Expense from "../models/Expense.js";
import Employee from "../models/Employee.js";
import Attendance from "../models/Attendance.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getWorkingDaysInMonth } from "../utils/attendanceHelpers.js";

// @desc    Get dashboard summary stats
// @route   GET /api/dashboard
// @access  Private
export const getDashboardStats = asyncHandler(async (req, res) => {
  const ownerId = req.user.organization;

  const [
    totalClients,
    totalProjects,
    projectsByStatus,
    recentProjects,
    recentClients,
    collectedAgg,
    pendingInvoices,
    expenses,
  ] = await Promise.all([
    Client.countDocuments({ organization: ownerId }),
    Project.countDocuments({ organization: ownerId }),
    Project.aggregate([
      { $match: { organization: ownerId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Project.find({ organization: ownerId }).sort({ createdAt: -1 }).limit(5).populate("client", "name"),
    Client.find({ organization: ownerId }).sort({ createdAt: -1 }).limit(5),
    // Revenue = actual money collected (amountPaid) across ALL invoices, regardless
    // of current status - a "Partial" invoice's collected portion still counts.
    Invoice.aggregate([
      { $match: { organization: ownerId } },
      { $group: { _id: null, total: { $sum: "$amountPaid" } } },
    ]),
    Invoice.aggregate([
      { $match: { organization: ownerId, status: { $in: ["Pending", "Overdue", "Partial"] } } },
      { $group: { _id: null, total: { $sum: { $subtract: ["$amount", "$amountPaid"] } } } },
    ]),
    Expense.aggregate([{ $match: { organization: ownerId } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
  ]);

  const revenue = collectedAgg[0]?.total || 0;
  const pendingPayments = pendingInvoices[0]?.total || 0;
  const totalExpenses = expenses[0]?.total || 0;
  const profit = revenue - totalExpenses;

  const statusMap = { Pending: 0, "In Progress": 0, Completed: 0 };
  projectsByStatus.forEach((s) => {
    statusMap[s._id] = s.count;
  });

  const recentActivities = [
    ...recentProjects.map((p) => ({
      type: "project",
      message: `Project "${p.projectName}" (${p.client?.name || "Unknown"}) - ${p.status}`,
      date: p.createdAt,
    })),
    ...recentClients.map((c) => ({
      type: "client",
      message: `New client added: ${c.name}`,
      date: c.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 8);

  res.status(200).json({
    success: true,
    stats: {
      totalClients,
      totalProjects,
      revenue,
      expenses: totalExpenses,
      profit,
      pendingPayments,
      projectsByStatus: statusMap,
    },
    recentActivities,
  });
});

// @desc    Attendance overview for the admin dashboard - per active employee,
//          shows present days so far this month, working days elapsed so far,
//          the prorated ("as of today") salary, and their full base monthly salary
//          side by side.
// @route   GET /api/dashboard/attendance-overview
export const getAttendanceOverview = asyncHandler(async (req, res) => {
  const orgId = req.user.organization;
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const today = now.getDate();

  const { workingDays: workingDaysInMonth } = getWorkingDaysInMonth(year, month);

  // Working days elapsed so far this month (1st through today, excluding Sundays)
  let workingDaysTillToday = 0;
  for (let d = 1; d <= today; d++) {
    if (new Date(year, month - 1, d).getDay() !== 0) workingDaysTillToday++;
  }

  const employees = await Employee.find({ organization: orgId, status: "active" });
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month - 1, today, 23, 59, 59);

  const overview = await Promise.all(
    employees.map(async (emp) => {
      const records = await Attendance.find({
        employee: emp._id,
        organization: orgId,
        date: { $gte: monthStart, $lte: monthEnd },
      });

      const presentDays = records.filter((r) => r.status === "Present").length;
      const halfDays = records.filter((r) => r.status === "Half Day").length;
      const effectivePresentDays = presentDays + halfDays * 0.5;

      const perDayRate = workingDaysInMonth > 0 ? emp.salary / workingDaysInMonth : 0;
      const salaryTillDate = Math.round(perDayRate * effectivePresentDays * 100) / 100;

      return {
        employeeId: emp._id,
        name: emp.name,
        presentDaysTillToday: effectivePresentDays,
        workingDaysTillToday,
        salaryTillDate,
        baseSalary: emp.salary,
      };
    })
  );

  res.status(200).json({ success: true, month, year, today, workingDaysInMonth, overview });
});