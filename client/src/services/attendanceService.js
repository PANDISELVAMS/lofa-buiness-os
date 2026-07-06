import api from "./api";

export const markAttendance = (data) => api.post("/attendance", data).then((r) => r.data);
export const getAttendanceForMonth = (employeeId, month, year) =>
  api.get(`/attendance/${employeeId}`, { params: { month, year } }).then((r) => r.data);
export const getAttendanceSummary = (employeeId, month, year) =>
  api.get(`/attendance/${employeeId}/summary`, { params: { month, year } }).then((r) => r.data);
export const deleteAttendance = (id) => api.delete(`/attendance/${id}`).then((r) => r.data);
export const getDashboardAttendanceSummary = (month, year) =>
  api.get("/attendance/dashboard-summary", { params: { month, year } }).then((r) => r.data);
