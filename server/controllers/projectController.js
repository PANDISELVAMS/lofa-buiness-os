import Project from "../models/Project.js";
import Task from "../models/Task.js";
import Event from "../models/Event.js";
import Invoice from "../models/Invoice.js";
import Client from "../models/Client.js";
import asyncHandler from "../utils/asyncHandler.js";
import { assertBelongsToOrg } from "../utils/orgOwnership.js";
import { recalculateProjectProgress } from "../utils/projectProgress.js";
import { getPagination, buildPaginationMeta } from "../utils/pagination.js";

export const getProjects = asyncHandler(async (req, res) => {
  const { status, priority, client } = req.query;
  const query = { organization: req.user.organization };
  const { page, limit, skip } = getPagination(req.query);

  if (status) query.status = status;
  if (priority) query.priority = priority;
  if (client) query.client = client;

  const [projects, total] = await Promise.all([
    Project.find(query).populate("client", "name company email").sort({ createdAt: -1 }).skip(skip).limit(limit),
    Project.countDocuments(query),
  ]);

  res.status(200).json({ success: true, count: projects.length, projects, pagination: buildPaginationMeta(total, page, limit) });
});

// @desc    Get single project + invoiced total (so budget vs. actual billing is visible)
export const getProject = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, organization: req.user.organization }).populate(
    "client",
    "name company email phone"
  );

  if (!project) {
    return res.status(404).json({ success: false, message: "Project not found" });
  }

  const invoicedAgg = await Invoice.aggregate([
    { $match: { project: project._id } },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);

  res.status(200).json({ success: true, project, invoicedTotal: invoicedAgg[0]?.total || 0 });
});

// @desc    Create project - validates the client belongs to your organization
//          (prevents linking another business's client via a guessed/leaked ID),
//          and rejects a deadline that's already in the past.
export const createProject = asyncHandler(async (req, res) => {
  const { projectName, client, description, deadline, status, progress, priority, budget } = req.body;

  if (!projectName || !client) {
    return res.status(400).json({ success: false, message: "Project name and client are required" });
  }

  await assertBelongsToOrg(Client, client, req.user.organization, "Client");

  if (deadline) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (new Date(deadline) < today) {
      return res.status(400).json({ success: false, message: "Deadline cannot be in the past" });
    }
  }

  const project = await Project.create({
    organization: req.user.organization,
    createdBy: req.user._id,
    projectName,
    client,
    description,
    deadline,
    status,
    progress,
    priority,
    budget,
  });

  res.status(201).json({ success: true, project });
});

export const updateProject = asyncHandler(async (req, res) => {
  let project = await Project.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!project) {
    return res.status(404).json({ success: false, message: "Project not found" });
  }

  if (req.body.client) {
    await assertBelongsToOrg(Client, req.body.client, req.user.organization, "Client");
  }

  const fields = [
    "projectName",
    "client",
    "description",
    "deadline",
    "status",
    "progress",
    "priority",
    "budget",
  ];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) project[f] = req.body[f];
  });

  // Explicitly setting progress is a deliberate override - stop auto-recalculating
  // it from task completion until the admin explicitly switches back to auto.
  if (req.body.progress !== undefined && req.body.progressMode === undefined) {
    project.progressMode = "manual";
  }
  if (req.body.progressMode !== undefined) {
    project.progressMode = req.body.progressMode;
  }

  await project.save();

  // If switching back to auto, immediately recompute from current tasks
  if (project.progressMode === "auto") {
    await recalculateProjectProgress(project._id);
    project = await Project.findById(project._id);
  }

  res.status(200).json({ success: true, project });
});

// @desc    Delete project - blocked if invoices reference it. Tasks and calendar
//          events tied to the project cascade-delete since they're meaningless
//          without it.
export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!project) {
    return res.status(404).json({ success: false, message: "Project not found" });
  }

  const invoiceCount = await Invoice.countDocuments({ project: project._id });
  if (invoiceCount > 0) {
    return res.status(400).json({
      success: false,
      message: `Cannot delete project with ${invoiceCount} linked invoice(s). Reassign or delete those first.`,
    });
  }

  await Promise.all([
    Task.deleteMany({ project: project._id }),
    Event.deleteMany({ relatedProject: project._id }),
  ]);

  await project.deleteOne();
  res.status(200).json({ success: true, message: "Project and its tasks/events deleted" });
});
