import api from "./api";

export const updateProfile = (data) => api.put("/settings/profile", data).then((r) => r.data);
export const changePassword = (data) => api.put("/settings/password", data).then((r) => r.data);
export const getBusinessDetails = () => api.get("/settings/business").then((r) => r.data);
export const updateBusinessDetails = (data) => api.put("/settings/business", data).then((r) => r.data);
export const logoutAllSessions = () => api.post("/settings/logout-all").then((r) => r.data);
