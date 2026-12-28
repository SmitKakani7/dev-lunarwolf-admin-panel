// Rules, texts and conversions for recorded classes. No React and no requests here.

import { textQualityError } from "./utils/textQuality";
export const classesPath = "/recorded-classes";

export const STATUSES = {
  draft: { label: "Draft", tone: "neutral" },
  published: { label: "Published", tone: "success" },
  archived: { label: "Archived", tone: "warning" }
};

export const ACCESS_STATUSES = {
  active: { label: "Active", tone: "success" },
  expired: { label: "Expired", tone: "warning" },
  revoked: { label: "Removed", tone: "danger" }
};

export const ENROLLMENT_TYPES = { free: "Free", paid: "Paid", admin_assigned: "Given by admin" };

export const LEVELS = [
  ["all_levels", "All levels"], ["beginner", "Beginner"], ["intermediate", "Intermediate"], ["advanced", "Advanced"]
];

// The student catalog filters by the same names.
export const LANGUAGES = [
  "English", "Hindi", "Arabic", "Spanish", "Russian", "Chinese",
  "Vietnamese", "Indonesian", "Filipino", "Thai", "Malay", "Khmer"
];

const MB = 1024 * 1024;
const VIDEO_TYPES = ["mp4", "webm", "mov"];

export const FILE_RULES = {
  thumbnail: { extensions: ["jpg", "jpeg", "png", "webp"], maxBytes: 5 * MB },
  "preview-video": { extensions: VIDEO_TYPES, maxBytes: 200 * MB },
  "lesson-video": { extensions: VIDEO_TYPES, maxBytes: 2048 * MB },
  resource: { extensions: ["pdf", "zip", "png", "xlsx"], maxBytes: 50 * MB }
};

export const MAX_TAGS = 10;
export const MAX_RESOURCES = 5;

const text = value => String(value ?? "").trim();

export const getAccept = kind => FILE_RULES[kind].extensions.map(extension => "." + extension).join(",");

export function describeRule(kind) {
  const { extensions, maxBytes } = FILE_RULES[kind];
  const size = maxBytes >= 1024 * MB ? maxBytes / (1024 * MB) + " GB" : maxBytes / MB + " MB";
  return extensions.filter(extension => extension !== "jpeg").join(", ") + ", up to " + size;
}

/** Returns the problem with a file, or an empty text. */
export function checkFile(kind, file) {
  const { extensions, maxBytes } = FILE_RULES[kind];
  const name = String(file?.name || "");
  const extension = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
  if (!extensions.includes(extension)) return "Choose a file of this type: " + describeRule(kind) + ".";
  if (!file.size) return "This file is empty.";
  if (file.size > maxBytes) return "This file is too big. Allowed: " + describeRule(kind) + ".";
  return "";
}

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const formatMoney = value => dollars.format(Number(value) || 0);

export function formatPrice(item) {
  if (item.is_free) return "Free";
  return formatMoney(item.final_price ?? item.discount_price ?? item.price);
}

export const formatPercent = value => Math.round(Math.min(100, Math.max(0, Number(value) || 0))) + "%";

export function formatDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const rest = String(total % 60).padStart(2, "0");
  return hours ? hours + ":" + String(minutes).padStart(2, "0") + ":" + rest : minutes + ":" + rest;
}

/** Reads 90, 1:30 or 1:02:03 as seconds. Returns null for anything else. */
export function parseDuration(value) {
  const parts = text(value).split(":");
  if (parts.length > 3 || !parts.every(part => /^\d{1,6}$/.test(part))) return null;
  if (parts.slice(1).some(part => part.length !== 2 || Number(part) > 59)) return null;
  const seconds = parts.reduce((total, part) => total * 60 + Number(part), 0);
  return seconds > 0 ? seconds : null;
}

const priceError = value => {
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(text(value)) || Number(value) <= 0) {
    return "Enter a price above 0 with up to two decimals.";
  }
  return "";
};

export const parseTags = value => [...new Set(text(value).split(",").map(tag => tag.trim()).filter(Boolean))];

