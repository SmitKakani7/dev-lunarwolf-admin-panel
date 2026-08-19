import axiosInstance from "@/lib/axiosInstance";

const BASE = "/crm";

// ─── Dashboard ────────────────────────────────────────────────────────────────
export const getCrmDashboard = (params = {}) => {
  const query = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
  );
  return axiosInstance.get(`${BASE}/dashboard/filter`, { params: query });
};

// ─── Leads ────────────────────────────────────────────────────────────────────
export const getLeads = (params = {}) => {
  // Remove undefined/null/empty values
  const query = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
  );
  return axiosInstance.get(`${BASE}/leads`, { params: query });
};

export const getLeadById = (id) =>
  axiosInstance.get(`${BASE}/leads/${id}`);

export const createLead = (data) =>
  axiosInstance.post(`${BASE}/leads`, data);

export const updateLeadStatus = (id, status) =>
  axiosInstance.patch(`${BASE}/leads/${id}/status`, { status });

export const assignLead = (id, assigned_to) =>
  axiosInstance.patch(`${BASE}/leads/${id}/assign`, { assigned_to });

// ─── Meetings ─────────────────────────────────────────────────────────────────
export const scheduleMeeting = (leadId, data) =>
  axiosInstance.post(`${BASE}/leads/${leadId}/meetings`, data);

export const updateMeetingMom = (meetingId, mom) =>
  axiosInstance.patch(`${BASE}/meetings/${meetingId}/mom`, { mom });

// ─── Follow-ups ───────────────────────────────────────────────────────────────
export const scheduleFollowUp = (leadId, data) =>
  axiosInstance.post(`${BASE}/leads/${leadId}/follow-ups`, data);

// ─── Languages ───────────────────────────────────────────────────────────────
export const getLanguages = () =>
  axiosInstance.get(`${BASE}/languages`);

export const createLanguage = (data) =>
  axiosInstance.post(`${BASE}/languages`, data);

export const updateLanguage = (id, data) =>
  axiosInstance.patch(`${BASE}/languages/${id}`, data);

export const deleteLanguage = (id) =>
  axiosInstance.delete(`${BASE}/languages/${id}`);

// ─── Departments ─────────────────────────────────────────────────────────────
export const getDepartments = () =>
  axiosInstance.get(`${BASE}/departments`);

export const createDepartment = (data) =>
  axiosInstance.post(`${BASE}/departments`, data);

export const updateDepartment = (id, data) =>
  axiosInstance.patch(`${BASE}/departments/${id}`, data);

export const deleteDepartment = (id) =>
  axiosInstance.delete(`${BASE}/departments/${id}`);


