import Employee from "../models/Employee.js";
import Task from "../models/Task.js";
import Attendance from "../models/Attendance.js";
import Organization from "../models/Organization.js";
import asyncHandler from "../utils/asyncHandler.js";
import { recalculateProjectProgress } from "../utils/projectProgress.js";
import { getWorkingDaysInMonth } from "../utils/attendanceHelpers.js";
import { generateReportPDF } from "../utils/generateReportPDF.js";

export const requireEmployeeRecord = asyncHandler(async (req, res, next) => {
  const employee = await Employee.findOne({ userAccount: req.user._id, organization: req.user.organization });
  if (!employee) {
    return res.status(403).json({
      success: false,
      message: "Your account isn't linked to an employee record. Contact your admin.",
    });
  }
  req.employee = employee;
  next();
});

export const getMyTasks = asyncHandler(async (req, res) => {
  const tasks = await Task.find({ assignedTo: req.employee._id, organization: req.user.organization })
    .populate("project", "projectName")
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: tasks.length, tasks });
});

export const updateMyTaskStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!["Pending", "In Progress", "Completed"].includes(status)) {
    return res.status(400).json({ success: false, message: "Invalid status" });
  }

  const task = await Task.findOne({ _id: req.params.id, assignedTo: req.employee._id, organization: req.user.organization });
  if (!task) {
    return res.status(404).json({ success: false, message: "Task not found or not assigned to you" });
  }

  task.status = status;
  await task.save();

  if (task.project) await recalculateProjectProgress(task.project);

  res.status(200).json({ success: true, task });
});

// @desc    Employee adds a comment on one of THEIR OWN tasks (e.g. to raise a doubt)
// @route   POST /api/portal/my-tasks/:id/comments
export const addMyTaskComment = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text?.trim()) return res.status(400).json({ success: false, message: "Comment text is required" });

  const task = await Task.findOne({ _id: req.params.id, assignedTo: req.employee._id, organization: req.user.organization });
  if (!task) return res.status(404).json({ success: false, message: "Task not found or not assigned to you" });

  task.comments.push({
    text: text.trim(),
    author: req.user._id,
    authorName: req.user.name,
    authorRole: req.user.role,
  });
  await task.save();

  res.status(201).json({ success: true, comments: task.comments });
});

export const markMyAttendance = asyncHandler(async (req, res) => {
  const { date, status } = req.body;
  if (!date) return res.status(400).json({ success: false, message: "Date is required" });
  if (!["Present", "Half Day", "Leave"].includes(status)) {
    return res.status(400).json({ success: false, message: "You can only self-report Present, Half Day, or Leave" });
  }

  const day = new Date(date);
  day.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const gracePeriodDays = 2;
  const earliestAllowed = new Date(today);
  earliestAllowed.setDate(earliestAllowed.getDate() - gracePeriodDays);

  if (day > today) {
    return res.status(400).json({ success: false, message: "You cannot mark attendance for a future date" });
  }
  if (day < earliestAllowed) {
    return res.status(400).json({
      success: false,
      message: `You can only self-mark attendance for today or the last ${gracePeriodDays} days. Ask your admin to update older records.`,
    });
  }

  const record = await Attendance.findOneAndUpdate(
    { employee: req.employee._id, date: day },
    { status, organization: req.user.organization, markedBy: req.user._id, employee: req.employee._id, date: day },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.status(200).json({ success: true, record });
});

export const getMyAttendance = asyncHandler(async (req, res) => {
  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59);

  const records = await Attendance.find({
    employee: req.employee._id,
    organization: req.user.organization,
    date: { $gte: start, $lte: end },
  }).sort({ date: 1 });

  const { totalDays, workingDays } = getWorkingDaysInMonth(year, month);
  const presentDays = records.filter((r) => r.status === "Present").length;
  const halfDays = records.filter((r) => r.status === "Half Day").length;
  const leaveDays = records.filter((r) => r.status === "Leave").length;
  const markedWorkingDays = records.filter((r) => new Date(r.date).getDay() !== 0).length;

  res.status(200).json({
    success: true,
    month,
    year,
    totalDaysInMonth: totalDays,
    workingDaysInMonth: workingDays,
    presentDays,
    halfDays,
    leaveDays,
    unmarkedWorkingDays: Math.max(workingDays - markedWorkingDays, 0),
    records,
  });
});

// @desc    Employee downloads their own salary/attendance report as PDF for a month
// @route   GET /api/portal/my-salary-report?month=&year=
export const downloadMySalaryReport = asyncHandler(async (req, res) => {
  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();

  const { workingDays } = getWorkingDaysInMonth(year, month);
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59);

  const records = await Attendance.find({
    employee: req.employee._id,
    organization: req.user.organization,
    date: { $gte: start, $lte: end },
  }).sort({ date: 1 });

  const presentDays = records.filter((r) => r.status === "Present").length;
  const halfDays = records.filter((r) => r.status === "Half Day").length;
  const absentDays = records.filter((r) => r.status === "Absent").length;
  const leaveDays = records.filter((r) => r.status === "Leave").length;

  const effectivePresentDays = presentDays + halfDays * 0.5;
  const perDayRate = workingDays > 0 ? req.employee.salary / workingDays : 0;
  const calculatedSalary = Math.round(perDayRate * effectivePresentDays * 100) / 100;

  const organization = await Organization.findById(req.user.organization);
  const monthLabel = new Date(year, month - 1, 1).toLocaleString("default", { month: "long", year: "numeric" });

  generateReportPDF(
    {
      title: `Salary Report - ${monthLabel}`,
      owner: organization,
      summaryLines: [
        `Employee: ${req.employee.name}`,
        `Base Monthly Salary: $${req.employee.salary}`,
        `Calculated Salary: $${calculatedSalary}`,
      ],
      columns: ["Metric", "Value"],
      columnWidths: [60, 40],
      align: ["left", "right"],
      rows: [
        ["Working Days in Month", workingDays],
        ["Present Days", presentDays],
        ["Half Days", halfDays],
        ["Absent Days", absentDays],
        ["Leave Days", leaveDays],
        ["Per-Day Rate", `$${Math.round(perDayRate * 100) / 100}`],
        ["Calculated Salary", `$${calculatedSalary}`],
      ],
    },
    res,
    `salary-report-${monthLabel.replace(" ", "-")}`
  );
});

// @desc    Employee downloads a report of their assigned tasks grouped by project
// @route   GET /api/portal/my-task-report
export const downloadMyTaskReport = asyncHandler(async (req, res) => {
  const tasks = await Task.find({ assignedTo: req.employee._id, organization: req.user.organization })
    .populate("project", "projectName")
    .sort({ createdAt: -1 });

  const organization = await Organization.findById(req.user.organization);
  const completed = tasks.filter((t) => t.status === "Completed").length;

  generateReportPDF(
    {
      title: "My Task Report",
      owner: organization,
      summaryLines: [`Employee: ${req.employee.name}`, `Total Tasks: ${tasks.length}`, `Completed: ${completed}`],
      columns: ["Task", "Project", "Status", "Priority", "Due Date"],
      columnWidths: [30, 25, 18, 12, 15],
      align: ["left", "left", "center", "center", "right"],
      rows: tasks.map((t) => [
        t.title,
        t.project?.projectName || "-",
        t.status,
        t.priority,
        t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "-",
      ]),
    },
    res,
    "my-task-report"
  );
});
