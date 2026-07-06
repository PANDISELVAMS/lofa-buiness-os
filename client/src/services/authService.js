import api from "./api";

export const registerUser = (data) => api.post("/auth/register", data).then((r) => r.data);
export const loginUser = (data) => api.post("/auth/login", data).then((r) => r.data);
export const getMe = () => api.get("/auth/me").then((r) => r.data);
export const logoutUser = () => api.post("/auth/logout").then((r) => r.data);
export const forgotPassword = (email) =>
  api.post("/auth/forgot-password", { email }).then((r) => r.data);
export const resetPassword = (token, password) =>
  api.put(`/auth/reset-password/${token}`, { password }).then((r) => r.data);
export const inviteTeamMember = (email, role) => api.post("/auth/invite", { email, role }).then((r) => r.data);
export const getPendingInvites = () => api.get("/auth/invites").then((r) => r.data);
export const registerViaInvite = (token, data) =>
  api.post(`/auth/register-invite/${token}`, data).then((r) => r.data);
export const getTeamMembers = () => api.get("/auth/team").then((r) => r.data);
export const updateTeamMemberRole = (userId, role) =>
  api.put(`/auth/team/${userId}/role`, { role }).then((r) => r.data);
export const deactivateTeamMember = (userId) => api.put(`/auth/team/${userId}/deactivate`).then((r) => r.data);
export const reactivateTeamMember = (userId) => api.put(`/auth/team/${userId}/reactivate`).then((r) => r.data);
