import api from "./api";

export const getTasks = (params) => api.get("/tasks", { params }).then((r) => r.data);
export const getTask = (id) => api.get(`/tasks/${id}`).then((r) => r.data);
export const createTask = (data) => api.post("/tasks", data).then((r) => r.data);
export const updateTask = (id, data) => api.put(`/tasks/${id}`, data).then((r) => r.data);
export const deleteTask = (id) => api.delete(`/tasks/${id}`).then((r) => r.data);
export const addTaskComment = (id, text) => api.post(`/tasks/${id}/comments`, { text }).then((r) => r.data);

export const uploadTaskAttachment = (id, file) => {
  const formData = new FormData();
  formData.append("file", file);
  return api.post(`/tasks/${id}/attachments`, formData, { headers: { "Content-Type": "multipart/form-data" } }).then((r) => r.data);
};
export const deleteTaskAttachment = (id, attachmentId) =>
  api.delete(`/tasks/${id}/attachments/${attachmentId}`).then((r) => r.data);