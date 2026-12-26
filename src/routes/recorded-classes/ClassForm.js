"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Video } from "lucide-react";
import { toast } from "sonner";
import { createClass, getCategories, updateClass } from "@/api/recordedClasses";
import { useLoad } from "@/hooks/useLoad";
import { BackLink, Field, PageHeading } from "@/routes/lunar-arena/components";
import { Checkbox, FileField } from "./ui";
import {
  LANGUAGES, LEVELS, classesPath, getChanges, toClassForm, toClassPayload, validateClass, withoutEmpty
} from "./model";
import arena from "@/routes/lunar-arena/arena.module.scss";

/** Create and edit form. An edit sends only the changed fields. */
export function ClassForm({ item, onSaved }) {
  const router = useRouter();
  const [form, setForm] = useState(() => toClassForm(item));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState(0);
  const { data: categories, error: categoryError } = useLoad("categories", getCategories);

  function change(name, value) {
    setForm(current => ({ ...current, [name]: value }));
    setErrors(current => ({ ...current, [name]: undefined }));
  }

  const trackUpload = busy => setUploads(count => count + (busy ? 1 : -1));

  function showErrors(next) {
    setErrors(next);
    requestAnimationFrame(() => document.querySelector('#class-form [aria-invalid="true"]')?.focus());
  }

  async function save(event) {
    event.preventDefault();
    if (saving || uploads) return;
    const invalid = validateClass(form);
    if (Object.keys(invalid).length) {
      showErrors(invalid);
      return;
    }
    const payload = toClassPayload(form);
    const changes = item ? getChanges(toClassPayload(toClassForm(item)), payload) : withoutEmpty(payload);
    // An empty address on an edit means "keep the current one".
    if (item && changes.slug === null) delete changes.slug;
    if (item && !Object.keys(changes).length) {
      toast.info("Nothing has changed.");
      return;
    }
    setSaving(true);
    try {
      const saved = item ? await updateClass(item.id, changes) : await createClass(changes);
      toast.success(item ? "Class saved" : "Draft created");
      if (item) await onSaved();
      else router.push(classesPath + "/" + saved.id + "?tab=curriculum");
    } catch (failure) {
      showErrors(failure.code === "DUPLICATE_SLUG" ? { slug: failure.message } : failure.fields);
      toast.error([failure.message, ...failure.problems].join(" "));
    }
    setSaving(false);
  }

  const shared = name => ({
    id: name,
    value: form[name],
    "aria-invalid": errors[name] ? true : undefined,
    onChange: event => change(name, event.target.value)
  });

  const input = (name, label, { type = "text", help, wide, ...rest } = {}) => (
    <Field name={name} label={label} help={help} error={errors[name]} wide={wide}>
      {type === "textarea" ? <textarea {...shared(name)} {...rest} /> : <input type={type} {...shared(name)} {...rest} />}
    </Field>
  );

  // A class can sit in a category that has been deactivated since.
  const options = (categories || []).filter(category => category.is_active !== false || String(category.id) === form.category_id);

  return (
    <form id="class-form" className={arena.form} noValidate onSubmit={save}>
      <section className={arena.formSection}>
        <div className={arena.sectionTitle}><h2>Basics</h2></div>
        <div className={arena.formGrid}>
          {input("title", "Title", { wide: true })}
          {input("short_description", "Short description", { type: "textarea", rows: 2, wide: true, help: form.short_description.trim().length + " of 250 characters" })}
          {input("description", "Description", { type: "textarea", rows: 6, wide: true })}
          <Field name="category_id" label="Category" error={errors.category_id || categoryError?.message}>
            <select {...shared("category_id")}>
              <option value="">Choose a category</option>
              {options.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </Field>
          {input("instructor_name", "Instructor")}
          {input("language", "Language", { list: "class-languages" })}
          <datalist id="class-languages">{LANGUAGES.map(language => <option key={language} value={language} />)}</datalist>
          <Field name="level" label="Level" error={errors.level}>
            <select {...shared("level")}>{LEVELS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          </Field>
          {input("tags", "Tags", { help: "Up to 10, separated by commas" })}
          {input("slug", "Page address", { help: "Leave empty to make it from the title" })}
        </div>
      </section>
      <section className={arena.formSection}>
        <div className={arena.sectionTitle}><h2>Images and preview</h2></div>
        <div className={arena.formGrid}>
          <FileField name="thumbnail_path" label="Thumbnail" kind="thumbnail" value={form.thumbnail_path} error={errors.thumbnail_path}
            onChange={path => change("thumbnail_path", path)} onBusy={trackUpload} />
          <FileField name="preview_video_path" label="Preview video" kind="preview-video" value={form.preview_video_path} error={errors.preview_video_path}
            onChange={path => change("preview_video_path", path)} onBusy={trackUpload} />
        </div>
      </section>
      <section className={arena.formSection}>
        <div className={arena.sectionTitle}><h2>Price and access</h2></div>
        <Checkbox name="is_free" label="This class is free" checked={form.is_free} onChange={value => change("is_free", value)} />
        <div className={arena.formGrid}>
          {!form.is_free && input("price", "Price (USD)", { inputMode: "decimal" })}
          {!form.is_free && input("discount_price", "Discount price (USD)", { inputMode: "decimal", help: "Optional. Must be lower than the price" })}
          {input("access_duration_days", "Access in days", { inputMode: "numeric", help: "Leave empty for lifetime access" })}
        </div>
        <Checkbox name="is_featured" label="Show as featured" checked={form.is_featured} onChange={value => change("is_featured", value)} />
      </section>
      <div className={arena.formActions}>
        <button type="submit" className={arena.primary} disabled={saving || uploads > 0}>
          {uploads > 0 ? "Waiting for upload…" : saving ? "Saving…" : item ? "Save changes" : "Create draft"}
        </button>
      </div>
    </form>
  );
}

export default function NewClass() {
  return (
    <>
      <BackLink href={classesPath}>All classes</BackLink>
      <PageHeading icon={Video} title="Create class" subtitle="It starts as a draft. Students see it after you publish it." />
      <ClassForm />
    </>
  );
}
