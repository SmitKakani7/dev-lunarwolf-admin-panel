import axiosInstance from "@/lib/axiosInstance";

/**
 * Broker Credit Requests — Admin Service Layer
 *
 * All endpoints hit the backend REST API via axiosInstance (which handles
 * Bearer token attachment and 401 refresh automatically).
 *
 * Response envelope (success):
 *   { status: "success", success: true, message: "…", data: { … } }
 *
 * Error shape:
 *   { detail: "user-facing message" }
 */

const getApiBaseUrl = () => {
  const base =
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    "";
  if (!base) return "/api/v1";
  const cleaned = base.replace(/\/+$/, "");
  return cleaned.endsWith("/api/v1") ? cleaned : `${cleaned}/api/v1`;
};

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Extract a user-facing error message from an Axios error.
 * The backend sends `{ detail: "…" }` for 400 / 409 / 422 errors.
 */
export function extractErrorDetail(error) {
  const data = error?.response?.data;
  if (typeof data?.detail === "string" && data.detail.trim()) return data.detail;
  if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
    return data.detail.map((d) => d.msg).join(", ");
  }
  if (typeof data?.message === "string" && data.message.trim()) return data.message;
  return error?.message || "An unexpected error occurred";
}

/**
 * Returns the HTTP status code from an Axios error, or null.
 */
export function extractErrorStatus(error) {
  return error?.response?.status ?? null;
}

/**
 * Detect whether a 409 conflict error means the request was already acted on
 * by another admin (should toast + refresh) vs a business conflict where the
 * admin should reject the request (show banner with Reject shortcut).
 */
export function isAlreadyProcessedConflict(detail = "") {
  const lower = String(detail).toLowerCase();
  return (
    lower.includes("already approved") ||
    lower.includes("already rejected") ||
    lower.includes("already processed")
  );
}

// ─── Admin Endpoints ────────────────────────────────────────────────────────

/**
 * Fetch pending broker credit requests (defaults to status=pending).
 *
 * GET /api/v1/broker/admin/pending
 *
 * @param {Object} params
 * @param {string} [params.status="pending"] - pending | approved | rejected | all
 * @param {string} [params.broker_name]      - filter by broker name
 * @param {string} [params.request_type]     - welcome | link | deposit | lot
 * @param {number} [params.page=1]
 * @param {number} [params.page_size=20]
 * @returns {{ requests: Array, total: number, page: number, page_size: number, status: string }}
 */
export async function fetchPendingRequests({
  status = "pending",
  broker_name,
  request_type,
  page = 1,
  page_size = 20,
} = {}) {
  const params = { status, page, page_size };
  if (broker_name && broker_name !== "all") params.broker_name = broker_name;
  if (request_type && request_type !== "all") params.request_type = request_type;

  const response = await axiosInstance.get(
    `${getApiBaseUrl()}/broker/admin/pending`,
    { params }
  );

  const payload = response?.data?.data ?? response?.data ?? {};
  return {
    requests: Array.isArray(payload?.requests) ? payload.requests : [],
    total: Number(payload?.total ?? 0),
    page: Number(payload?.page ?? page),
    page_size: Number(payload?.page_size ?? page_size),
    status: payload?.status ?? status,
  };
}

/**
 * Fetch all broker credit requests (defaults to status=all).
 *
 * GET /api/v1/broker/admin/requests
 */
export async function fetchAllRequests({
  status = "all",
  broker_name,
  request_type,
  page = 1,
  page_size = 20,
} = {}) {
  const params = { status, page, page_size };
  if (broker_name && broker_name !== "all") params.broker_name = broker_name;
  if (request_type && request_type !== "all") params.request_type = request_type;

  const response = await axiosInstance.get(
    `${getApiBaseUrl()}/broker/admin/requests`,
    { params }
  );

  const payload = response?.data?.data ?? response?.data ?? {};
  return {
    requests: Array.isArray(payload?.requests) ? payload.requests : [],
    total: Number(payload?.total ?? 0),
    page: Number(payload?.page ?? page),
    page_size: Number(payload?.page_size ?? page_size),
    status: payload?.status ?? status,
  };
}

/**
 * Approve a broker credit request.
 *
 * POST /api/v1/broker/admin/requests/{id}/approve
 *
 * @param {string} requestId
 * @param {Object} payload - Varies by request type:
 *   welcome / link: { account_number: "…" }
 *   deposit:        { deposit_amount: 350 }
 *   lot:            { lot_count: 2.5 }
 * @returns {{ request_type, credits_awarded, lots_from?, lots_to?, message }}
 */
export async function approveRequest(requestId, payload) {
  const response = await axiosInstance.post(
    `${getApiBaseUrl()}/broker/admin/requests/${requestId}/approve`,
    payload
  );

  const envelope = response?.data || {};
  const inner =
    envelope?.data && typeof envelope.data === "object"
      ? envelope.data
      : envelope;

  return {
    ...inner,
    message: inner?.message || envelope?.message || null,
  };
}

/**
 * Reject a broker credit request.
 *
 * POST /api/v1/broker/admin/requests/{id}/reject
 *
 * @param {string} requestId
 * @param {string} reason - Required rejection reason (shown to the user)
 * @returns {{ message }}
 */
export async function rejectRequest(requestId, reason) {
  const response = await axiosInstance.post(
    `${getApiBaseUrl()}/broker/admin/requests/${requestId}/reject`,
    { reason }
  );

  const envelope = response?.data || {};
  const inner =
    envelope?.data && typeof envelope.data === "object"
      ? envelope.data
      : envelope;

  return {
    ...inner,
    message: inner?.message || envelope?.message || null,
  };
}
