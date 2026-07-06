import api from "./api";

export const getBusinessAdvice = (topic, question) =>
  api.post("/ai/advice", { topic, question }).then((r) => r.data);
export const getBusinessHealthScore = () => api.get("/ai/health-score").then((r) => r.data);
export const getClientRiskAnalysis = (clientId) =>
  api.get(`/ai/client-risk/${clientId}`).then((r) => r.data);
export const getAiHistory = () => api.get("/ai/history").then((r) => r.data);
