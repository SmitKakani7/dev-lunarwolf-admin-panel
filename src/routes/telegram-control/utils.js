export const CHANNEL_POST_MAX_LENGTH = 4096;
export const CHANNEL_POST_HISTORY_LIMIT = 25;

export function countCodePoints(text) {
  return Array.from(String(text ?? "")).length;
}

export function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function parseRetryAfterSeconds(error) {
  const rawHeader = error?.retryAfter;
  if (rawHeader !== null && rawHeader !== undefined && String(rawHeader).trim() !== "") {
    const trimmed = String(rawHeader).trim();
    const numeric = Number(trimmed);
    if (Number.isFinite(numeric) && numeric > 0) {
      return Math.ceil(numeric);
    }
    const parsedDate = Date.parse(trimmed);
    if (!Number.isNaN(parsedDate)) {
      const remaining = Math.ceil((parsedDate - Date.now()) / 1000);
      if (remaining > 0) return remaining;
    }
  }

  const details = error?.details ?? error?.data?.details;
  const retryAfter = Number(details?.retry_after);
  if (Number.isFinite(retryAfter) && retryAfter > 0) {
    const completedAtMs = details?.completed_at ? Date.parse(details.completed_at) : NaN;
    if (!Number.isNaN(completedAtMs)) {
      const elapsedSeconds = (Date.now() - completedAtMs) / 1000;
      const remaining = Math.ceil(retryAfter - elapsedSeconds);
      return remaining > 0 ? remaining : 0;
    }
    return Math.ceil(retryAfter);
  }

  return null;
}

export function formatWaitDuration(totalSeconds) {
  const sec = Math.max(0, Math.ceil(Number(totalSeconds) || 0));
  if (sec < 60) return `${sec} second${sec === 1 ? "" : "s"}`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins} minute${mins === 1 ? "" : "s"}`;
}

export function getChannelPostStatusMeta(status) {
  const normalized = String(status || "").toLowerCase().trim();
  switch (normalized) {
    case "sent":
      return { label: "Sent", tone: "success" };
    case "pending":
      return { label: "In progress", tone: "warning" };
    case "unconfirmed":
      return { label: "Unconfirmed", tone: "warning" };
    case "failed":
    case "rejected":
    case "error":
      return { label: "Failed", tone: "danger" };
    default:
      return {
        label: normalized ? normalized.replace(/[_-]+/g, " ") : "Unknown",
        tone: "neutral",
      };
  }
}

export function isChannelConfigError(error) {
  const code = String(error?.code || "").toUpperCase();
  if (
    code.includes("CHANNEL") &&
    (code.includes("UNAVAILABLE") ||
      code.includes("CONFIG") ||
      code.includes("DISABLED") ||
      code.includes("NOT_FOUND") ||
      code.includes("MISSING"))
  ) {
    return true;
  }
  const msg = String(error?.message || "");
  return /channel.*(unavailable|not configured|disabled|changed|configuration|not found)/i.test(
    msg
  );
}

export function stripLeadingAt(value) {
  return String(value || "").trim().replace(/^@+/, "");
}

export function formatSourceType(sourceType) {
  switch (sourceType) {
    case "private_dm":
      return "Private DM";
    case "discussion_group":
      return "Discussion Group";
    case "website_popup":
      return "Website Popup";
    default:
      return sourceType || "Unknown";
  }
}

export function formatPendingType(pendingType) {
  switch (pendingType) {
    case "awaiting_admin_reply":
      return "Awaiting Admin Reply";
    case "pending_start":
      return "Pending Start";
    default:
      return pendingType || "Unknown";
  }
}
