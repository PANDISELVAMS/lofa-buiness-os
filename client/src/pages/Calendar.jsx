import { useEffect, useState } from "react";
import { Plus, Trash2, X, CalendarDays } from "lucide-react";
import toast from "react-hot-toast";
import * as eventService from "../services/eventService";
import Loader from "../components/Loader";

const emptyForm = { title: "", description: "", type: "meeting", startTime: "", endTime: "" };

const typeColor = {
  meeting: "bg-blue-500/15 text-blue-400",
  "task-reminder": "bg-amber-500/15 text-amber-400",
  "project-deadline": "bg-red-500/15 text-red-400",
  other: "bg-slate-500/15 text-slate-400",
};

const Calendar = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await eventService.getEvents();
      setEvents(res.events);
    } catch (err) {
      toast.error("Failed to load calendar");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await eventService.createEvent(form);
      toast.success("Event added");
      setModalOpen(false);
      setForm(emptyForm);
      fetchEvents();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add event");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this event?")) return;
    try {
      await eventService.deleteEvent(id);
      toast.success("Event deleted");
      fetchEvents();
    } catch (err) {
      toast.error("Failed to delete event");
    }
  };

  const grouped = events.reduce((acc, ev) => {
    const dateKey = new Date(ev.startTime).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    acc[dateKey] = acc[dateKey] || [];
    acc[dateKey].push(ev);
    return acc;
  }, {});

  if (loading) return <Loader />;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Calendar & Reminders</h1>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus size={16} /> Add Event
        </button>
      </div>

      {Object.keys(grouped).length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          <CalendarDays className="mx-auto mb-2 text-slate-600" size={28} />
          No events scheduled yet.
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([date, evs]) => (
            <div key={date}>
              <h2 className="mb-2 text-sm font-medium text-slate-400">{date}</h2>
              <div className="space-y-2">
                {evs.map((ev) => (
                  <div key={ev._id} className="card flex items-center justify-between p-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{ev.title}</p>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${typeColor[ev.type]}`}>{ev.type}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {new Date(ev.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        {ev.endTime && ` – ${new Date(ev.endTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}
                      </p>
                      {ev.description && <p className="mt-1 text-sm text-slate-400">{ev.description}</p>}
                    </div>
                    <button onClick={() => handleDelete(ev._id)} className="text-slate-400 hover:text-red-400">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="card w-full max-w-md p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Add Event</h2>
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
                <label className="label">Type</label>
                <select className="input-field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="meeting">Meeting</option>
                  <option value="task-reminder">Task Reminder</option>
                  <option value="project-deadline">Project Deadline</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Start *</label>
                  <input type="datetime-local" required className="input-field" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
                </div>
                <div>
                  <label className="label">End</label>
                  <input type="datetime-local" className="input-field" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="label">Description</label>
                <textarea className="input-field" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? "Saving..." : "Add Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Calendar;
