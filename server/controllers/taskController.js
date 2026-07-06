import Task from "../models/Task.js";
import Project from "../models/Project.js";
import Employee from "../models/Employee.js";
import asyncHandler from "../utils/asyncHandler.js";
import { assertBelongsToOrg } from "../utils/orgOwnership.js";
import { recalculateProjectProgress } from "../utils/projectProgress.js";
import { getPagination, buildPaginationMeta } from "../utils/pagination.js";
import streamifier from "streamifier";
import cloudinary from "../config/cloudinary.js";

export const getTasks = asyncHandler(async (req, res) => {
  const { status, priority, project } = req.query;
  const query = { organization: req.user.organization };
  const { page, limit, skip } = getPagination(req.query, 100);

  if (status) query.status = status;
  if (priority) query.priority = priority;
  if (project) query.project = project;

  const [tasks, total] = await Promise.all([
    Task.find(query)
      .populate("project", "projectName")
      .populate("assignedTo", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Task.countDocuments(query),
  ]);

  res.status(200).json({ success: true, count: tasks.length, tasks, pagination: buildPaginationMeta(total, page, limit) });
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, organization: req.user.organization })
    .populate("project", "projectName")
    .populate("assignedTo", "name");
  if (!task) return res.status(404).json({ success: false, message: "Task not found" });
  res.status(200).json({ success: true, task });
});

export const createTask = asyncHandler(async (req, res) => {
  const { title, description, project, assignedTo, status, priority, dueDate } = req.body;
  if (!title) return res.status(400).json({ success: false, message: "Task title is required" });

  await assertBelongsToOrg(Project, project, req.user.organization, "Project");
  await assertBelongsToOrg(Employee, assignedTo, req.user.organization, "Assigned employee");

  if (project) {
    const projectDoc = await Project.findById(project).select("status");
    if (projectDoc?.status === "Completed") {
      return res.status(400).json({
        success: false,
        message: "Cannot add tasks to a completed project. Reopen it first if more work is needed.",
      });
    }
  }

  const task = await Task.create({
    organization: req.user.organization,
    createdBy: req.user._id,
    title,
    description,
    project,
    assignedTo,
    status,
    priority,
    dueDate,
  });

  if (project) await recalculateProjectProgress(project);

  res.status(201).json({ success: true, task });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!task) return res.status(404).json({ success: false, message: "Task not found" });

  if (req.body.project) await assertBelongsToOrg(Project, req.body.project, req.user.organization, "Project");
  if (req.body.assignedTo) await assertBelongsToOrg(Employee, req.body.assignedTo, req.user.organization, "Assigned employee");

  const fields = ["title", "description", "project", "assignedTo", "status", "priority", "dueDate"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) task[f] = req.body[f];
  });

  await task.save();

  if (task.project) await recalculateProjectProgress(task.project);

  res.status(200).json({ success: true, task });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!task) return res.status(404).json({ success: false, message: "Task not found" });
  const projectId = task.project;
  await task.deleteOne();
  if (projectId) await recalculateProjectProgress(projectId);
  res.status(200).json({ success: true, message: "Task deleted" });
});

// @desc    Admin/manager adds a comment on a task (e.g. answering an employee's doubt)
// @route   POST /api/tasks/:id/comments
export const addTaskComment = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text?.trim()) return res.status(400).json({ success: false, message: "Comment text is required" });

  const task = await Task.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!task) return res.status(404).json({ success: false, message: "Task not found" });

  task.comments.push({
    text: text.trim(),
    author: req.user._id,
    authorName: req.user.name,
    authorRole: req.user.role,
  });
  await task.save();

  res.status(201).json({ success: true, comments: task.comments });
});

const streamUpload = (buffer, folder) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder, resource_type: "auto" }, (error, result) => {
      if (result) resolve(result);
      else reject(error);
    });
    streamifier.createReadStream(buffer).pipe(stream);
  });
};

// @desc    Upload a file/image/document attachment onto a task (admin/manager only).
//          The assigned employee can view and download it via the same task record.
// @route   POST /api/tasks/:id/attachments
export const uploadTaskAttachment = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: "No file provided" });

  const task = await Task.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!task) return res.status(404).json({ success: false, message: "Task not found" });

  const result = await streamUpload(req.file.buffer, `lofa-business-os/${req.user.organization}/tasks`);

  task.attachments.push({
    name: req.file.originalname,
    url: result.secure_url,
    publicId: result.public_id,
    type: req.file.mimetype,
    size: req.file.size,
    uploadedBy: req.user._id,
  });
  await task.save();

  res.status(201).json({ success: true, attachments: task.attachments });
});

// @desc    Delete a task attachment (admin/manager only)
// @route   DELETE /api/tasks/:id/attachments/:attachmentId
export const deleteTaskAttachment = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!task) return res.status(404).json({ success: false, message: "Task not found" });

  const attachment = task.attachments.id(req.params.attachmentId);
  if (!attachment) return res.status(404).json({ success: false, message: "Attachment not found" });

  await cloudinary.uploader.destroy(attachment.publicId);
  attachment.deleteOne();
  await task.save();

  res.status(200).json({ success: true, attachments: task.attachments });
});