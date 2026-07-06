import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import toast from "react-hot-toast";
import * as attendanceService from "../services/attendanceService";
import * as reportService from "../services/reportService";
import Loader from "../components/Loader";

const Attendance = () => {
  const [monthDate, setMonthDate] = useState(new Date());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const month = monthDate.getMonth() + 1;
  const year = monthDate.getFullYear();

  const fetchSummary = async () => {
    setLoading(true);
    try {
      const res = await attendanceService.getDashboardAttendanceSummary(month, year);
      setData(res);
    } catch (err) {
      toast.error("Failed to load attendance");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, year]);

  const changeMonth = (delta) => setMonthDate(new Date(year, month - 1 + delta, 1));

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await reportService.downloadAttendanceReport();
      toast.success("Attendance report downloaded");
    } catch (err) {
      toast.error("Failed to generate report");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Attendance</h1>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1.5">
            <button onClick={() => changeMonth(-1)} className="rounded-md p-1 text-slate-400 hover:bg-white/10">
              <ChevronLeft size={16} />
            </button>
            <span className="min-w-[110px] text-center text-sm text-slate-300">
              {monthDate.toLocaleString("default", { month: "long", year: "numeric" })}
            </span>
            <button onClick={() => changeMonth(1)} className="rounded-md p-1 text-slate-400 hover:bg-white/10">
              <ChevronRight size={16} />
            </button>
          </div>
          <button onClick={handleDownload} disabled={downloading} className="btn-secondary text-xs">
            <Download size={14} /> {downloading ? "..." : "Download Report"}
          </button>
        </div>
      </div>

      {loading ? (
        <Loader />
      ) : !data || data.summary.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">No active employees yet.</div>
      ) : (
        <>
          <p className="mb-3 text-xs text-slate-500">
            Day {data.workingDaysElapsed} of {data.workingDaysInMonth} working days elapsed this month (Sundays excluded)
          </p>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/5 text-slate-400">
                  <th className="px-5 py-3 font-medium">Employee</th>
                  <th className="px-5 py-3 font-medium">Department</th>
                  <th className="px-5 py-3 font-medium">Present Days</th>
                  <th className="px-5 py-3 font-medium">Half Days</th>
                  <th className="px-5 py-3 font-medium">Salary Earned So Far</th>
                  <th className="px-5 py-3 font-medium">Full Month Salary</th>
                  <th className="px-5 py-3 font-medium text-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {data.summary.map((emp) => (
                  <tr key={emp.employeeId} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-medium">{emp.name}</td>
                    <td className="px-5 py-3.5 text-slate-400">{emp.department || "—"}</td>
                    <td className="px-5 py-3.5 text-slate-400">
                      {emp.presentDays} / {emp.workingDaysElapsed}
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">{emp.halfDays}</td>
                    <td className="px-5 py-3.5 text-green-400">${emp.currentEarnedSalary}</td>
                    <td className="px-5 py-3.5 text-slate-400">${emp.fullMonthSalary}</td>
                    <td className="px-5 py-3.5 text-right">
                      <Link to={`/employees/${emp.employeeId}`} className="text-xs font-medium text-brand-purple hover:underline">
                        View / Mark
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default Attendance;
