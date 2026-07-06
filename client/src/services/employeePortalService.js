import api from "./api";

export const getMyTasks = () => api.get("/portal/my-tasks").then((r) => r.data);
export const updateMyTaskStatus = (id, status) =>
  api.put(`/portal/my-tasks/${id}/status`, { status }).then((r) => r.data);
export const addMyTaskComment = (id, text) =>
  api.post(`/portal/my-tasks/${id}/comments`, { text }).then((r) => r.data);
export const getMyAttendance = (month, year) =>
  api.get("/portal/my-attendance", { params: { month, year } }).then((r) => r.data);
export const markMyAttendance = (date, status) =>
  api.post("/portal/my-attendance", { date, status }).then((r) => r.data);

const downloadPDF = async (url, filename) => {
  const response = await api.get(url, { responseType: "blob" });
  const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = blobUrl;
  link.setAttribute("download", `${filename}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
};

export const downloadMySalaryReport = () => downloadPDF("/portal/my-salary-report", "my-salary-report");
export const downloadMyTaskReport = () => downloadPDF("/portal/my-task-report", "my-task-report");
export const getMyWorkAdvice = (topic, question) =>
  api.post("/portal/my-ai/advice", { topic, question }).then((r) => r.data);