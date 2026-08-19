import axiosInstance from "@/lib/axiosInstance";

export const getDashboardStats = () =>
  axiosInstance.get("/admin/dashboard/stats");

export const getDashboardCharts = (params) =>
  axiosInstance.get("/admin/dashboard/charts", { params });

export const getAdminDashboardDataApi = (roleId = null) =>
  axiosInstance.get("/dashboard/admin", {
    params: roleId ? { role_id: roleId } : {},
  });

