import Employee from "../models/Employee.js";
import User from "../models/User.js";
import Task from "../models/Task.js";
import Attendance from "../models/Attendance.js";
import asyncHandler from "../utils/asyncHandler.js";
import { escapeRegex } from "../utils/validation.js";
import { getPagination, buildPaginationMeta } from "../utils/pagination.js";

export const getEmployees = asyncHandler(async (req, res) => {
  const { search, department, status } = req.query;
  const query = { organization: req.user.organization };
  const { page, limit, skip } = getPagination(req.query);

  if (status) query.status = status;
  if (department) query.department = department;
  if (search) {
    const safe = escapeRegex(search);
    query.$or = [
      { name: { $regex: safe, $options: "i" } },
      { email: { $regex: safe, $options: "i" } },
    ];
  }

  const [employees, total] = await Promise.all([
    Employee.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Employee.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    count: employees.length,
    employees: employees.map((e) => ({ ...e.toObject(), hasLogin: !!e.userAccount })),
    pagination: buildPaginationMeta(total, page, limit),
  });
});

export const getEmployee = asyncHandler(async (req, res) => {
  const employee = await Employee.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!employee) return res.status(404).json({ success: false, message: "Employee not found" });

  const tasks = await Task.find({ assignedTo: employee._id }).populate("project", "projectName");

  res.status(200).json({ success: true, employee: { ...employee.toObject(), hasLogin: !!employee.userAccount }, tasks });
});

// @desc    Create employee. If `createLogin: true` + `email` + `password` are provided,
//          also creates a User account (role: employee) linked to this Employee record,
//          so they can log in and use the self-service portal (their own tasks + attendance).
// @route   POST /api/employees
export const createEmployee = asyncHandler(async (req, res) => {
  const { name, email, phone, department, role, salary, status, createLogin, password } = req.body;
  if (!name) return res.status(400).json({ success: false, message: "Employee name is required" });
  if (salary !== undefined && salary < 0) {
    return res.status(400).json({ success: false, message: "Salary cannot be negative" });
  }

  let userAccount = null;

  if (createLogin) {
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required to create a login" });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
    }
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "An account with this email already exists" });
    }

    const user = await User.create({
      name,
      email,
      password,
      organization: req.user.organization,
      role: "employee",
    });
    userAccount = user._id;
  }

  let employee;
  try {
    employee = await Employee.create({
      organization: req.user.organization,
      createdBy: req.user._id,
      name,
      email,
      phone,
      department,
      role,
      salary,
      status,
      userAccount,
    });
  } catch (err) {
    // Roll back the just-created login so we never leave an orphaned User
    // account with no Employee record attached to it.
    if (userAccount) await User.findByIdAndDelete(userAccount);
    throw err;
  }

  res.status(201).json({ success: true, employee: { ...employee.toObject(), hasLogin: !!userAccount } });
});

// @desc    Update employee. Can also grant a login later (same as create) or
//          reset the password of an existing linked login.
// @route   PUT /api/employees/:id
export const updateEmployee = asyncHandler(async (req, res) => {
  const employee = await Employee.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!employee) return res.status(404).json({ success: false, message: "Employee not found" });

  if (req.body.salary !== undefined && req.body.salary < 0) {
    return res.status(400).json({ success: false, message: "Salary cannot be negative" });
  }

  // Keep the linked login email in sync so Employee.email and User.email never drift apart
  if (req.body.email !== undefined && employee.userAccount && req.body.email !== employee.email) {
    const emailTaken = await User.findOne({ email: req.body.email, _id: { $ne: employee.userAccount } });
    if (emailTaken) {
      return res.status(400).json({ success: false, message: "That email is already used by another account" });
    }
    await User.findByIdAndUpdate(employee.userAccount, { email: req.body.email });
  }

  const fields = ["name", "email", "phone", "department", "role", "salary", "status"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) employee[f] = req.body[f];
  });

  // Grant a login to a previously login-less employee
  if (req.body.createLogin && !employee.userAccount) {
    const { email, password } = req.body;
    if (!email || !password || password.length < 6) {
      return res.status(400).json({ success: false, message: "A valid email and password (min 6 chars) are required" });
    }
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "An account with this email already exists" });
    }
    const user = await User.create({
      name: employee.name,
      email,
      password,
      organization: req.user.organization,
      role: "employee",
    });
    employee.userAccount = user._id;
  } else if (req.body.resetPassword && employee.userAccount) {
    // Reset an existing employee's login password
    if (!req.body.resetPassword || req.body.resetPassword.length < 6) {
      return res.status(400).json({ success: false, message: "New password must be at least 6 characters" });
    }
    const user = await User.findById(employee.userAccount);
    if (user) {
      user.password = req.body.resetPassword;
      await user.save();
    }
  }

  await employee.save();
  res.status(200).json({ success: true, employee: { ...employee.toObject(), hasLogin: !!employee.userAccount } });
});

// @desc    Delete employee - cascades cleanly: unassigns their tasks, removes attendance
//          history, and deactivates (does not delete) their login account if one exists,
//          so their historical audit trail (createdBy, markedBy, etc.) stays intact.
// @route   DELETE /api/employees/:id
export const deleteEmployee = asyncHandler(async (req, res) => {
  const employee = await Employee.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!employee) return res.status(404).json({ success: false, message: "Employee not found" });

  await Promise.all([
    Task.updateMany({ assignedTo: employee._id }, { $set: { assignedTo: null } }),
    Attendance.deleteMany({ employee: employee._id }),
  ]);

  if (employee.userAccount) {
    // Rename the linked account so it can never log in again, but keep the row
    // for audit/history purposes rather than deleting the User document outright.
    await User.findByIdAndUpdate(employee.userAccount, {
      email: `deactivated+${employee.userAccount}@lofa.local`,
    });
  }

  await employee.deleteOne();
  res.status(200).json({ success: true, message: "Employee deleted; login access revoked" });
});