export function toClassForm(item) {
  return {
    title: item?.title ?? "",
    slug: item?.slug ?? "",
    short_description: item?.short_description ?? "",
    description: item?.description ?? "",
    category_id: String(item?.category_id ?? item?.category?.id ?? ""),
    instructor_name: item?.instructor_name ?? "",
    language: item?.language ?? "English",
    level: item?.level ?? "all_levels",
    thumbnail_path: item?.thumbnail_path ?? "",
    preview_video_path: item?.preview_video_path ?? "",
    is_free: Boolean(item?.is_free),
    price: item?.price && !item.is_free ? String(item.price) : "",
    discount_price: item?.discount_price && !item.is_free ? String(item.discount_price) : "",
    access_duration_days: item?.access_duration_days ? String(item.access_duration_days) : "",
    is_featured: Boolean(item?.is_featured),
    tags: (item?.tags || []).join(", ")
  };
}

export function validateClass(form) {
  const errors = {};
  const short = text(form.short_description).length;
  if (!text(form.title)) errors.title = "Enter a title.";
  if (text(form.slug) && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(text(form.slug))) {
    errors.slug = "Use small letters, numbers and single dashes.";
  }
  if (short < 10 || short > 250) errors.short_description = "Write 10 to 250 characters.";
  if (text(form.description).length < 30) errors.description = "Write at least 30 characters.";
  if (!form.category_id) errors.category_id = "Choose a category.";
  if (!text(form.instructor_name)) errors.instructor_name = "Enter the instructor’s name.";
  if (!text(form.language)) errors.language = "Enter the language.";
  for (const field of ["title", "short_description", "instructor_name"]) {
    if (!errors[field] && textQualityError(form[field])) errors[field] = textQualityError(form[field]);
  }
  if (!form.is_free) {
    if (priceError(form.price)) errors.price = priceError(form.price);
    if (text(form.discount_price)) {
      if (priceError(form.discount_price)) errors.discount_price = priceError(form.discount_price);
      else if (!errors.price && Number(form.discount_price) >= Number(form.price)) {
        errors.discount_price = "The discount price must be lower than the price.";
      }
    }
  }
  if (text(form.access_duration_days) && !/^[1-9]\d{0,4}$/.test(text(form.access_duration_days))) {
    errors.access_duration_days = "Enter whole days, or leave empty for lifetime access.";
  }
  if (parseTags(form.tags).length > MAX_TAGS) errors.tags = "Use up to " + MAX_TAGS + " tags.";
  return errors;
}

export function toClassPayload(form) {
  const days = text(form.access_duration_days);
  const discount = text(form.discount_price);
  return {
    title: text(form.title),
    slug: text(form.slug) || null,
    short_description: text(form.short_description),
    description: text(form.description),
    category_id: form.category_id,
    instructor_name: text(form.instructor_name),
    language: text(form.language),
    level: form.level,
    thumbnail_path: form.thumbnail_path || null,
    preview_video_path: form.preview_video_path || null,
    is_free: form.is_free,
    price: form.is_free ? 0 : Number(form.price),
    discount_price: form.is_free || !discount ? null : Number(discount),
    access_duration_days: days ? Number(days) : null,
    is_featured: form.is_featured,
    tags: parseTags(form.tags)
  };
}

/** For a new record: leaves out what was not filled in. */
export const withoutEmpty = payload => Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== null));

/** For an edit: only the fields that are different. */
export function getChanges(before, after) {
  return Object.fromEntries(
    Object.entries(after).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(before[key]))
  );
}

export function toLessonForm(lesson) {
  const usesLink = Boolean(lesson?.video_url && !lesson.video_path);
  return {
    title: lesson?.title ?? "",
    description: lesson?.description ?? "",
    duration: lesson?.duration_seconds ? formatDuration(lesson.duration_seconds) : "",
    source: usesLink ? "link" : "upload",
    video_path: lesson?.video_path ?? "",
    video_url: usesLink ? lesson.video_url : "",
    is_free_preview: Boolean(lesson?.is_free_preview),
    is_active: lesson?.is_active ?? true,
    resources: (lesson?.resources || []).map(({ title, path }) => ({ title: title ?? "", path: path ?? "" }))
  };
}

