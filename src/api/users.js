import axiosInstance from "@/lib/axiosInstance";

const BASE = "/admin/users";

export const getUsers = (params) =>
  axiosInstance.get(BASE, { params });

export const getPendingUsers = (params) =>
  axiosInstance.get("/admin/pending-users", { params });

export const getUserById = (id) =>
  axiosInstance.get(`${BASE}/${id}/profile`);

export const approveUser = (id) =>
  axiosInstance.post(`${BASE}/${id}/approve`);

export const rejectUser = (id, data) =>
  axiosInstance.post(`${BASE}/${id}/reject`, data);

export const getUserCredits = (id) =>
  axiosInstance.get(`${BASE}/${id}/credits`);

export const getUserQuestionHistory = (id, params) => {
  const url = (!id || id === "all") ? `${BASE}/question-history` : `${BASE}/question-history/${id}`;
  return axiosInstance.get(url, { params });
};

export const getUserBlogHistory = (id, params) => {
  const url = (!id || id === "all") ? `${BASE}/blog-history` : `${BASE}/blog-history/${id}`;
  return axiosInstance.get(url, { params });
};

export const getUserLoginHistory = (id, params) => {
  const url = (!id || id === "all") ? `${BASE}/login-history` : `${BASE}/login-history/${id}`;
  return axiosInstance.get(url, { params });
};

export const getUserActivityHistory = (id, params) => {
  const url = (!id || id === "all") ? `${BASE}/activity-history` : `${BASE}/activity-history/${id}`;
  return axiosInstance.get(url, { params });
};

export const getUserAnalysisHistory = (id, params) => {
  const url = (!id || id === "all") ? `${BASE}/analysis-history` : `${BASE}/analysis-history/${id}`;
  return axiosInstance.get(url, { params });
};

export const assignSubAdmin = (id, data) =>
  axiosInstance.post(`${BASE}/${id}/assign-sub-admin`, data);

export const deleteUser = (id) =>
  axiosInstance.delete(`${BASE}/${id}`);

export const updateUserStatus = (id, data) =>
  axiosInstance.patch(`${BASE}/${id}/status`, data);

export const addUserCredits = (id, data) =>
  axiosInstance.post(`/users/${id}/credits`, data);
