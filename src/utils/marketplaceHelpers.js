/**
 * Marketplace Helpers & Constants
 * Aligned with marketplace_fe_implementation_plan.md
 */

export const PLAN_OPTIONS = [
  { label: "1 Month", duration_days: 30 },
  { label: "3 Months", duration_days: 90 },
  { label: "6 Months", duration_days: 180 },
  { label: "1 Year", duration_days: 365 },
  { label: "Life Time", duration_days: null },
];

export const EXECUTION_TYPES = [
  "Automated",
  "Semi Auto",
  "Manual",
];

export const VIDEO_LANGUAGES = [
  "English",
  "Spanish",
  "Chinese",
  "Indonesian",
  "Hindi",
  "Arabic",
  "Filipino",
];

export const REQUEST_STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "in_review", label: "In review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

export function getRequestStatusLabel(status) {
  const normalized = String(status || "pending").toLowerCase().trim();
  const match = REQUEST_STATUS_OPTIONS.find((opt) => opt.value === normalized);
  return match ? match.label : "Pending";
}

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/webp",
];

export const ALLOWED_IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".jpe", ".jfif", ".webp"];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Look up default duration_days for a plan name.
 * @param {string} planName
 * @returns {number|null}
 */
export function getDurationDaysForPlan(planName) {
  const match = PLAN_OPTIONS.find(
    (opt) => opt.label.toLowerCase() === String(planName || "").trim().toLowerCase()
  );
  return match ? match.duration_days : null;
}

/**
 * Compute final discounted price from M.R.P. and discount percent.
 * @param {number|string} price
 * @param {number|string} discountPercent
 * @returns {number}
 */
export function computeFinalPrice(price, discountPercent = 0) {
  const p = Number(price);
  const d = Number(discountPercent);
  if (!Number.isFinite(p) || p < 0) return 0;
  const clampedDiscount = Number.isFinite(d) ? Math.min(100, Math.max(0, d)) : 0;
  return Number((p * (1 - clampedDiscount / 100)).toFixed(2));
}

/**
 * Format currency value cleanly (e.g. $200 or $199.50).
 * @param {number|string} value
 * @returns {string}
 */
export function formatPrice(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "$0";
  if (Number.isInteger(num)) return `$${num.toLocaleString("en-US")}`;
  return `$${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Validate strategy image file against plan rules:
 * .png, .jpg, .jpeg, .webp only; max 5 MB.
 * @param {File} file
 * @returns {string|null} error message or null if valid
 */
export function validateStrategyImage(file) {
  if (!file) return "No file selected.";
  const ext = file.name ? file.name.slice(file.name.lastIndexOf(".")).toLowerCase() : "";
  const isMimeValid = ALLOWED_IMAGE_MIME_TYPES.includes(file.type);
  const isExtValid = ALLOWED_IMAGE_EXTENSIONS.includes(ext);

  if (!isMimeValid && !isExtValid) {
    return "Only PNG, JPEG (JPG, JPE, JFIF), and WEBP images are allowed.";
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return "Image file size must be 5 MB or less.";
  }
  return null;
}

/**
 * Validate an http/https URL string.
 * @param {string} url
 * @returns {boolean}
 */
export function isValidHttpUrl(url) {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Format ISO date string into readable date/time.
 * @param {string} value
 * @returns {string}
 */
export function formatMarketplaceDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Clean lightweight HTML sanitizer for rich-text descriptions (client-side preview).
 * Strips script/style/iframe/object tags, inline event handlers, and javascript:/data: URLs.
 * Note: Backend also sanitizes on save.
 * @param {string} html
 * @returns {string}
 */
export function sanitizeDescriptionHtml(html) {
  if (!html || typeof html !== "string") return "";
  if (typeof window === "undefined" || typeof DOMParser === "undefined") {
    return html
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
      .replace(/\son\w+="[^"]*"/gi, "")
      .replace(/\son\w+='[^']*'/gi, "");
  }

  const ALLOWED_TAGS = new Set([
    "P", "BR", "B", "STRONG", "I", "EM", "U", "S", "STRIKE", "DEL",
    "H1", "H2", "H3", "H4", "UL", "OL", "LI", "BLOCKQUOTE", "CODE", "PRE", "A", "DIV", "SPAN",
  ]);

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");

  const walk = (node) => {
    const children = Array.from(node.childNodes);
    children.forEach((child) => {
      if (child.nodeType === 1) {
        const tag = child.tagName.toUpperCase();
        if (!ALLOWED_TAGS.has(tag)) {
          // Remove dangerous containers entirely; unwrap harmless formatting wrappers
          if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "SVG", "MATH", "FORM"].includes(tag)) {
            child.remove();
            return;
          }
          walk(child);
          const parent = child.parentNode;
          if (parent) {
            while (child.firstChild) parent.insertBefore(child.firstChild, child);
            parent.removeChild(child);
          }
          return;
        }

        // Strip unsafe attributes
        Array.from(child.attributes).forEach((attr) => {
          const name = attr.name.toLowerCase();
          if (tag === "A" && name === "href") {
            if (!isValidHttpUrl(attr.value)) {
              child.removeAttribute(attr.name);
            } else {
              child.setAttribute("rel", "noopener noreferrer");
              child.setAttribute("target", "_blank");
            }
          } else {
            child.removeAttribute(attr.name);
          }
        });

        walk(child);
      }
    });
  };

  walk(doc.body);
  return doc.body.innerHTML;
}

/**
 * Extract pagination payload safely regardless of response wrapping.
 * @param {any} raw
 * @returns {{ items: any[], total: number, page: number, limit: number }}
 */
export function extractPaginatedData(raw) {
  const payload = raw?.data !== undefined && !Array.isArray(raw) ? raw.data : raw;

  if (Array.isArray(payload)) {
    return { items: payload, total: payload.length, page: 1, limit: payload.length || 20 };
  }

  const items = Array.isArray(payload?.items)
    ? payload.items
    : Array.isArray(payload?.data)
      ? payload.data
      : [];

  return {
    items,
    total: Number(payload?.total ?? items.length) || 0,
    page: Number(payload?.page ?? 1) || 1,
    limit: Number(payload?.limit ?? 20) || 20,
  };
}
