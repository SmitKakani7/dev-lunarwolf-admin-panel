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
