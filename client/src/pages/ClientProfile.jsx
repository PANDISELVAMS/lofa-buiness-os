import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Send } from "lucide-react";
import toast from "react-hot-toast";
import * as clientService from "../services/clientService";
import Loader from "../components/Loader";
import FileManager from "../components/FileManager";

const ClientProfile = () => {
  const { id } = useParams();
  const [client, setClient] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [addingNote, setAddingNote] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await clientService.getClient(id);
      setClient(res.client);
      setProjects(res.projects);
    } catch (err) {
      toast.error("Failed to load client");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    setAddingNote(true);
    try {
      const res = await clientService.addClientNote(id, note.trim());
      setClient((prev) => ({ ...prev, notes: res.notes }));
      setNote("");
    } catch (err) {
      toast.error("Failed to add note");
    } finally {
      setAddingNote(false);
    }
  };

  if (loading) return <Loader />;
  if (!client) return <p className="text-slate-400">Client not found.</p>;

  return (
    <div>
      <Link to="/clients" className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-slate-100">
        <ArrowLeft size={16} /> Back to Clients
      </Link>

      <div className="card mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold">{client.name}</h1>
            <p className="text-sm text-slate-400">{client.company || "No company listed"}</p>
          </div>
          <span className="rounded-full bg-brand-purple/15 px-3 py-1 text-xs font-medium capitalize text-brand-purple">
            {client.status}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
          <div><span className="text-slate-500">Email:</span> <span className="text-slate-200">{client.email || "—"}</span></div>
          <div><span className="text-slate-500">Phone:</span> <span className="text-slate-200">{client.phone || "—"}</span></div>
          <div><span className="text-slate-500">Address:</span> <span className="text-slate-200">{client.address || "—"}</span></div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="mb-4 text-sm font-medium text-slate-300">Project History</h2>
          {projects.length === 0 ? (
            <p className="text-sm text-slate-500">No projects yet for this client.</p>
          ) : (
            <div className="space-y-3">
              {projects.map((p) => (
                <Link
                  key={p._id}
                  to={`/projects/${p._id}`}
                  className="block rounded-lg border border-white/5 p-3 hover:bg-white/[0.03]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{p.projectName}</span>
                    <span className="text-xs text-slate-500">{p.status}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-sm font-medium text-slate-300">Notes</h2>
          <form onSubmit={handleAddNote} className="mb-4 flex gap-2">
            <input
              className="input-field"
              placeholder="Add a note about this client..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <button type="submit" disabled={addingNote} className="btn-primary shrink-0 px-3">
              <Send size={16} />
            </button>
          </form>
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {client.notes?.length === 0 && <p className="text-sm text-slate-500">No notes yet.</p>}
            {client.notes?.map((n) => (
              <div key={n._id} className="rounded-lg bg-white/[0.03] p-3">
                <p className="text-sm text-slate-200">{n.text}</p>
                <p className="mt-1 text-xs text-slate-500">{new Date(n.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card mt-6 p-6">
        <FileManager kind="client" id={client._id} />
      </div>
    </div>
  );
};

export default ClientProfile;
