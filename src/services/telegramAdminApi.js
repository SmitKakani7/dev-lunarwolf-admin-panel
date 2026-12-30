import axiosInstance from "@/lib/axiosInstance";

// Base path relative to NEXT_PUBLIC_BACKEND_URL (which already ends with /api/v1).
const BASE = "/telegram/assistant";

async function formatApiError(err, fallback = "Something went wrong") {
  const status = err?.response?.status;
  let body = err?.response?.data;

  // CSV export uses responseType: "blob", so error JSON comes back as a Blob.
  if (typeof Blob !== "undefined" && body instanceof Blob) {
    try {
      body = JSON.parse(await body.text());
    } catch {
      body = null;
    }
  }

  let message = "";
  if (typeof body === "string") {
    message = body;
  } else if (body?.message) {
    message = String(body.message);
  } else if (Array.isArray(body?.detail)) {
    message = body.detail.map((d) => d?.msg || d?.message).filter(Boolean).join(", ");
  } else if (body?.detail) {
    message = String(body.detail);
  } else if (body?.error) {
    message = String(body.error);
  }

  const error = new Error(message || err?.message || fallback);
  error.status = status;
  error.data = body;
  return error;
}

const unwrapData = (res) => (res?.data?.data !== undefined ? res.data.data : res?.data);

async function request(fn, fallback) {
  try {
    return unwrapData(await fn());
  } catch (err) {
    throw await formatApiError(err, fallback);
  }
}

// 1. GET /overview
export const getOverview = () =>
  request(() => axiosInstance.get(`${BASE}/overview`), "Failed to load Telegram overview");

// 2. GET /health
export const getHealth = () =>
  request(() => axiosInstance.get(`${BASE}/health`), "Failed to check Telegram bot health");

// 3. GET /config
export const getConfig = () =>
  request(() => axiosInstance.get(`${BASE}/config`), "Failed to load bot settings");

// 4. PUT /config
export const updateConfig = (body) =>
  request(() => axiosInstance.put(`${BASE}/config`, body), "Failed to save bot settings");

// 5. GET /users
export const listUsers = ({ status = "all", search = "", page = 1, pageSize = 20 } = {}) => {
  const params = { status, page, page_size: pageSize };
  if (search?.trim()) params.search = search.trim();
  return request(() => axiosInstance.get(`${BASE}/users`, { params }), "Failed to load users");
};

// 6. GET /users/export
export async function exportUsersCsv({ status = "all", search = "" } = {}) {
  try {
    const params = { status };
    if (search?.trim()) params.search = search.trim();

    const res = await axiosInstance.get(`${BASE}/users/export`, {
      params,
      responseType: "blob",
    });

    const blob =
      res.data instanceof Blob
        ? res.data
        : new Blob([res.data], { type: "text/csv;charset=utf-8;" });
    const safeStatus = String(status || "all").replace(/[^a-z0-9_-]/gi, "_").toLowerCase();
    const filename = `telegram_users_${safeStatus}.csv`;

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    return filename;
  } catch (err) {
    throw await formatApiError(err, "Failed to export Telegram users CSV");
  }
}

// 7. GET /escalations
export const listEscalations = async () => {
  const data = await request(
    () => axiosInstance.get(`${BASE}/escalations`),
    "Failed to load escalations"
  );
  return Array.isArray(data) ? data : [];
};

// 8. POST /escalations/{pending_id}/reply
export const replyEscalation = (pendingId, replyText) =>
  request(
    () =>
      axiosInstance.post(`${BASE}/escalations/${encodeURIComponent(pendingId)}/reply`, {
        reply_text: replyText,
      }),
    "Failed to send reply"
  );
