import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, ChevronLeft, ChevronRight, Wallet } from "lucide-react";
import toast from "react-hot-toast";
import * as employeeService from "../services/employeeService";
import * as attendanceService from "../services/attendanceService";
import Loader from "../components/Loader";

const statusOptions = ["Present", "Absent", "Half Day", "Leave"];
const statusColor = {
  Present: "bg-green-500/20 text-green-400 border-green-500/40",
  Absent: "bg-red-500/20 text-red-400 border-red-500/40",
  "Half Day": "bg-amber-500/20 text-amber-400 border-amber-500/40",
  Leave: "bg-blue-500/20 text-blue-400 border-blue-500/40",
};

const EmployeeProfile = () => {
  const { id } = useParams();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [monthDate, setMonthDate] = useState(new Date());
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState(null);

  const month = monthDate.getMonth() + 1;
  const year = monthDate.getFullYear();

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [empRes, attRes, sumRes] = await Promise.all([
        employeeService.getEmployee(id),
        attendanceService.getAttendanceForMonth(id, month, year),
        attendanceService.getAttendanceSummary(id, month, year),
      ]);
      setEmployee(empRes.employee);
      setRecords(attRes.records);
      setSummary(sumRes);
    } catch (err) {
      toast.error("Failed to load employee data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, month, year]);

  const daysInMonth = new Date(year, month, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const getStatusForDay = (day) => {
    const rec = records.find((r) => new Date(r.date).getDate() === day);
    return rec?.status || null;
  };

  const handleMark = async (day, status) => {
    const dateStr = new Date(year, month - 1, day).toISOString();
    try {
      await attendanceService.markAttendance({ employee: id, date: dateStr, status });
      fetchAll();
    } catch (err) {
      toast.error("Failed to mark attendance");
    }
  };

  const changeMonth = (delta) => {
    setMonthDate(new Date(year, month - 1 + delta, 1));
  };

  if (loading) return <Loader />;
  if (!employee) return <p className="text-slate-400">Employee not found.</p>;

  return (
    <div>
      <Link to="/employees" className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-slate-100">
        <ArrowLeft size={16} /> Back to Employees
      </Link>

      <div className="card mb-6 p-6">
        <h1 className="text-xl font-semibold">{employee.name}</h1>
        <p className="text-sm text-slate-400">{employee.role || "—"} {employee.department ? `· ${employee.department}` : ""}</p>
        <p className="mt-2 text-sm text-slate-400">Base monthly salary: <span className="text-slate-200 font-medium">${employee.salary}</span></p>
      </div>

      {summary && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="card p-4 text-center">
            <p className="text-xs text-slate-500">Present</p>
            <p className="mt-1 text-lg font-semibold text-green-400">{summary.presentDays}</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-xs text-slate-500">Absent</p>
            <p className="mt-1 text-lg font-semibold text-red-400">{summary.absentDays}</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-xs text-slate-500">Half Day</p>
            <p className="mt-1 text-lg font-semibold text-amber-400">{summary.halfDays}</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-xs text-slate-500">Leave</p>
            <p className="mt-1 text-lg font-semibold text-blue-400">{summary.leaveDays}</p>
          </div>
        </div>
      )}

      {summary && (
        <div className="card mb-6 flex items-center justify-between p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-purple/15 text-brand-purple">
              <Wallet size={18} />
            </div>
            <div>
              <p className="text-sm text-slate-400">Calculated salary for {monthDate.toLocaleString("default", { month: "long", year: "numeric" })}</p>
              <p className="text-xs text-slate-500">
                ${summary.perDayRate}/day × {summary.presentDays + summary.halfDays * 0.5} effective days (of {summary.workingDaysInMonth} working days, Sundays excluded)
              </p>
              {summary.isIncomplete && (
                <p className="mt-1 text-xs font-medium text-amber-400">
                  ⚠ {summary.unmarkedWorkingDays} working day(s) not marked yet — this figure will change once fully marked.
                </p>
              )}
            </div>
          </div>
          <p className="text-2xl font-semibold text-brand-purple">${summary.calculatedSalary}</p>
        </div>
      )}

      <div className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <button onClick={() => changeMonth(-1)} className="rounded-md p-1.5 text-slate-400 hover:bg-white/10">
            <ChevronLeft size={18} />
          </button>
          <h2 className="text-sm font-medium text-slate-300">
            {monthDate.toLocaleString("default", { month: "long", year: "numeric" })}
          </h2>
          <button onClick={() => changeMonth(1)} className="rounded-md p-1.5 text-slate-400 hover:bg-white/10">
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {days.map((day) => {
            const status = getStatusForDay(day);
            const dateObj = new Date(year, month - 1, day);
            return (
              <div key={day} className={`flex items-center justify-between rounded-lg border px-3 py-2 ${status ? statusColor[status] : "border-white/10 bg-white/[0.02]"}`}>
                <div>
                  <p className="text-sm font-medium">{day}</p>
                  <p className="text-[10px] text-slate-500">{dateObj.toLocaleDateString(undefined, { weekday: "short" })}</p>
                </div>
                <select
                  value={status || ""}
                  onChange={(e) => handleMark(day, e.target.value)}
                  className="rounded-md border border-white/10 bg-base-800 px-2 py-1 text-xs text-slate-300"
                >
                  <option value="">Mark</option>
                  {statusOptions.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default EmployeeProfile;
