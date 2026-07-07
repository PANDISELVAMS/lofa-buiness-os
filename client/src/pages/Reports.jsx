import { useState } from "react";
import { FileText, Users, FolderKanban, DollarSign, BarChart3, Download, Wallet, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import * as reportService from "../services/reportService";

const reports = [
  { id: "clients", label: "Client Report", desc: "All clients with contact info and status", icon: Users, action: reportService.downloadClientReport },
  { id: "projects", label: "Project Report", desc: "All projects with progress and priority", icon: FolderKanban, action: reportService.downloadProjectReport },
  { id: "revenue", label: "Revenue Report", desc: "All invoices with payment status", icon: DollarSign, action: reportService.downloadRevenueReport },
  { id: "pending-payments", label: "Pending Payment Report", desc: "Unsettled invoices with remaining balance due, sorted by due date", icon: AlertCircle, action: reportService.downloadPendingPaymentReport },
  { id: "analytics", label: "Analytics Summary", desc: "Revenue, expenses, and profit overview", icon: BarChart3, action: reportService.downloadAnalyticsReport },
  { id: "attendance", label: "Total Employee Salary Report", desc: "Every employee's attendance + calculated salary for this month", icon: Wallet, action: reportService.downloadAttendanceReport },
];

const Reports = () => {
  const [downloading, setDownloading] = useState(null);

  const handleDownload = async (report) => {
    setDownloading(report.id);
    try {
      await report.action();
      toast.success(`${report.label} downloaded`);
    } catch (err) {
      toast.error("Failed to generate report");
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">Reports</h1>
      <p className="mb-6 text-sm text-slate-400">Generate and download PDF reports of your business data.</p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {reports.map((r) => (
          <div key={r.id} className="card flex items-center justify-between p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-purple/15 text-brand-purple">
                <r.icon size={18} />
              </div>
              <div>
                <p className="font-medium">{r.label}</p>
                <p className="text-xs text-slate-500">{r.desc}</p>
              </div>
            </div>
            <button
              onClick={() => handleDownload(r)}
              disabled={downloading === r.id}
              className="btn-secondary shrink-0"
            >
              <Download size={15} /> {downloading === r.id ? "..." : "PDF"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Reports;