export function isVideoLink(value) {
  try {
    const url = new URL(text(value));
    return url.protocol === "https:" && /\.(mp4|m3u8)$/i.test(url.pathname);
  } catch {
    return false;
  }
}

export function validateLesson(form) {
  const errors = {};
  if (!text(form.title)) errors.title = "Enter a title.";
  if (form.source === "link") {
    if (!isVideoLink(form.video_url)) errors.video_url = "Enter an https link that ends in .mp4 or .m3u8.";
  } else if (!form.video_path) {
    errors.video_path = "Upload the video.";
  }
  if (parseDuration(form.duration) === null) errors.duration = "Enter the length, such as 12:30.";
  if (form.resources.length > MAX_RESOURCES) errors.resources = "Add up to " + MAX_RESOURCES + " files.";
  form.resources.forEach((resource, index) => {
    if (!text(resource.title)) errors["resource-" + index] = "Enter a name for this file.";
  });
  return errors;
}

export function toLessonPayload(form) {
  const usesLink = form.source === "link";
  return {
    title: text(form.title),
    description: text(form.description) || null,
    duration_seconds: parseDuration(form.duration),
    video_path: usesLink ? null : form.video_path || null,
    video_url: usesLink ? text(form.video_url) : null,
    is_free_preview: form.is_free_preview,
    is_active: form.is_active,
    resources: form.resources.map(({ title, path }) => ({ title: text(title), path }))
  };
}

/** Moves one entry of a list and returns the new list. */
export function moveItem(list, from, to) {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

const toMessage = entry => (typeof entry === "string" ? entry : entry?.message || entry?.msg || "");

/** Server lists such as `details.problems`, as plain texts. */
export const toMessages = list => (Array.isArray(list) ? list.map(toMessage).filter(Boolean) : []);

/** Field errors from our own format (`details.errors`) or FastAPI's (`detail`). */
export function getFieldErrors(body) {
  const errors = {};
  const own = body?.details?.errors;
  if (own && !Array.isArray(own) && typeof own === "object") {
    Object.entries(own).forEach(([field, message]) => {
      errors[field] = toMessage(Array.isArray(message) ? message[0] : message);
    });
  }
  [...(Array.isArray(own) ? own : []), ...(Array.isArray(body?.detail) ? body.detail : [])].forEach(entry => {
    // FastAPI names the place as ["body", "price"].
    const field = entry?.field || (Array.isArray(entry?.loc) ? entry.loc.find((part, index) => index > 0 && typeof part === "string") : "");
    if (field && toMessage(entry)) errors[field] = toMessage(entry);
  });
  return errors;
}

const ERROR_TEXT = {
  CATEGORY_IN_USE: "This category is used by a class. Deactivate it instead.",
  CLASS_HAS_STUDENTS: "Students still have access to this class. Archive it instead.",
  LAST_LESSON: "A published class needs at least one lesson. Archive the class first.",
  DUPLICATE_SLUG: "This address is already used. Enter another one.",
  UPLOAD_URL_FAILED: "The file storage is not answering. Please try again.",
  FILE_UNAVAILABLE: "The file storage is not answering. Please try again.",
  FILE_CHECK_FAILED: "The file storage is not answering. Please try again."
};

/** Turns an axios error into one with a readable message, `status`, `code`, `problems` and `fields`. */
export function toApiError(error) {
  const status = error?.response?.status;
  const body = error?.response?.data;
  const code = body?.error_code;
  const fields = getFieldErrors(body);
  const problems = toMessages(body?.details?.problems);
  let message = ERROR_TEXT[code] || toMessage(body) || (typeof body?.detail === "string" ? body.detail : "");
  if (!message && Object.keys(fields).length) message = "Please check the marked fields.";
  if (!message && status === 403) message = "Your account cannot manage recorded classes.";
  if (!message) {
    message = status ? "Something went wrong. Please try again." : "The server could not be reached. Please try again.";
  }
  return Object.assign(new Error(message), { status, code, fields, problems });
}
