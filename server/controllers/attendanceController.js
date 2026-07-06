import Attendance from "../models/Attendance.js";
import Employee from "../models/Employee.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getWorkingDaysInMonth } from "../utils/attendanceHelpers.js";

export const markAttendance = asyncHandler(async (req, res) => {
  const { employee, date, status } = req.body;
  if (!employee || !date) {
    return res.status(400).json({ success: false, message: "Employee and date are required" });
  }

  const employeeDoc = await Employee.findOne({ _id: employee, organization: req.user.organization });
  if (!employeeDoc) return res.status(404).json({ success: false, message: "Employee not found" });

  const day = new Date(date);
  day.setHours(0, 0, 0, 0);

  const record = await Attendance.findOneAndUpdate(
    { employee, date: day },
    { status: status || "Present", organization: req.user.organization, markedBy: req.user._id, employee, date: day },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.status(200).json({ success: true, record });
});

export const getAttendanceForMonth = asyncHandler(async (req, res) => {
  const { employeeId } = req.params;
  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59);

  const records = await Attendance.find({
    employee: employeeId,
    organization: req.user.organization,
    date: { $gte: start, $lte: end },
  }).sort({ date: 1 });

  res.status(200).json({ success: true, records, month, year });
});

// @desc    Attendance summary + salary calculation based on WORKING days (Sundays excluded),
//          and explicit visibility into days that haven't been marked at all yet -
//          so an incomplete month never silently produces a near-zero salary figure.
// @route   GET /api/attendance/:employeeId/summary?month=7&year=2026
export const getAttendanceSummary = asyncHandler(async (req, res) => {
  const { employeeId } = req.params;
  const employee = await Employee.findOne({ _id: employeeId, organization: req.user.organization });
  if (!employee) return res.status(404).json({ success: false, message: "Employee not found" });

  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();

  const { totalDays, workingDays } = getWorkingDaysInMonth(year, month);

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59);

  const records = await Attendance.find({
    employee: employeeId,
    organization: req.user.organization,
    date: { $gte: start, $lte: end },
  });

  const presentDays = records.filter((r) => r.status === "Present").length;
  const halfDays = records.filter((r) => r.status === "Half Day").length;
  const absentDays = records.filter((r) => r.status === "Absent").length;
  const leaveDays = records.filter((r) => r.status === "Leave").length;
  const markedDays = records.length;

  // Only count unmarked WORKING days (Sundays are never "unmarked" - they're not workdays)
  const markedWorkingDays = records.filter((r) => new Date(r.date).getDay() !== 0).length;
  const unmarkedWorkingDays = Math.max(workingDays - markedWorkingDays, 0);

  const effectivePresentDays = presentDays + halfDays * 0.5;
  const perDayRate = workingDays > 0 ? employee.salary / workingDays : 0;
  const calculatedSalary = Math.round(perDayRate * effectivePresentDays * 100) / 100;

  res.status(200).json({
    success: true,
    month,
    year,
    totalDaysInMonth: totalDays,
    workingDaysInMonth: workingDays,
    presentDays,
    halfDays,
    absentDays,
    leaveDays,
    markedDays,
    unmarkedWorkingDays,
    isIncomplete: unmarkedWorkingDays > 0,
    baseSalary: employee.salary,
    perDayRate: Math.round(perDayRate * 100) / 100,
    calculatedSalary,
  });
});

export const deleteAttendance = asyncHandler(async (req, res) => {
  const record = await Attendance.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!record) return res.status(404).json({ success: false, message: "Record not found" });
  await record.deleteOne();
  res.status(200).json({ success: true, message: "Attendance record deleted" });
});

// @desc    Attendance overview for ALL employees for the admin dashboard - shows each
//          employee's days present so far this month, salary earned up to today
//          (based on working days elapsed), and their full base monthly salary.
// @route   GET /api/attendance/dashboard-summary?month=&year=
export const getDashboardAttendanceSummary = asyncHandler(async (req, res) => {
  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();
  const isCurrentMonth = month === now.getMonth() + 1 && year === now.getFullYear();

  const { workingDays: workingDaysInMonth } = getWorkingDaysInMonth(year, month);

  // Working days that have actually elapsed so far (up to and including today
  // if it's the current month; the full month if looking at a past month).
  const elapsedThroughDay = isCurrentMonth ? now.getDate() : new Date(year, month, 0).getDate();
  let workingDaysElapsed = 0;
  for (let d = 1; d <= elapsedThroughDay; d++) {
    if (new Date(year, month - 1, d).getDay() !== 0) workingDaysElapsed++;
  }

  const employees = await Employee.find({ organization: req.user.organization, status: "active" });

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59);

  const summary = await Promise.all(
    employees.map(async (emp) => {
      const records = await Attendance.find({
        employee: emp._id,
        organization: req.user.organization,
        date: { $gte: start, $lte: end },
      });

      const presentDays = records.filter((r) => r.status === "Present").length;
      const halfDays = records.filter((r) => r.status === "Half Day").length;
      const effectivePresentDays = presentDays + halfDays * 0.5;

      const perDayRate = workingDaysInMonth > 0 ? emp.salary / workingDaysInMonth : 0;
      const currentEarnedSalary = Math.round(perDayRate * effectivePresentDays * 100) / 100;

      return {
        employeeId: emp._id,
        name: emp.name,
        department: emp.department,
        presentDays,
        halfDays,
        workingDaysElapsed,
        workingDaysInMonth,
        fullMonthSalary: emp.salary,
        currentEarnedSalary,
      };
    })
  );

  res.status(200).json({ success: true, month, year, workingDaysInMonth, workingDaysElapsed, summary });
});
