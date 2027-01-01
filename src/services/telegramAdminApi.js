import axiosInstance from "@/lib/axiosInstance";

// Base path relative to NEXT_PUBLIC_BACKEND_URL (which already ends with /api/v1).
const BASE = "/telegram/assistant";

function extractErrorCode(body) {
  if (!body || typeof body !== "object") return undefined;
  if (typeof body.code === "string" && body.code.trim()) return body.code.trim();
  if (typeof body.error_code === "string" && body.error_code.trim()) return body.error_code.trim();
  if (typeof body.details?.code === "string" && body.details.code.trim()) {
    return body.details.code.trim();
  }
  if (typeof body.error === "string" && /^[A-Z][A-Z0-9_]+$/.test(body.error.trim())) {
    return body.error.trim();
  }
  return undefined;
}

function readHeader(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === "function") return headers.get(name) ?? null;
  const lower = name.toLowerCase();
  const key = Object.keys(headers).find((k) => k.toLowerCase() === lower);
  return key ? headers[key] : null;
}

async function formatApiError(err, fallback = "Something went wrong") {
  const status = err?.response?.status;
  const headers = err?.response?.headers ?? null;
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
  } else if (typeof body?.error === "string") {
    message = body.error;
  } else if (body?.error?.message) {
    message = String(body.error.message);
  }

  const error = new Error(message || err?.message || fallback);
  error.status = status;
  error.data = body;
  error.code = extractErrorCode(body);
  error.details = body?.details ?? null;
  error.headers = headers;
  error.retryAfter = readHeader(headers, "retry-after");
  error.isNetworkError = !err?.response;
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

// 9. GET /channel-post-options
export const getChannelPostOptions = () =>
  request(
    () => axiosInstance.get(`${BASE}/channel-post-options`),
    "Failed to load channel post options"
  );

// 10. POST /channel-posts (preserves HTTP status so 200 sent vs 202 pending can be distinguished)
export async function createChannelPost(payload, idempotencyKey) {
  try {
    const res = await axiosInstance.post(`${BASE}/channel-posts`, payload, {
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
    });
    return {
      status: res.status,
      data: unwrapData(res),
      body: res.data,
      headers: res.headers,
    };
  } catch (err) {
    throw await formatApiError(err, "Failed to post to Telegram channel");
  }
}

// 11. GET /channel-posts?limit=25&offset=0
export const listChannelPosts = async ({ limit = 25, offset = 0 } = {}) => {
  const data = await request(
    () => axiosInstance.get(`${BASE}/channel-posts`, { params: { limit, offset } }),
    "Failed to load channel post history"
  );
  return Array.isArray(data) ? data : [];
};
