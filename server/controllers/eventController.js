import Event from "../models/Event.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import asyncHandler from "../utils/asyncHandler.js";
import { assertBelongsToOrg } from "../utils/orgOwnership.js";

export const getEvents = asyncHandler(async (req, res) => {
  const { start, end } = req.query;
  const query = { organization: req.user.organization };
  if (start && end) {
    query.startTime = { $gte: new Date(start), $lte: new Date(end) };
  }

  const events = await Event.find(query)
    .populate("relatedProject", "projectName")
    .populate("relatedTask", "title")
    .sort({ startTime: 1 });

  res.status(200).json({ success: true, count: events.length, events });
});

export const createEvent = asyncHandler(async (req, res) => {
  const { title, description, type, relatedProject, relatedTask, startTime, endTime } = req.body;
  if (!title || !startTime) {
    return res.status(400).json({ success: false, message: "Title and start time are required" });
  }

  await assertBelongsToOrg(Project, relatedProject, req.user.organization, "Project");
  await assertBelongsToOrg(Task, relatedTask, req.user.organization, "Task");

  const event = await Event.create({
    organization: req.user.organization,
    createdBy: req.user._id,
    title,
    description,
    type,
    relatedProject,
    relatedTask,
    startTime,
    endTime,
  });

  res.status(201).json({ success: true, event });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const event = await Event.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });

  if (req.body.relatedProject) await assertBelongsToOrg(Project, req.body.relatedProject, req.user.organization, "Project");
  if (req.body.relatedTask) await assertBelongsToOrg(Task, req.body.relatedTask, req.user.organization, "Task");

  const fields = ["title", "description", "type", "relatedProject", "relatedTask", "startTime", "endTime"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) event[f] = req.body[f];
  });

  await event.save();
  res.status(200).json({ success: true, event });
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });
  await event.deleteOne();
  res.status(200).json({ success: true, message: "Event deleted" });
});
