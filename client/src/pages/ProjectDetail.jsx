import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import * as projectService from "../services/projectService";
import Loader from "../components/Loader";
import FileManager from "../components/FileManager";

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

const ProjectDetail = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [invoicedTotal, setInvoicedTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchProject = () => {
    projectService
      .getProject(id)
      .then((res) => {
        setProject(res.project);
        setInvoicedTotal(res.invoicedTotal || 0);
      })
      .catch(() => toast.error("Failed to load project"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProject();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleSwitchToAuto = async () => {
    try {
      await projectService.updateProject(id, { progressMode: "auto" });
      toast.success("Progress will now auto-track task completion");
      fetchProject();
    } catch (err) {
      toast.error("Failed to switch progress mode");
    }
  };

  if (loading) return <Loader />;
  if (!project) return <p className="text-slate-400">Project not found.</p>;

  return (
    <div>
      <Link to="/projects" className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-slate-100">
        <ArrowLeft size={16} /> Back to Projects
      </Link>

      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold">{project.projectName}</h1>
            {project.client && (
              <Link to={`/clients/${project.client._id}`} className="text-sm text-brand-purple hover:underline">
                {project.client.name} {project.client.company ? `· ${project.client.company}` : ""}
              </Link>
            )}
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColor[project.status]}`}>
            {project.status}
          </span>
        </div>

        {project.description && <p className="mt-4 text-sm text-slate-300">{project.description}</p>}

        <div className="mt-6">
          <div className="mb-1 flex justify-between text-xs text-slate-500">
            <span>
              Progress {project.progressMode === "manual" && <span className="text-amber-400">(manually set)</span>}
            </span>
            <span>{project.progress}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/5">
            <div className="h-2 rounded-full bg-brand-purple" style={{ width: `${project.progress}%` }} />
          </div>
          {project.progressMode === "manual" && (
            <div className="mt-2 flex items-center justify-between rounded-lg bg-amber-500/10 px-3 py-2">
              <p className="text-xs text-amber-400">
                Progress won't auto-update from task completion while set manually.
              </p>
              <button onClick={handleSwitchToAuto} className="shrink-0 text-xs font-medium text-brand-purple hover:underline">
                Switch to auto
              </button>
            </div>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-slate-500">Priority</p>
            <p className={`mt-1 font-medium ${priorityColor[project.priority]}`}>{project.priority}</p>
          </div>
          <div>
            <p className="text-slate-500">Deadline</p>
            <p className="mt-1 font-medium text-slate-200">
              {project.deadline ? new Date(project.deadline).toLocaleDateString() : "—"}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Budget</p>
            <p className="mt-1 font-medium text-slate-200">${project.budget || 0}</p>
            <p className="text-xs text-slate-500">Invoiced: ${invoicedTotal.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-slate-500">Created</p>
            <p className="mt-1 font-medium text-slate-200">{new Date(project.createdAt).toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      <div className="card mt-6 p-6">
        <FileManager kind="project" id={project._id} />
      </div>
    </div>
  );
};

export default ProjectDetail;
