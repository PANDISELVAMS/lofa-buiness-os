import api from "./api";

export const getFiles = (params) => api.get("/files", { params }).then((r) => r.data);

export const uploadFile = (file, kind = "general", id = "") => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("kind", kind);
  if (id) formData.append("id", id);
  return api.post("/files/upload", formData, { headers: { "Content-Type": "multipart/form-data" } }).then((r) => r.data);
};

export const deleteFile = (id) => api.delete(`/files/${id}`).then((r) => r.data);
