/** Convert between API objects and form state, sending only the fields the API accepts. */

export const EMPTY_CLASS_FORM = {
  title: "",
  slug: "",
  short_description: "",
  description: "",
  category_id: "",
  instructor_name: "",
  language: "",
  level: "",
  thumbnail_path: "",
  preview_video_path: "",
  is_free: false,
  price: "",
  discount_price: "",
  is_lifetime: true,
  access_duration_days: "",
  is_featured: false,
  tags: [],
};

export function toClassForm(cls) {
  const text = (value) => (value === null || value === undefined ? "" : String(value));
  return {
    ...EMPTY_CLASS_FORM,
    title: text(cls.title),
    slug: text(cls.slug),
    short_description: text(cls.short_description),
    description: text(cls.description),
    category_id: text(cls.category_id),
    instructor_name: text(cls.instructor_name),
    language: text(cls.language),
    level: text(cls.level),
    thumbnail_path: text(cls.thumbnail_path),
    preview_video_path: text(cls.preview_video_path),
    is_free: Boolean(cls.is_free),
    price: cls.is_free ? "" : text(cls.price),
    discount_price: text(cls.discount_price),
    is_lifetime: cls.access_duration_days === null || cls.access_duration_days === undefined,
    access_duration_days: text(cls.access_duration_days),
    is_featured: Boolean(cls.is_featured),
    tags: Array.isArray(cls.tags) ? cls.tags : [],
  };
}

function toClassBody(form) {
  return {
    title: form.title.trim(),
    slug: form.slug.trim() || undefined,
    short_description: form.short_description.trim(),
    description: form.description.trim(),
    category_id: form.category_id,
    instructor_name: form.instructor_name.trim(),
    language: form.language.trim().toLowerCase(),
    level: form.level,
    thumbnail_path: form.thumbnail_path || null,
    preview_video_path: form.preview_video_path || null,
    is_free: form.is_free,
    price: form.is_free ? 0 : Number(form.price),
    discount_price:
      form.is_free || String(form.discount_price).trim() === "" ? null : Number(form.discount_price),
    access_duration_days: form.is_lifetime ? null : Number(form.access_duration_days),
    is_featured: form.is_featured,
    tags: form.tags,
  };
}

export function toCreateClassBody(form) {
  const body = { ...toClassBody(form), currency: "USD" };
  if (!body.slug) delete body.slug;
  return body;
}

const PRICING_FIELDS = ["is_free", "price", "discount_price"];

/** Only the changed fields. Pricing fields travel together because they depend on each other. */
export function toClassChanges(form, initialForm) {
  const next = toClassBody(form);
  const before = toClassBody(initialForm);
  const changed = Object.keys(next).filter(
    (key) => next[key] !== undefined && JSON.stringify(next[key]) !== JSON.stringify(before[key]),
  );
  const fields = changed.some((key) => PRICING_FIELDS.includes(key))
    ? [...new Set([...changed, ...PRICING_FIELDS])]
    : changed;
  return Object.fromEntries(fields.map((key) => [key, next[key]]));
}

export function toLessonForm(lesson) {
  return {
    title: lesson?.title || "",
    description: lesson?.description || "",
    video_source: lesson?.video_url && !lesson?.video_path ? "link" : "upload",
    video_path: lesson?.video_path || "",
    video_url: lesson?.video_path ? "" : lesson?.video_url || "",
    duration_seconds: lesson?.duration_seconds ? String(lesson.duration_seconds) : "",
    is_free_preview: Boolean(lesson?.is_free_preview),
    is_active: lesson?.is_active !== false,
    resources: (lesson?.resources || []).map(({ title, path }) => ({ title: title || "", path: path || "" })),
  };
}

function toLessonBody(form) {
  return {
    title: form.title.trim(),
    description: form.description.trim() || null,
    // The API takes exactly one of these two.
    ...(form.video_source === "link"
      ? { video_url: form.video_url.trim() }
      : { video_path: form.video_path }),
    duration_seconds: Number(form.duration_seconds),
    is_free_preview: form.is_free_preview,
    resources: form.resources.map(({ title, path }) => ({ title: title.trim(), path })),
    is_active: form.is_active,
  };
}

export const toCreateLessonBody = toLessonBody;

export function toLessonChanges(form, initialForm) {
  const before = toLessonBody(initialForm);
  return Object.fromEntries(
    Object.entries(toLessonBody(form)).filter(
      ([key, value]) => JSON.stringify(value) !== JSON.stringify(before[key]),
    ),
  );
}
