import api from "./api";

export const getRevenueExpenseTrend = () => api.get("/analytics/revenue-expense").then((r) => r.data);
export const getClientGrowth = () => api.get("/analytics/client-growth").then((r) => r.data);
export const getProjectAnalytics = () => api.get("/analytics/projects").then((r) => r.data);
export const getClientAnalytics = () => api.get("/analytics/clients").then((r) => r.data);
