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

function parseLocalBoundaryMs(dateInput, endOfDay = false) {
  if (!dateInput) return NaN;
  const parts = String(dateInput).trim().split("-");
  if (parts.length !== 3) return NaN;
  const [y, m, d] = parts.map(Number);
  if (!y || !m || !d) return NaN;
  const dt = endOfDay
    ? new Date(y, m - 1, d, 23, 59, 59, 999)
    : new Date(y, m - 1, d, 0, 0, 0, 0);
  return dt.getTime();
}

export function filterRequestsByDateRange(requests = [], startDate = "", endDate = "") {
  const startMs = parseLocalBoundaryMs(startDate, false);
  const endMs = parseLocalBoundaryMs(endDate, true);
  if (Number.isNaN(startMs) && Number.isNaN(endMs)) return requests;

  return requests.filter((req) => {
    const createdMs = req?.created_at ? Date.parse(req.created_at) : NaN;
    if (Number.isNaN(createdMs)) return false;
    if (!Number.isNaN(startMs) && createdMs < startMs) return false;
    if (!Number.isNaN(endMs) && createdMs > endMs) return false;
    return true;
  });
}

async function fetchBrokerRequestsPage(
  endpoint,
  {
    status,
    broker_name,
    request_type,
    start_date,
    end_date,
    page = 1,
    page_size = 20,
  }
) {
  const params = { status, page, page_size };
  if (broker_name && broker_name !== "all") params.broker_name = broker_name;
  if (request_type && request_type !== "all") params.request_type = request_type;
  if (start_date) params.start_date = start_date;
  if (end_date) params.end_date = end_date;

  const response = await axiosInstance.get(
    `${getApiBaseUrl()}${endpoint}`,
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
 * Fetch pending broker credit requests (defaults to status=pending).
 *
 * GET /api/v1/broker/admin/pending
 *
 * @param {Object} params
 * @param {string} [params.status="pending"] - pending | approved | rejected | all
 * @param {string} [params.broker_name]      - filter by broker name
 * @param {string} [params.request_type]     - welcome | link | deposit | lot
 * @param {string} [params.start_date]       - YYYY-MM-DD
 * @param {string} [params.end_date]         - YYYY-MM-DD
 * @param {number} [params.page=1]
 * @param {number} [params.page_size=20]
 * @returns {{ requests: Array, total: number, page: number, page_size: number, status: string }}
 */
export async function fetchPendingRequests({
  status = "pending",
  broker_name,
  request_type,
  start_date,
  end_date,
  page = 1,
  page_size = 20,
} = {}) {
  return fetchBrokerRequestsPage("/broker/admin/pending", {
    status,
    broker_name,
    request_type,
    start_date,
    end_date,
    page,
    page_size,
  });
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
  start_date,
  end_date,
  page = 1,
  page_size = 20,
} = {}) {
  return fetchBrokerRequestsPage("/broker/admin/requests", {
    status,
    broker_name,
    request_type,
    start_date,
    end_date,
    page,
    page_size,
  });
}

/**
 * Fetch all broker credit requests matching active filters (for date-range filtering
 * and Excel/PDF exports). Paginates across pages and applies client-side date range
 * filtering so date filters work even if the backend ignores start_date/end_date.
 */
export async function fetchAllBrokerRequestsForExport({
  status = "pending",
  broker_name,
  request_type,
  start_date = "",
  end_date = "",
} = {}) {
  const fetcher = status === "pending" ? fetchPendingRequests : fetchAllRequests;
  const allRequests = [];
  const batchSize = 100;
  let currentPage = 1;
  const maxPages = 50;

  while (currentPage <= maxPages) {
    const res = await fetcher({
      status,
      broker_name,
      request_type,
      start_date: start_date || undefined,
      end_date: end_date || undefined,
      page: currentPage,
      page_size: batchSize,
    });
    const batch = res?.requests || [];
    allRequests.push(...batch);
    const effectiveSize = res?.page_size || batchSize;
    if (batch.length === 0 || batch.length < effectiveSize || allRequests.length >= (res?.total || 0)) {
      break;
    }
    currentPage += 1;
  }

  return start_date || end_date
    ? filterRequestsByDateRange(allRequests, start_date, end_date)
    : allRequests;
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
