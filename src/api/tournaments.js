import axiosInstance from "@/lib/axiosInstance";

/**
 * Custom error thrown by tournament API calls, preserving backend `error_code`,
 * `message`, `details`, and `fieldErrors` for UI logic and display.
 */
export class TournamentApiError extends Error {
  constructor({
    message,
    error_code = null,
    status = null,
    details = null,
    fieldErrors = null,
    raw = null,
  }) {
    super(message || "Something went wrong. Please try again.");
    this.name = "TournamentApiError";
    this.error_code = error_code;
    this.status = status;
    this.details = details;
    this.fieldErrors = fieldErrors;
    this.raw = raw;
  }
}

function apiPath(path) {
  const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "").replace(/\/+$/, "");
  if (!base || base.endsWith("/api/v1")) {
    return path;
  }
  return `/api/v1${path}`;
}

function extractFieldErrors(data) {
  if (!data) return null;
  if (data.details?.field && data.message) {
    return { [String(data.details.field)]: String(data.message) };
  }
  if (data.errors && typeof data.errors === "object" && !Array.isArray(data.errors)) {
    return data.errors;
  }
  if (Array.isArray(data.detail)) {
    const mapped = {};
    for (const item of data.detail) {
      const loc = Array.isArray(item?.loc) ? item.loc[item.loc.length - 1] : null;
      if (loc && item?.msg) {
        mapped[String(loc)] = String(item.msg);
      }
    }
    return Object.keys(mapped).length ? mapped : null;
  }
  return null;
}

function unwrap(response) {
  const body = response?.data;
  if (body && typeof body === "object" && "success" in body) {
    if (body.success === false) {
      throw new TournamentApiError({
        message: body.message || "Request failed.",
        error_code: body.error_code || null,
        status: response?.status ?? null,
        details: body.details || null,
        fieldErrors: extractFieldErrors(body),
        raw: body,
      });
    }
    return body.data !== undefined ? body.data : body;
  }
  return body;
}

function normalizeError(error) {
  if (error instanceof TournamentApiError) return error;
  const data = error?.response?.data;
  const message =
    data?.message ||
    (typeof data?.detail === "string" ? data.detail : null) ||
    (Array.isArray(data?.detail) && data.detail[0]?.msg ? String(data.detail[0].msg) : null) ||
    data?.error ||
    error?.message ||
    "Unable to reach the server. Please try again.";
  return new TournamentApiError({
    message,
    error_code: data?.error_code || null,
    status: error?.response?.status ?? null,
    details: data?.details || null,
    fieldErrors: extractFieldErrors(data),
    raw: data ?? null,
  });
}

async function request(promise) {
  try {
    const res = await promise;
    return unwrap(res);
  } catch (err) {
    throw normalizeError(err);
  }
}

function cleanParams(params = {}) {
  const cleaned = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "" || value === "ALL") continue;
    cleaned[key] = value;
  }
  return cleaned;
}

// ─── 6. Admin: Create & Manage Tournaments ───────────────────────────────────

export function getTournaments(params = {}) {
  return request(
    axiosInstance.get(apiPath("/admin/tournament"), { params: cleanParams(params) })
  );
}

export function previewTournamentSchedule(payload) {
  return request(axiosInstance.post(apiPath("/admin/tournament/preview-schedule"), payload));
}

export function createTournament(payload) {
  return request(axiosInstance.post(apiPath("/admin/tournament"), payload));
}

export function getTournamentById(id) {
  return request(axiosInstance.get(apiPath(`/admin/tournament/${encodeURIComponent(id)}`)));
}

export function updateTournament(id, payload) {
  return request(
    axiosInstance.put(apiPath(`/admin/tournament/${encodeURIComponent(id)}`), payload)
  );
}

export function publishTournament(id) {
  return request(
    axiosInstance.post(apiPath(`/admin/tournament/${encodeURIComponent(id)}/publish`))
  );
}

export function cancelTournament(id, reason) {
  return request(
    axiosInstance.post(apiPath(`/admin/tournament/${encodeURIComponent(id)}/cancel`), { reason })
  );
}

export function getTournamentSummary(id) {
  return request(
    axiosInstance.get(apiPath(`/admin/tournament/${encodeURIComponent(id)}/summary`))
  );
}

export function getTournamentAuditLog(id, params = {}) {
  return request(
    axiosInstance.get(apiPath(`/admin/tournament/${encodeURIComponent(id)}/audit-log`), {
      params: cleanParams(params),
    })
  );
}

// ─── 7. Admin: Schedule & Manual Controls ────────────────────────────────────

export function pauseRegistration(id) {
  return request(
    axiosInstance.post(apiPath(`/admin/tournament/${encodeURIComponent(id)}/registration/pause`))
  );
}

export function resumeRegistration(id) {
  return request(
    axiosInstance.post(apiPath(`/admin/tournament/${encodeURIComponent(id)}/registration/resume`))
  );
}

