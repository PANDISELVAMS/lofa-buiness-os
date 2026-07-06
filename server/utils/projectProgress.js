import Task from "../models/Task.js";
import Project from "../models/Project.js";

// Keeps Project.progress in sync with its Tasks automatically. If the project
// has no tasks yet, leaves the manually-set progress value alone (a project
// might legitimately be "60% done" before any tasks were ever created for it).
export const recalculateProjectProgress = async (projectId) => {
  if (!projectId) return;
  const project = await Project.findById(projectId).select("progressMode");
  if (!project || project.progressMode === "manual") return;

  const tasks = await Task.find({ project: projectId }).select("status");
  if (tasks.length === 0) return;

  const doneCount = tasks.filter((t) => t.status === "Completed").length;
  const progress = Math.round((doneCount / tasks.length) * 100);

  await Project.findByIdAndUpdate(projectId, { progress });
};
