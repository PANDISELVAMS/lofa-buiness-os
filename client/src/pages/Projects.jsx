import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Trash2, Pencil, X } from "lucide-react";
import toast from "react-hot-toast";
import * as projectService from "../services/projectService";
import * as clientService from "../services/clientService";
import Loader from "../components/Loader";

const emptyForm = {
  projectName: "",
  client: "",
  description: "",
  deadline: "",
  status: "Pending",
  progress: 0,
  priority: "Medium",
  budget: 0,
};

const statusColor = {
  Pending: "bg-amber-500/15 text-amber-400",
  "In Progress": "bg-blue-500/15 text-blue-400",
  Completed: "bg-green-500/15 text-green-400",
};

const priorityColor = {
  Low: "text-slate-400",
  Medium: "text-amber-400",
  High: "text-red-400",
};

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchProjects = async (status = "") => {
    setLoading(true);
    try {
      const res = await projectService.getProjects(status ? { status } : {});
      setProjects(res.projects);
    } catch (err) {
      toast.error("Failed to load projects");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
    clientService.getClients().then((res) => setClients(res.clients));
  }, []);

  useEffect(() => {
    fetchProjects(statusFilter);
  }, [statusFilter]);

  const openAddModal = () => {
    if (clients.length === 0) {
      toast.error("Add a client first before creating a project");
      return;
    }
    setEditingId(null);
    setForm({ ...emptyForm, client: clients[0]._id });
    setModalOpen(true);
  };

  const openEditModal = (p) => {
    setEditingId(p._id);
    setForm({
      projectName: p.projectName,
      client: p.client?._id || "",
      description: p.description || "",
      deadline: p.deadline ? p.deadline.slice(0, 10) : "",
      status: p.status,
      progress: p.progress,
      priority: p.priority,
      budget: p.budget || 0,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await projectService.updateProject(editingId, form);
        toast.success("Project updated");
      } else {
        await projectService.createProject(form);
        toast.success("Project created");
      }
      setModalOpen(false);
      fetchProjects(statusFilter);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save project");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this project?")) return;
    try {
      await projectService.deleteProject(id);
      toast.success("Project deleted");
      fetchProjects(statusFilter);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete project");
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
        <div className="flex flex-col gap-3 sm:flex-row">
          <select className="input-field sm:w-48" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
          <button onClick={openAddModal} className="btn-primary">
            <Plus size={16} /> Add Project
          </button>
        </div>
      </div>

      {loading ? (
        <Loader />
      ) : projects.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">No projects found.</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/5 text-slate-400">
                <th className="px-5 py-3 font-medium">Project</th>
                <th className="px-5 py-3 font-medium">Client</th>
                <th className="px-5 py-3 font-medium">Progress</th>
                <th className="px-5 py-3 font-medium">Priority</th>
                <th className="px-5 py-3 font-medium">Deadline</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p._id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5">
                    <Link to={`/projects/${p._id}`} className="font-medium hover:text-brand-purple">
                      {p.projectName}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 text-slate-400">{p.client?.name || "—"}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-20 rounded-full bg-white/5">
                        <div className="h-1.5 rounded-full bg-brand-purple" style={{ width: `${p.progress}%` }} />
                      </div>
                      <span className="text-xs text-slate-400">{p.progress}%</span>
                    </div>
                  </td>
                  <td className={`px-5 py-3.5 font-medium ${priorityColor[p.priority]}`}>{p.priority}</td>
                  <td className="px-5 py-3.5 text-slate-400">
                    {p.deadline ? new Date(p.deadline).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusColor[p.status]}`}>{p.status}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => openEditModal(p)} className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => handleDelete(p._id)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-400">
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
              <h2 className="text-lg font-semibold">{editingId ? "Edit Project" : "Add Project"}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-100">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Project Name *</label>
                <input required className="input-field" value={form.projectName} onChange={(e) => setForm({ ...form, projectName: e.target.value })} />
              </div>
              <div>
                <label className="label">Client *</label>
                <select required className="input-field" value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })}>
                  {clients.map((c) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Description</label>
                <textarea className="input-field" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Status</label>
                  <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Deadline</label>
                  <input type="date" className="input-field" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
                </div>
                <div>
                  <label className="label">Progress (%)</label>
                  <input type="number" min="0" max="100" className="input-field" value={form.progress} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} />
                </div>
              </div>
              <div>
                <label className="label">Budget ($)</label>
                <input type="number" min="0" className="input-field" value={form.budget} onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Add Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;