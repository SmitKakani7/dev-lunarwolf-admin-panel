import axiosInstance from "@/lib/axiosInstance";

/**
 * Extract human-readable error message from Body A or Body B backend errors.
 * Body A: { success: false, message, error_code, details }
 * Body B: { detail: string | Array<{ loc, msg, ... }> }
 */
export function getErrorMessage(body) {
  if (body?.message) return body.message;
  if (Array.isArray(body?.detail)) {
    const msgs = body.detail.map((d) => d?.msg).filter(Boolean);
    if (msgs.length > 0) return msgs.join(", ");
  }
  return body?.detail ?? "Something went wrong";
}

function throwFormattedError(err) {
  const body = err?.response?.data;
  const msg = body ? getErrorMessage(body) : err?.message || "Something went wrong";
  const error = new Error(typeof msg === "string" ? msg : "Something went wrong");
  error.status = err?.response?.status;
  error.code = body?.error_code;
  throw error;
}

/**
 * List all cards for the admin panel (oldest first, includes hidden cards).
 * GET /api/v1/communities/all
 */
export async function fetchAllCommunities() {
  try {
    const res = await axiosInstance.get("/communities/all");
    return Array.isArray(res.data?.data) ? res.data.data : [];
  } catch (err) {
    throwFormattedError(err);
  }
}

/**
 * Add a new community card.
 * POST /api/v1/communities
 */
export async function createCommunity(payload) {
  const cleanFeatures = Array.isArray(payload?.features)
    ? payload.features.map((f) => String(f || "").trim()).filter(Boolean)
    : [];

  const cleanDescription =
    payload?.description !== undefined &&
    payload?.description !== null &&
    String(payload.description).trim() !== ""
      ? String(payload.description).trim()
      : null;

  const body = {
    platform: String(payload?.platform || "").trim(),
    title: String(payload?.title || "").trim(),
    link: String(payload?.link || "").trim(),
    description: cleanDescription,
    features: cleanFeatures,
    is_active: payload?.is_active !== undefined ? Boolean(payload.is_active) : true,
  };

  try {
    const res = await axiosInstance.post("/communities", body);
    return {
      data: res.data?.data,
      message: res.data?.message || "Community added successfully",
    };
  } catch (err) {
    throwFormattedError(err);
  }
}

/**
 * Edit, hide, or show a community card (send only changed fields).
 * PATCH /api/v1/communities/{id}
 */
export async function updateCommunity(id, changedFields) {
  if (!id) throw new Error("Community id is required");

  const body = {};

  if (Object.prototype.hasOwnProperty.call(changedFields, "platform")) {
    body.platform = String(changedFields.platform || "").trim();
  }
  if (Object.prototype.hasOwnProperty.call(changedFields, "title")) {
    body.title = String(changedFields.title || "").trim();
  }
  if (Object.prototype.hasOwnProperty.call(changedFields, "link")) {
    body.link = String(changedFields.link || "").trim();
  }
  if (Object.prototype.hasOwnProperty.call(changedFields, "description")) {
    const val = changedFields.description;
    body.description =
      val !== null && val !== undefined && String(val).trim() !== ""
        ? String(val).trim()
        : null;
  }
  if (Object.prototype.hasOwnProperty.call(changedFields, "features")) {
    body.features = Array.isArray(changedFields.features)
      ? changedFields.features.map((f) => String(f || "").trim()).filter(Boolean)
      : [];
  }
  if (Object.prototype.hasOwnProperty.call(changedFields, "is_active")) {
    body.is_active = Boolean(changedFields.is_active);
  }

  try {
    const res = await axiosInstance.patch(`/communities/${id}`, body);
    return {
      data: res.data?.data,
      message: res.data?.message || "Community updated successfully",
    };
  } catch (err) {
    throwFormattedError(err);
  }
}

/**
 * Delete a community card permanently.
 * DELETE /api/v1/communities/{id}
 */
export async function deleteCommunity(id) {
  if (!id) throw new Error("Community id is required");

  try {
    const res = await axiosInstance.delete(`/communities/${id}`);
    return {
      data: res.data?.data || {},
      message: res.data?.message || "Community deleted successfully",
    };
  } catch (err) {
    throwFormattedError(err);
  }
}
