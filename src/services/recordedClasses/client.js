/**
 * HTTP client for the Recorded Classes API.
 * Tokens, refresh and the login redirect on 401 come from the shared axios instance.
 * This layer only unwraps `{ data, meta }` and turns every failure into one error class.
 */
import axiosInstance from "@/lib/axiosInstance";

const API_PREFIX = (process.env.NEXT_PUBLIC_BACKEND_URL || "").replace(/\/+$/, "").endsWith("/api/v1")
  ? ""
  : "/api/v1";

export class RecordedClassError extends Error {
  constructor(message, { status = 0, code = "", fieldErrors = {}, problems = [] } = {}) {
    super(message);
    this.name = "RecordedClassError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.problems = problems;
  }
}

const cleanMessage = (message) => String(message || "").replace(/^Value error,\s*/i, "");

/** Map both error formats (business rule and FastAPI validation) to one error class. */
export function toRecordedClassError(status, body) {
  const detail = body?.detail;

  if (Array.isArray(detail)) {
    const fieldErrors = {};
    detail.forEach(({ loc = [], msg }) => {
      const field = loc
        .filter((part, index) => !(index === 0 && ["body", "query", "path"].includes(part)))
        .join(".");
      if (field && !fieldErrors[field]) fieldErrors[field] = cleanMessage(msg);
    });
    return new RecordedClassError(cleanMessage(detail[0]?.msg) || "Please check the highlighted fields.", {
      status,
      code: "FIELD_ERRORS",
      fieldErrors,
    });
  }

  const source = detail && typeof detail === "object" ? detail : body || {};
  const message =
    source.message ||
    (typeof detail === "string" ? detail : "") ||
    "Something went wrong. Please try again.";

  return new RecordedClassError(message, {
    status,
    code: source.error_code || "",
    problems: Array.isArray(source.details?.problems) ? source.details.problems : [],
  });
}

/**
 * @param {string} path Path after /api/v1
 * @param {{ method?: string, body?: object, params?: object }} options Empty params are left out.
 * @returns {Promise<{ data: any, meta: { page: number, limit: number, total: number, pages: number } | null }>}
 */
export async function rcRequest(path, { method = "GET", body, params } = {}) {
  let response;
  try {
    response = await axiosInstance.request({
      url: `${API_PREFIX}${path}`,
      method,
      data: body,
      params: Object.fromEntries(
        Object.entries(params || {}).filter(([, value]) => value !== undefined && value !== null && value !== ""),
      ),
    });
  } catch (error) {
    if (error.response) throw toRecordedClassError(error.response.status, error.response.data);
    throw new RecordedClassError("Could not reach the server. Check your connection and try again.", {
      code: "NETWORK",
    });
  }

  const payload = response.data;
  if (!payload || payload.success === false) throw toRecordedClassError(response.status, payload);
  return { data: payload.data ?? null, meta: payload.meta ?? null };
}
