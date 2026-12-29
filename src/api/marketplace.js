import axiosInstance from "@/lib/axiosInstance";

const CATEGORIES_BASE = "/admin/marketplace/categories";
const STRATEGIES_BASE = "/admin/marketplace/strategies";
const REQUESTS_BASE = "/admin/marketplace/requests";

/**
 * Extract human-readable error message from backend error response.
 * Supports:
 * - Body A: { success: false, message, error_code, details }
 * - Body B: { detail: string | Array<{ loc, msg, ... }> }
 */
export function getMarketplaceErrorMessage(body) {
  if (!body) return "Something went wrong";
  if (typeof body.message === "string" && body.message.trim()) return body.message;
  if (Array.isArray(body.detail)) {
    const msgs = body.detail
      .map((d) => {
        if (!d?.msg) return null;
        const field = Array.isArray(d.loc) ? d.loc[d.loc.length - 1] : null;
        return field ? `${field}: ${d.msg}` : d.msg;
      })
      .filter(Boolean);
    if (msgs.length > 0) return msgs.join(", ");
  }
  if (typeof body.detail === "string" && body.detail.trim()) return body.detail;
  return "Something went wrong";
}

function throwFormattedError(err) {
  const status = err?.response?.status;
  const body = err?.response?.data;
  const msg = body
    ? getMarketplaceErrorMessage(body)
    : err?.message || "Something went wrong";

  const error = new Error(typeof msg === "string" ? msg : "Something went wrong");
  error.status = status;
  error.code = body?.error_code || null;
  error.details = body?.details || null;
  throw error;
}

/**
 * Build FormData for POST / PUT /admin/marketplace/strategies.
 * NOTE: axiosInstance strips Content-Type automatically for FormData so the
 * browser attaches the multipart boundary.
 */
export function buildStrategyFormData({
  strategy_name,
  category_id,
  short_description,
  description,
  tutorial_video_links,
  execution_type,
  meta_no_required,
  is_active,
  plans,      // pass undefined on PUT if plans weren't touched
  imageFile,  // pass only when user selected a new file
}) {
  const fd = new FormData();
  fd.append("strategy_name", String(strategy_name || "").trim());
  fd.append("category_id", String(category_id || ""));

  if (short_description !== undefined) {
    fd.append("short_description", short_description ?? "");
  }
  if (description !== undefined) {
    fd.append("description", description ?? "");
  }
  if (tutorial_video_links !== undefined) {
    fd.append("tutorial_video_links", JSON.stringify(tutorial_video_links));
  }
  if (execution_type !== undefined) {
    fd.append("execution_type", execution_type ?? "");
  }

  fd.append("meta_no_required", String(Boolean(meta_no_required)));
  fd.append("is_active", String(Boolean(is_active)));

  if (plans !== undefined) {
    fd.append("plans", JSON.stringify(plans));
  }
  if (imageFile) {
    fd.append("image", imageFile);
  }
  return fd;
}

// ---------------------------------------------------------------------------
// Categories (Admin)
// ---------------------------------------------------------------------------

/** GET /admin/marketplace/categories */
export async function getAdminCategories(params = {}) {
  try {
    const res = await axiosInstance.get(CATEGORIES_BASE, { params });
    return res.data;
  } catch (err) {
    throwFormattedError(err);
  }
}

/** POST /admin/marketplace/categories */
export async function createAdminCategory(payload) {
  try {
    const res = await axiosInstance.post(CATEGORIES_BASE, payload);
    return res.data;
  } catch (err) {
    throwFormattedError(err);
  }
}

/** PUT /admin/marketplace/categories/{category_id} */
export async function updateAdminCategory(categoryId, payload) {
  try {
    const res = await axiosInstance.put(`${CATEGORIES_BASE}/${categoryId}`, payload);
    return res.data;
  } catch (err) {
    throwFormattedError(err);
  }
}

/** DELETE /admin/marketplace/categories/{category_id} */
export async function deleteAdminCategory(categoryId) {
  try {
    const res = await axiosInstance.delete(`${CATEGORIES_BASE}/${categoryId}`);
    return res.data;
  } catch (err) {
    throwFormattedError(err);
  }
}

// ---------------------------------------------------------------------------
// Strategies (Admin)
// ---------------------------------------------------------------------------

/** GET /admin/marketplace/strategies */
export async function getAdminStrategies(params = {}) {
  try {
    const res = await axiosInstance.get(STRATEGIES_BASE, { params });
    return res.data;
  } catch (err) {
    throwFormattedError(err);
  }
}

/** POST /admin/marketplace/strategies (multipart/form-data) */
export async function createAdminStrategy(formData) {
  try {
    const res = await axiosInstance.post(STRATEGIES_BASE, formData);
    return res.data;
  } catch (err) {
    throwFormattedError(err);
  }
}

/** PUT /admin/marketplace/strategies/{strategy_id} (multipart/form-data) */
export async function updateAdminStrategy(strategyId, formData) {
  try {
    const res = await axiosInstance.put(`${STRATEGIES_BASE}/${strategyId}`, formData);
    return res.data;
  } catch (err) {
    throwFormattedError(err);
  }
}

/**
 * Toggle strategy visibility via PUT /admin/marketplace/strategies/{strategy_id}
 * (replaces removed PATCH .../strategies/{strategy_id}/status route).
 */
export async function updateAdminStrategyStatus(strategyId, isActive) {
  try {
    const fd = new FormData();
    fd.append("is_active", String(Boolean(isActive)));
    const res = await axiosInstance.put(`${STRATEGIES_BASE}/${strategyId}`, fd);
    return res.data;
  } catch (err) {
    throwFormattedError(err);
  }
}

/** DELETE /admin/marketplace/strategies/{strategy_id} */
export async function deleteAdminStrategy(strategyId) {
  try {
    const res = await axiosInstance.delete(`${STRATEGIES_BASE}/${strategyId}`);
    return res.data;
  } catch (err) {
    throwFormattedError(err);
  }
}

// ---------------------------------------------------------------------------
// Requests (Admin)
// ---------------------------------------------------------------------------

/** GET /admin/marketplace/requests */
export async function getAdminRequests(params = {}) {
  try {
    const res = await axiosInstance.get(REQUESTS_BASE, { params });
    return res.data;
  } catch (err) {
    throwFormattedError(err);
  }
}

/**
 * Lookup a single request via GET /admin/marketplace/requests?request_id={id}&page=1&limit=1
 * (replaces removed GET /admin/marketplace/requests/{request_id} route).
 */
export async function getAdminRequestById(requestId) {
  try {
    const res = await axiosInstance.get(REQUESTS_BASE, {
      params: { request_id: requestId, page: 1, limit: 1 },
    });
    const payload = res.data;
    const items = Array.isArray(payload?.data?.items)
      ? payload.data.items
      : Array.isArray(payload?.items)
        ? payload.items
        : [];
    return {
      ...payload,
      data: items[0] || null,
    };
  } catch (err) {
    throwFormattedError(err);
  }
}

/** PATCH /admin/marketplace/requests/{request_id}/status */
export async function updateAdminRequestStatus(requestId, status) {
  try {
    const res = await axiosInstance.patch(`${REQUESTS_BASE}/${requestId}/status`, {
      status,
    });
    return res.data;
  } catch (err) {
    throwFormattedError(err);
  }
}