export function setAutoSchedule(id, enabled) {
  return request(
    axiosInstance.post(apiPath(`/admin/tournament/${encodeURIComponent(id)}/auto-schedule`), {
      enabled: Boolean(enabled),
    })
  );
}

export function startTournamentNow(id, reason) {
  return request(
    axiosInstance.post(apiPath(`/admin/tournament/${encodeURIComponent(id)}/start-now`), {
      reason,
    })
  );
}

export function endAndSettleNow(id, reason, settleNow = false) {
  return request(
    axiosInstance.post(apiPath(`/admin/tournament/${encodeURIComponent(id)}/end-and-settle-now`), {
      reason,
      settle_now: Boolean(settleNow),
    })
  );
}

export function setAutoDistribute(id, enabled) {
  return request(
    axiosInstance.post(apiPath(`/admin/tournament/${encodeURIComponent(id)}/auto-distribute`), {
      enabled: Boolean(enabled),
    })
  );
}

export function distributePrizes(id, reason) {
  const payload = reason && String(reason).trim() ? { reason: String(reason).trim() } : {};
  return request(
    axiosInstance.post(apiPath(`/admin/tournament/${encodeURIComponent(id)}/distribute-prizes`), payload)
  );
}

// ─── 8. Admin: Accounts, CSV Export, Trades, Lock & Disqualify ───────────────

export function getTournamentEntries(id, params = {}) {
  return request(
    axiosInstance.get(apiPath(`/admin/tournament/${encodeURIComponent(id)}/entries`), {
      params: cleanParams(params),
    })
  );
}

export async function exportTournamentEntriesCsv(id) {
  try {
    const response = await axiosInstance.get(
      apiPath(`/admin/tournament/${encodeURIComponent(id)}/entries/export`),
      { responseType: "blob" }
    );
    const contentDisposition = response?.headers?.["content-disposition"] || "";
    const match = /filename="?([^";]+)"?/i.exec(contentDisposition);
    const filename = match?.[1] || `tournament-${id}-entries.csv`;
    const blob = new Blob([response.data], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.URL.revokeObjectURL(url);
    return filename;
  } catch (err) {
    throw normalizeError(err);
  }
}

export function getEntryTrades(id, entryId, params = {}) {
  return request(
    axiosInstance.get(
      apiPath(`/admin/tournament/${encodeURIComponent(id)}/entries/${encodeURIComponent(entryId)}/trades`),
      { params: cleanParams(params) }
    )
  );
}

export function setEntryTradingLock(id, entryId, locked, reason) {
  return request(
    axiosInstance.post(
      apiPath(`/admin/tournament/${encodeURIComponent(id)}/entries/${encodeURIComponent(entryId)}/trading-lock`),
      { locked: Boolean(locked), reason }
    )
  );
}

export function disqualifyEntry(id, entryId, reason) {
  return request(
    axiosInstance.post(
      apiPath(`/admin/tournament/${encodeURIComponent(id)}/entries/${encodeURIComponent(entryId)}/disqualify`),
      { reason }
    )
  );
}

// ─── Score Bonus & Pinned Users ───────────────────────────────────────────────

export function getPinnedUsers(id) {
  return request(
    axiosInstance.get(apiPath(`/admin/tournament/${encodeURIComponent(id)}/pinned-users`))
  );
}

export function updatePinnedUsers(id, emails) {
  return request(
    axiosInstance.put(apiPath(`/admin/tournament/${encodeURIComponent(id)}/pinned-users`), {
      emails: Array.isArray(emails) ? emails : [],
    })
  );
}

export function addScoreBonus(id, entryId, idempotencyKey, amount) {
  const hasAmount = amount !== undefined && amount !== null;
  return request(
    axiosInstance.post(
      apiPath(`/admin/tournament/${encodeURIComponent(id)}/entries/${encodeURIComponent(entryId)}/score-adjustments`),
      hasAmount ? { amount: Number(amount) } : undefined,
      {
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      }
    )
  );
}

// ─── 9. Admin: Withdrawals (SETTINGS permission) ─────────────────────────────

export function getWithdrawals({ status, status_filter, page = 1, limit = 20 } = {}) {
  const filter = status_filter || status;
  return request(
    axiosInstance.get(apiPath("/admin/affiliate/withdrawals"), {
      params: cleanParams({
        status_filter: filter,
        page,
        limit,
      }),
    })
  );
}

export function approveWithdrawal(id, txHash) {
  return request(
    axiosInstance.post(apiPath(`/admin/affiliate/withdrawals/${encodeURIComponent(id)}/approve`), {
      tx_hash: txHash,
    })
  );
}

export function rejectWithdrawal(id, reason) {
  return request(
    axiosInstance.post(apiPath(`/admin/affiliate/withdrawals/${encodeURIComponent(id)}/reject`), {
      reason,
    })
  );
}
