import axiosInstance from "@/lib/axiosInstance";

export const getDashboardStats = () =>
  axiosInstance.get("/admin/dashboard/stats");

export const getDashboardCharts = (params) =>
  axiosInstance.get("/admin/dashboard/charts", { params });

export const getAdminDashboardDataApi = (roleId = null, countryCode = null) => {
  const params = {};
  if (roleId) params.role_id = roleId;
  if (countryCode) params.country_code = countryCode;
  return axiosInstance.get("/dashboard/admin", { params });
};
