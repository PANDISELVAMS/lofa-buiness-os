import Client from "../models/Client.js";
import Project from "../models/Project.js";
import Invoice from "../models/Invoice.js";
import Expense from "../models/Expense.js";
import Employee from "../models/Employee.js";
import Attendance from "../models/Attendance.js";
import Organization from "../models/Organization.js";
import asyncHandler from "../utils/asyncHandler.js";
import { generateReportPDF } from "../utils/generateReportPDF.js";
import { getWorkingDaysInMonth } from "../utils/attendanceHelpers.js";

export const getClientReport = asyncHandler(async (req, res) => {
  const orgId = req.user.organization;
  const [clients, organization] = await Promise.all([
    Client.find({ organization: orgId }).sort({ createdAt: -1 }),
    Organization.findById(orgId),
  ]);

  generateReportPDF(
    {
      title: "Client Report",
      owner: organization,
      summaryLines: [`Total Clients: ${clients.length}`],
      columns: ["Name", "Company", "Email", "Status"],
      columnWidths: [28, 27, 30, 15],
      align: ["left", "left", "left", "center"],
      rows: clients.map((c) => [c.name, c.company || "-", c.email || "-", c.status]),
    },
    res,
    "client-report"
  );
});

export const getProjectReport = asyncHandler(async (req, res) => {
  const orgId = req.user.organization;
  const [projects, organization] = await Promise.all([
    Project.find({ organization: orgId }).populate("client", "name").sort({ createdAt: -1 }),
    Organization.findById(orgId),
  ]);

  generateReportPDF(
    {
      title: "Project Report",
      owner: organization,
      summaryLines: [`Total Projects: ${projects.length}`],
      columns: ["Project", "Client", "Status", "Progress", "Priority"],
      columnWidths: [30, 25, 20, 12, 13],
      align: ["left", "left", "center", "center", "center"],
      rows: projects.map((p) => [p.projectName, p.client?.name || "-", p.status, `${p.progress}%`, p.priority]),
    },
    res,
    "project-report"
  );
});

export const getRevenueReport = asyncHandler(async (req, res) => {
  const orgId = req.user.organization;
  const [invoices, organization] = await Promise.all([
    Invoice.find({ organization: orgId }).populate("client", "name").sort({ createdAt: -1 }),
    Organization.findById(orgId),
  ]);
  const totalRevenue = invoices.filter((i) => i.status === "Paid").reduce((sum, i) => sum + i.amount, 0);

  generateReportPDF(
    {
      title: "Revenue Report",
      owner: organization,
      summaryLines: [`Total Collected: $${totalRevenue.toFixed(2)}`, `Total Invoices: ${invoices.length}`],
      columns: ["Invoice #", "Client", "Amount", "Status", "Due Date"],
      columnWidths: [20, 28, 18, 16, 18],
      align: ["left", "left", "right", "center", "right"],
      rows: invoices.map((i) => [
        i.invoiceNumber,
        i.client?.name || "-",
        `$${i.amount.toFixed(2)}`,
        i.status,
        new Date(i.dueDate).toLocaleDateString(),
      ]),
    },
    res,
    "revenue-report"
  );
});

export const getAnalyticsReport = asyncHandler(async (req, res) => {
  const orgId = req.user.organization;
  const [invoices, expenses, organization] = await Promise.all([
    Invoice.find({ organization: orgId, status: "Paid" }),
    Expense.find({ organization: orgId }),
    Organization.findById(orgId),
  ]);

  const totalRevenue = invoices.reduce((sum, i) => sum + i.amount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  generateReportPDF(
    {
      title: "Analytics Summary Report",
      owner: organization,
      summaryLines: [
        `Revenue: $${totalRevenue.toFixed(2)}`,
        `Expenses: $${totalExpenses.toFixed(2)}`,
        `Net Profit: $${(totalRevenue - totalExpenses).toFixed(2)}`,
      ],
      columns: ["Category", "Amount"],
      columnWidths: [65, 35],
      align: ["left", "right"],
      rows: expenses.map((e) => [e.category || "General", `$${e.amount.toFixed(2)}`]),
    },
    res,
    "analytics-report"
  );
});

// @desc    Pending Payment Report - every unsettled invoice (Pending/Overdue/Partial)
//          with its remaining balance, so collections follow-up has one clean list.
// @route   GET /api/reports/pending-payments
export const getPendingPaymentReport = asyncHandler(async (req, res) => {
  const orgId = req.user.organization;
  const [invoices, organization] = await Promise.all([
    Invoice.find({ organization: orgId, status: { $in: ["Pending", "Overdue", "Partial"] } })
      .populate("client", "name company email phone")
      .sort({ dueDate: 1 }),
    Organization.findById(orgId),
  ]);

  const totalOutstanding = invoices.reduce((sum, i) => sum + (i.amount - i.amountPaid), 0);

  generateReportPDF(
    {
      title: "Pending Payment Report",
      owner: organization,
      summaryLines: [
        `Total Outstanding: $${totalOutstanding.toFixed(2)}`,
        `Unsettled Invoices: ${invoices.length}`,
      ],
      columns: ["Invoice #", "Client", "Total", "Paid", "Remaining", "Due Date", "Status"],
      columnWidths: [14, 22, 13, 13, 14, 14, 10],
      align: ["left", "left", "right", "right", "right", "right", "center"],
      rows: invoices.map((i) => [
        i.invoiceNumber,
        i.client?.name || "-",
        `$${i.amount.toFixed(2)}`,
        `$${i.amountPaid.toFixed(2)}`,
        `$${(i.amount - i.amountPaid).toFixed(2)}`,
        new Date(i.dueDate).toLocaleDateString(),
        i.status,
      ]),
    },
    res,
    "pending-payment-report"
  );
});
export const getAttendanceReport = asyncHandler(async (req, res) => {
  const orgId = req.user.organization;
  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();

  const { workingDays } = getWorkingDaysInMonth(year, month);
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59);
  const monthLabel = new Date(year, month - 1, 1).toLocaleString("default", { month: "long", year: "numeric" });

  const [employees, organization] = await Promise.all([
    Employee.find({ organization: orgId, status: "active" }),
    Organization.findById(orgId),
  ]);

  const rows = await Promise.all(
    employees.map(async (emp) => {
      const records = await Attendance.find({ employee: emp._id, organization: orgId, date: { $gte: start, $lte: end } });
      const presentDays = records.filter((r) => r.status === "Present").length;
      const halfDays = records.filter((r) => r.status === "Half Day").length;
      const absentDays = records.filter((r) => r.status === "Absent").length;
      const leaveDays = records.filter((r) => r.status === "Leave").length;
      const effectivePresentDays = presentDays + halfDays * 0.5;
      const perDayRate = workingDays > 0 ? emp.salary / workingDays : 0;
      const calculatedSalary = Math.round(perDayRate * effectivePresentDays * 100) / 100;

      return [emp.name, presentDays, absentDays, leaveDays, `$${emp.salary}`, `$${calculatedSalary}`];
    })
  );

  generateReportPDF(
    {
      title: `Attendance & Salary Report - ${monthLabel}`,
      owner: organization,
      summaryLines: [`Working Days in Month: ${workingDays}`, `Employees: ${employees.length}`],
      columns: ["Employee", "Present", "Absent", "Leave", "Base Salary", "Calculated Salary"],
      columnWidths: [26, 12, 12, 12, 19, 19],
      align: ["left", "center", "center", "center", "right", "right"],
      rows,
    },
    res,
    `attendance-report-${monthLabel.replace(" ", "-")}`
  );
});