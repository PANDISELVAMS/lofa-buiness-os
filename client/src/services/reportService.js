import api from "./api";

const downloadPDF = async (endpoint, filename) => {
  const response = await api.get(endpoint, { responseType: "blob" });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `${filename}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
};

export const downloadClientReport = () => downloadPDF("/reports/clients", "client-report");
export const downloadProjectReport = () => downloadPDF("/reports/projects", "project-report");
export const downloadRevenueReport = () => downloadPDF("/reports/revenue", "revenue-report");
export const downloadPendingPaymentReport = () => downloadPDF("/reports/pending-payments", "pending-payment-report");
export const downloadAnalyticsReport = () => downloadPDF("/reports/analytics", "analytics-report");
export const downloadAttendanceReport = () => downloadPDF("/reports/attendance", "attendance-report");