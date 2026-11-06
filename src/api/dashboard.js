import axiosInstance from "@/lib/axiosInstance";

export const getDashboardStats = () =>
  axiosInstance.get("/admin/dashboard/stats");

export const getDashboardCharts = (params) =>
  axiosInstance.get("/admin/dashboard/charts", { params });

export const getAdminDashboardDataApi = (roleId = null, region = null) => {
  const params = {};
  if (roleId) params.role_id = roleId;
  if (region) params.region = region;
  return axiosInstance.get("/dashboard/admin", { params });
};
