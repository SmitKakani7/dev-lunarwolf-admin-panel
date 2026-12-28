/**
 * Stops admin-entered text that students should never see:
 * form labels or hints typed as values ("Description (optional)") and raw video file names
 * ("7579945-uhd_4096_2160_25fps"). Same rules as the web app's display guard.
 */
const PLACEHOLDER_PATTERNS = [
  /^(short\s+)?(description|title|name|section( title)?|lesson( title)?|instructor( name)?|summary|notes?)\s*\((optional|required)\)\s*$/i,
  /\(\s*\d+\s*(to|-)\s*\d+\s*characters?\s*\)/i,
  /^(your|enter|type|add)\s+(real\s+)?(a\s+|the\s+)?(title|name|description|instructor)/i,
  /^(title|name|description|section|lesson|instructor)(\s+name|\s+title)?\s*$/i,
  /^(lorem ipsum|placeholder|test|untitled)\b/i,
];

const VIDEO_EXTENSION = /\.(mp4|m4v|mov|webm|mkv|avi|m3u8)$/i;
const VIDEO_TOKENS = /(\b\d{3,4}p\b|\d+\s?fps\b|\buhd\b|\b\d{3,4}x\d{3,4}\b)/i;

export function isPlaceholderText(value) {
  const text = String(value || "").trim();
  return Boolean(text) && PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(text));
}

export function isFileLikeName(value) {
  const text = String(value || "").trim();
  if (!text) return false;
  if (VIDEO_EXTENSION.test(text) || VIDEO_TOKENS.test(text)) return true;
  return !/\s/.test(text) && /[_-]/.test(text) && /\d{3,}/.test(text);
}

/** The text when it reads like real content, otherwise an empty string. */
export function cleanText(value) {
  const text = String(value || "").trim();
  return text && !isPlaceholderText(text) && !isFileLikeName(text) ? text : "";
}

/** Validation message for a form hint or file name typed as content. */
export function textQualityError(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (isPlaceholderText(text)) return "This looks like a form hint, not real text. Write what students should see.";
  if (isFileLikeName(text)) return "This looks like a file name. Write a clear title students will understand.";
  return "";
}
