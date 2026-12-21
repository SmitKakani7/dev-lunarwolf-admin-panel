const whole = (value) => Math.max(0, Math.round(Number(value) || 0));

/** 754 → "12m 34s" */
export function formatDuration(seconds) {
  const total = whole(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = total % 60;
  return [hours && `${hours}h`, minutes && `${minutes}m`, (rest || !total) && `${rest}s`]
    .filter(Boolean)
    .join(" ");
}

export function formatPrice(amount) {
  const value = Number(amount) || 0;
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getFinalPrice(cls) {
  return cls.final_price ?? cls.discount_price ?? cls.price;
}

export function formatLevel(level) {
  const labels = {
    beginner: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
    all_levels: "All levels",
  };
  return labels[level] || level || "";
}

export function formatStatus(status) {
  const labels = {
    draft: "Draft",
    published: "Published",
    archived: "Archived",
    active: "Active",
    expired: "Expired",
    revoked: "Revoked",
  };
  return labels[status] || status || "";
}

export function formatSort(sort) {
  return {
    newest: "Newest",
    most_enrolled: "Most enrolled",
    price_low: "Price: low to high",
    price_high: "Price: high to low",
  }[sort];
}

/** "18 Dec 2027" */
export function formatDate(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatPercent(value) {
  return `${Math.round(Number(value) || 0)}%`;
}

export function formatFileSize(bytes) {
  const value = Number(bytes);
  if (!value) return "";
  if (value < 1024 * 1024) return `${Math.max(1, Math.round(value / 1024))} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatLessonCount(count) {
  return Number(count) === 1 ? "1 lesson" : `${count || 0} lessons`;
}
