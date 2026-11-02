import axiosInstance from "@/lib/axiosInstance";

export const getDashboardStats = () =>
  axiosInstance.get("/admin/dashboard/stats");

export const getDashboardCharts = (params) =>
  axiosInstance.get("/admin/dashboard/charts", { params });

export const getAdminDashboardDataApi = (roleId = null, country = null) => {
  const params = {};
  if (roleId) params.role_id = roleId;
  if (country) params.country = country;
  return axiosInstance.get("/dashboard/admin", { params });
};
