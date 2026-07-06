import { useEffect, useState } from "react";
import { CalendarCheck, MessageSquare, Download, Paperclip } from "lucide-react";
import toast from "react-hot-toast";
import * as portalService from "../services/employeePortalService";
import { useAuth } from "../context/AuthContext";
import Loader from "../components/Loader";
import TaskCommentsModal from "../components/TaskCommentsModal";
import TaskAttachmentsModal from "../components/TaskAttachmentsModal";

const statuses = ["Pending", "In Progress", "Completed"];
const statusColor = {
  Pending: "bg-amber-500/15 text-amber-400",
  "In Progress": "bg-blue-500/15 text-blue-400",
  Completed: "bg-green-500/15 text-green-400",
};
const priorityColor = { Low: "text-slate-400", Medium: "text-amber-400", High: "text-red-400" };
const attendanceOptions = ["Present", "Half Day", "Leave"];

const EmployeePortal = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState(null);
  const [todayStatus, setTodayStatus] = useState("");
  const [markingAttendance, setMarkingAttendance] = useState(false);
  const [commentsTask, setCommentsTask] = useState(null);
  const [filesTask, setFilesTask] = useState(null);
  const [downloading, setDownloading] = useState("");

  const todayStr = new Date().toISOString().slice(0, 10);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [taskRes, attRes] = await Promise.all([
        portalService.getMyTasks(),
        portalService.getMyAttendance(),
      ]);
      setTasks(taskRes.tasks);
      setAttendance(attRes);
      const todayRecord = attRes.records.find((r) => r.date.slice(0, 10) === todayStr);
      setTodayStatus(todayRecord?.status || "");
    } catch (err) {
      toast.error("Failed to load your workspace");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStatusChange = async (task, newStatus) => {
    try {
      await portalService.updateMyTaskStatus(task._id, newStatus);
      setTasks((prev) => prev.map((t) => (t._id === task._id ? { ...t, status: newStatus } : t)));
      toast.success("Task updated");
    } catch (err) {
      toast.error("Failed to update task");
    }
  };

  const handleAddComment = async (taskId, text) => {
    const res = await portalService.addMyTaskComment(taskId, text);
    setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, comments: res.comments } : t)));
    return res.comments;
  };

  const handleMarkAttendance = async (status) => {
    setMarkingAttendance(true);
    try {
      await portalService.markMyAttendance(todayStr, status);
      setTodayStatus(status);
      toast.success(`Marked ${status} for today`);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to mark attendance");
    } finally {
      setMarkingAttendance(false);
    }
  };

  const handleDownload = async (type) => {
    setDownloading(type);
    try {
      if (type === "salary") await portalService.downloadMySalaryReport();
      else await portalService.downloadMyTaskReport();
      toast.success("Report downloaded");
    } catch (err) {
      toast.error("Failed to generate report");
    } finally {
      setDownloading("");
    }
  };

  if (loading) return <Loader />;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Welcome, {user?.name?.split(" ")[0]} 👋</h1>
          <p className="text-sm text-slate-400">Your tasks and attendance.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => handleDownload("tasks")} disabled={downloading === "tasks"} className="btn-secondary text-xs">
            <Download size={14} /> {downloading === "tasks" ? "..." : "Task Report"}
          </button>
          <button onClick={() => handleDownload("salary")} disabled={downloading === "salary"} className="btn-secondary text-xs">
            <Download size={14} /> {downloading === "salary" ? "..." : "Salary Report"}
          </button>
        </div>
      </div>

      <div className="card mb-6 p-5">
        <div className="mb-3 flex items-center gap-2">
          <CalendarCheck size={18} className="text-brand-purple" />
          <h2 className="text-sm font-medium text-slate-300">Today's Attendance</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {attendanceOptions.map((opt) => (
            <button
              key={opt}
              onClick={() => handleMarkAttendance(opt)}
              disabled={markingAttendance}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                todayStatus === opt ? "bg-brand-purple text-white" : "bg-white/5 text-slate-400 hover:bg-white/10"
              }`}
            >
              {opt}
            </button>
          ))}
          {todayStatus && <span className="ml-2 text-xs text-slate-500">Marked: {todayStatus} today</span>}
        </div>

        {attendance && (
          <div className="mt-4 grid grid-cols-3 gap-3 border-t border-white/5 pt-4 text-center">
            <div>
              <p className="text-xs text-slate-500">Present (this month)</p>
              <p className="mt-1 text-lg font-semibold text-green-400">{attendance.presentDays}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Half Day</p>
              <p className="mt-1 text-lg font-semibold text-amber-400">{attendance.halfDays}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Leave</p>
              <p className="mt-1 text-lg font-semibold text-blue-400">{attendance.leaveDays}</p>
            </div>
          </div>
        )}
      </div>

      <h2 className="mb-3 text-sm font-medium text-slate-300">My Tasks</h2>
      {tasks.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">No tasks assigned to you yet.</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/5 text-slate-400">
                <th className="px-5 py-3 font-medium">Task</th>
                <th className="px-5 py-3 font-medium">Project</th>
                <th className="px-5 py-3 font-medium">Priority</th>
                <th className="px-5 py-3 font-medium">Due Date</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Files</th>
                <th className="px-5 py-3 font-medium text-right">Comments</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t._id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5 font-medium">{t.title}</td>
                  <td className="px-5 py-3.5 text-slate-400">{t.project?.projectName || "—"}</td>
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
                  <td className="px-5 py-3.5 text-right">
                    <button onClick={() => setFilesTask(t)} className="relative inline-flex rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-blue-400" title="View / download files">
                      <Paperclip size={15} />
                      {t.attachments?.length > 0 && (
                        <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-500 text-[9px] font-bold text-white">
                          {t.attachments.length}
                        </span>
                      )}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button onClick={() => setCommentsTask(t)} className="relative inline-flex rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-brand-purple" title="View / ask a doubt">
                      <MessageSquare size={15} />
                      {t.comments?.length > 0 && (
                        <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-purple text-[9px] font-bold text-white">
                          {t.comments.length}
                        </span>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
        <TaskAttachmentsModal task={filesTask} onClose={() => setFilesTask(null)} canManageAttachments={false} />
      )}
    </div>
  );
};

export default EmployeePortal;