import api from "./api";

export const getEvents = (params) => api.get("/calendar", { params }).then((r) => r.data);
export const createEvent = (data) => api.post("/calendar", data).then((r) => r.data);
export const updateEvent = (id, data) => api.put(`/calendar/${id}`, data).then((r) => r.data);
export const deleteEvent = (id) => api.delete(`/calendar/${id}`).then((r) => r.data);
