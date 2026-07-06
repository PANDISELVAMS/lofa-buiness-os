import { useEffect, useState } from "react";
import { Plus, Trash2, Pencil, X, MessageSquare, Paperclip } from "lucide-react";
import toast from "react-hot-toast";
import * as taskService from "../services/taskService";
import * as projectService from "../services/projectService";
import * as employeeService from "../services/employeeService";
import { useAuth } from "../context/AuthContext";
import TaskCommentsModal from "../components/TaskCommentsModal";
import TaskAttachmentsModal from "../components/TaskAttachmentsModal";
import Loader from "../components/Loader";

const statuses = ["Pending", "In Progress", "Completed"];
const emptyForm = { title: "", description: "", project: "", assignedTo: "", status: "Pending", priority: "Medium", dueDate: "" };

const statusColor = {
  Pending: "bg-amber-500/15 text-amber-400",
  "In Progress": "bg-blue-500/15 text-blue-400",
  Completed: "bg-green-500/15 text-green-400",
};
const priorityColor = { Low: "text-slate-400", Medium: "text-amber-400", High: "text-red-400" };

const Tasks = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [commentsTask, setCommentsTask] = useState(null);
  const [filesTask, setFilesTask] = useState(null);
  const [attachFiles, setAttachFiles] = useState([]);
  const [existingAttachments, setExistingAttachments] = useState([]);

  const fetchTasks = async (status = "") => {
    setLoading(true);
    try {
      const res = await taskService.getTasks(status ? { status } : {});
      setTasks(res.tasks);
    } catch (err) {
      toast.error("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
    projectService.getProjects().then((res) => setProjects(res.projects));
    employeeService.getEmployees().then((res) => setEmployees(res.employees));
  }, []);

  useEffect(() => {
    fetchTasks(statusFilter);
  }, [statusFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setAttachFiles([]);
    setExistingAttachments([]);
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingId(task._id);
    setForm({
      title: task.title,
      description: task.description || "",
      project: task.project?._id || "",
      assignedTo: task.assignedTo?._id || "",
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : "",
    });
    setAttachFiles([]);
    setExistingAttachments(task.attachments || []);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, project: form.project || undefined, assignedTo: form.assignedTo || undefined };
      let taskId = editingId;

      if (editingId) {
        await taskService.updateTask(editingId, payload);
        toast.success("Task updated");
      } else {
        const res = await taskService.createTask(payload);
        taskId = res.task._id;
        toast.success("Task added");
      }

      // Upload any files selected right in this form, now that the task has an ID
      if (attachFiles.length > 0) {
        for (const file of attachFiles) {
          await taskService.uploadTaskAttachment(taskId, file);
        }
        toast.success(`${attachFiles.length} file(s) attached`);
      }

      setModalOpen(false);
      fetchTasks(statusFilter);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save task");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this task?")) return;
    try {
      await taskService.deleteTask(id);
      toast.success("Task deleted");
      fetchTasks(statusFilter);
    } catch (err) {
      toast.error("Failed to delete task");
    }
  };

  const handleStatusChange = async (task, newStatus) => {
    try {
      await taskService.updateTask(task._id, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t._id === task._id ? { ...t, status: newStatus } : t)));
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  const handleAddComment = async (taskId, text) => {
    const res = await taskService.addTaskComment(taskId, text);
    setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, comments: res.comments } : t)));
    return res.comments;
  };

  const handleUploadAttachment = async (taskId, file) => {
    const res = await taskService.uploadTaskAttachment(taskId, file);
    setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, attachments: res.attachments } : t)));
    return res;
  };

  const handleDeleteAttachment = async (taskId, attachmentId) => {
    const res = await taskService.deleteTaskAttachment(taskId, attachmentId);
    setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, attachments: res.attachments } : t)));
    return res;
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
        <div className="flex flex-col gap-3 sm:flex-row">
          <select className="input-field sm:w-48" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button onClick={openAddModal} className="btn-primary">
            <Plus size={16} /> Add Task
          </button>
        </div>
      </div>

      {loading ? (
        <Loader />
      ) : tasks.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">No tasks found.</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/5 text-slate-400">
                <th className="px-5 py-3 font-medium">Task</th>
                <th className="px-5 py-3 font-medium">Project</th>
                <th className="px-5 py-3 font-medium">Assigned To</th>
                <th className="px-5 py-3 font-medium">Priority</th>
                <th className="px-5 py-3 font-medium">Due Date</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t._id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5">
                    <span className="font-medium">{t.title}</span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-400">{t.project?.projectName || "—"}</td>
                  <td className="px-5 py-3.5 text-slate-400">{t.assignedTo?.name || "Unassigned"}</td>
                  <td className={`px-5 py-3.5 font-medium ${priorityColor[t.priority]}`}>{t.priority}</td>
                  <td className="px-5 py-3.5 text-slate-400">{t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "—"}</td>
                  <td className="px-5 py-3.5">
                    <select
                      value={t.status}
                      onChange={(e) => handleStatusChange(t, e.target.value)}
                      className={`rounded-full border-0 px-2.5 py-1 text-xs font-medium ${statusColor[t.status]}`}
                    >
                      {statuses.map((s) => (
                        <option key={s} value={s} className="bg-base-800 text-slate-200">{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setFilesTask(t)} className="relative rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-blue-400" title="Files">
                        <Paperclip size={15} />
                        {t.attachments?.length > 0 && (
                          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-500 text-[9px] font-bold text-white">
                            {t.attachments.length}
                          </span>
                        )}
                      </button>
                      <button onClick={() => setCommentsTask(t)} className="relative rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-brand-purple" title="Comments">
                        <MessageSquare size={15} />
                        {t.comments?.length > 0 && (
                          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-purple text-[9px] font-bold text-white">
                            {t.comments.length}
                          </span>
                        )}
                      </button>
                      <button onClick={() => openEditModal(t)} className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => handleDelete(t._id)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-400">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{editingId ? "Edit Task" : "Add Task"}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-100">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Title *</label>
                <input required className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea className="input-field" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Project</label>
                  <select className="input-field" value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })}>
                    <option value="">None</option>
                    {projects.map((p) => (
                      <option key={p._id} value={p._id}>{p.projectName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Assign To</label>
                  <select className="input-field" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}>
                    <option value="">Unassigned</option>
                    {employees.map((e) => (
                      <option key={e._id} value={e._id}>{e.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Status</label>
                  <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    {statuses.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Priority</label>
                  <select className="input-field" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Due Date</label>
                <input type="date" className="input-field" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
              </div>

              <div>
                <label className="label">Attach Files (images, documents, etc.)</label>
                <input
                  type="file"
                  multiple
                  className="input-field file:mr-3 file:rounded-md file:border-0 file:bg-brand-purple file:px-3 file:py-1.5 file:text-sm file:text-white"
                  onChange={(e) => setAttachFiles(Array.from(e.target.files))}
                />
                {attachFiles.length > 0 && (
                  <p className="mt-1 text-xs text-slate-500">{attachFiles.length} file(s) selected - will upload when you save</p>
                )}
                {existingAttachments.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <p className="text-xs text-slate-500">Already attached:</p>
                    {existingAttachments.map((a) => (
                      <div key={a._id} className="flex items-center justify-between rounded-md bg-white/[0.03] px-2.5 py-1.5 text-xs">
                        <a href={a.url} target="_blank" rel="noreferrer" className="truncate text-slate-300 hover:text-brand-purple">{a.name}</a>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await taskService.deleteTaskAttachment(editingId, a._id);
                            setExistingAttachments(res.attachments);
                          }}
                          className="shrink-0 text-slate-500 hover:text-red-400"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Add Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {commentsTask && (
        <TaskCommentsModal
          task={commentsTask}
          onClose={() => setCommentsTask(null)}
          onAddComment={handleAddComment}
          currentUserId={user?._id}
        />
      )}

      {filesTask && (
        <TaskAttachmentsModal
          task={filesTask}
          onClose={() => setFilesTask(null)}
          canManageAttachments={true}
          onUploadAttachment={handleUploadAttachment}
          onDeleteAttachment={handleDeleteAttachment}
        />
      )}
    </div>
  );
};

export default Tasks;