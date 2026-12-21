/** Client-side copies of the backend field rules. Each validator returns { field: message }. */
import { LEVELS, MAX_ACCESS_DAYS, MAX_RESOURCES, MAX_TAGS, RESERVED_SLUGS } from "../constants";

const between = (value, min, max) => {
  const length = String(value || "").trim().length;
  if (length >= min && length <= max) return "";
  return `Use ${min} to ${max.toLocaleString("en-US")} characters.`;
};
const atMost = (value, max) =>
  String(value || "").trim().length <= max ? "" : `Use ${max.toLocaleString("en-US")} characters or fewer.`;

const compact = (errors) => Object.fromEntries(Object.entries(errors).filter(([, message]) => message));

const isWholeBetween = (value, min, max) =>
  /^\d+$/.test(String(value).trim()) && Number(value) >= min && Number(value) <= max;
const isMoney = (value) => /^\d+(\.\d{1,2})?$/.test(String(value).trim()) && Number(value) <= 1000000;

export const validateCategoryName = (name) => between(name, 2, 60);

export function validateAccessDays(days) {
  return isWholeBetween(days, 1, MAX_ACCESS_DAYS) ? "" : "Enter a whole number of days from 1 to 36,500.";
}

function validateSlug(slug) {
  const value = String(slug || "").trim();
  if (!value) return "";
  if (value.length > 140) return atMost(value, 140);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)) {
    return "Use lowercase letters, digits and single dashes.";
  }
  return RESERVED_SLUGS.includes(value) ? "This link name is reserved." : "";
}

function validateTags(tags) {
  if (tags.length > MAX_TAGS) return "Use 10 tags or fewer.";
  return tags.some((tag) => tag.length < 2 || tag.length > 30) ? "Each tag needs 2 to 30 characters." : "";
}

function validatePricing(form) {
  if (form.is_free) return {};
  const price =
    isMoney(form.price) && Number(form.price) > 0 ? "" : "Enter a price above 0, with 2 decimals at most.";
  let discount = "";
  if (String(form.discount_price).trim() !== "") {
    if (!isMoney(form.discount_price)) discount = "Enter an amount with 2 decimals at most.";
    else if (Number(form.discount_price) >= Number(form.price)) {
      discount = "The discount price must be lower than the price.";
    }
  }
  return { price, discount_price: discount };
}

export function validateClass(form) {
  return compact({
    title: between(form.title, 3, 120),
    slug: validateSlug(form.slug),
    short_description: between(form.short_description, 10, 250),
    description: between(form.description, 30, 10000),
    category_id: form.category_id ? "" : "Choose a category.",
    instructor_name: between(form.instructor_name, 2, 80),
    language: between(form.language, 2, 40),
    level: LEVELS.includes(form.level) ? "" : "Choose a level.",
    access_duration_days: form.is_lifetime ? "" : validateAccessDays(form.access_duration_days),
    tags: validateTags(form.tags),
    ...validatePricing(form),
  });
}

export function validateSection(form) {
  return compact({ title: between(form.title, 2, 100), description: atMost(form.description, 500) });
}

function isVideoLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && /\.(mp4|m3u8)$/i.test(url.href);
  } catch {
    return false;
  }
}

export function validateLesson(form) {
  const errors = {
    title: between(form.title, 2, 120),
    description: atMost(form.description, 2000),
    duration_seconds: isWholeBetween(form.duration_seconds, 1, 86400)
      ? ""
      : "Enter the length in whole seconds, from 1 to 86,400.",
  };
  if (form.video_source === "link") {
    errors.video_url = isVideoLink(form.video_url) ? "" : "Enter an https link that ends in .mp4 or .m3u8.";
  } else {
    errors.video_path = form.video_path ? "" : "Upload the lesson video.";
  }
  form.resources.slice(0, MAX_RESOURCES).forEach((resource, index) => {
    errors[`resources.${index}.title`] = between(resource.title, 2, 80);
    errors[`resources.${index}.path`] = resource.path ? "" : "Upload the file.";
  });
  return compact(errors);
}
