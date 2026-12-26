"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { createLesson, updateLesson } from "@/api/recordedClasses";
import { readVideoDuration } from "@/services/recordedClassUpload";
import { ConfirmDialog, Field, Filters } from "@/routes/lunar-arena/components";
import { Checkbox, FileField } from "./ui";
import {
  MAX_RESOURCES, formatDuration, getChanges, toLessonForm, toLessonPayload, validateLesson, withoutEmpty
} from "./model";
import arena from "@/routes/lunar-arena/arena.module.scss";
import styles from "./recordedClasses.module.scss";

const SOURCES = [{ value: "upload", label: "Upload a video" }, { value: "link", label: "Use a link" }];

export default function LessonDialog({ classId, section, lesson, onClose, onSaved }) {
  const [form, setForm] = useState(() => toLessonForm(lesson));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState(0);

  function change(name, value) {
    setForm(current => ({ ...current, [name]: value }));
    setErrors(current => ({ ...current, [name]: undefined }));
  }

  const trackUpload = busy => setUploads(count => count + (busy ? 1 : -1));

  async function fillDuration(file) {
    const seconds = await readVideoDuration(file);
    if (seconds) change("duration", formatDuration(seconds));
  }

  const changeResource = (index, title) => {
    setForm(current => ({ ...current, resources: current.resources.map((entry, position) => (position === index ? { ...entry, title } : entry)) }));
    setErrors(current => ({ ...current, ["resource-" + index]: undefined }));
  };

  function removeResource(index) {
    setForm(current => ({ ...current, resources: current.resources.filter((_, position) => position !== index) }));
    // The remaining files get new positions, so their messages would be on the wrong row.
    setErrors(current => Object.fromEntries(Object.entries(current).filter(([key]) => !key.startsWith("resource"))));
  }

  async function save() {
    if (saving || uploads) return;
    const invalid = validateLesson(form);
    setErrors(invalid);
    setMessage("");
    if (Object.keys(invalid).length) return;
    const payload = toLessonPayload(form);
    const changes = lesson ? getChanges(toLessonPayload(toLessonForm(lesson)), payload) : withoutEmpty(payload);
    if (lesson && !Object.keys(changes).length) {
      onClose();
      return;
    }
    setSaving(true);
    try {
      if (lesson) await updateLesson(classId, section.id, lesson.id, changes);
      else await createLesson(classId, section.id, changes);
      toast.success(lesson ? "Lesson saved" : "Lesson added");
      await onSaved();
    } catch (failure) {
      const { duration_seconds: duration, ...fields } = failure.fields;
      setErrors(duration ? { ...fields, duration } : fields);
      setMessage([failure.message, ...failure.problems].join(" "));
      setSaving(false);
    }
  }

  return (
    <ConfirmDialog title={lesson ? "Edit lesson" : "Add lesson"} description={"In " + section.title} onClose={onClose} onConfirm={save}
      confirmLabel={uploads ? "Waiting for upload…" : saving ? "Saving…" : "Save lesson"} disabled={saving || uploads > 0}>
      <Field name="lesson-title" label="Title" error={errors.title}>
        <input id="lesson-title" value={form.title} aria-invalid={errors.title ? true : undefined} onChange={event => change("title", event.target.value)} />
      </Field>
      <Field name="lesson-description" label="Description (optional)" error={errors.description}>
        <textarea id="lesson-description" rows={3} value={form.description} onChange={event => change("description", event.target.value)} />
      </Field>
      {!uploads && <Filters label="Video source" items={SOURCES} value={form.source} onChange={value => change("source", value)} />}
      {form.source === "upload" ? (
        <FileField name="lesson-video" label="Video" kind="lesson-video" value={form.video_path} error={errors.video_path}
          onChange={path => change("video_path", path)} onBusy={trackUpload} onFile={fillDuration} />
      ) : (
        <Field name="lesson-link" label="Video link" help="An https link that ends in .mp4 or .m3u8" error={errors.video_url}>
          <input id="lesson-link" type="url" value={form.video_url} aria-invalid={errors.video_url ? true : undefined} onChange={event => change("video_url", event.target.value)} />
        </Field>
      )}
      <Field name="lesson-duration" label="Length" help="Minutes and seconds, such as 12:30" error={errors.duration}>
        <input id="lesson-duration" value={form.duration} aria-invalid={errors.duration ? true : undefined} onChange={event => change("duration", event.target.value)} />
      </Field>
      {form.resources.map((resource, index) => (
        <div key={resource.path + index} className={styles.row}>
          <Field name={"lesson-resource-" + index} label={"File name " + (index + 1)} error={errors["resource-" + index]}>
            <input id={"lesson-resource-" + index} value={resource.title} onChange={event => changeResource(index, event.target.value)} />
          </Field>
          <button type="button" className={arena.iconButton} aria-label={"Remove file " + (index + 1)} onClick={() => removeResource(index)}><X size={16} aria-hidden="true" /></button>
        </div>
      ))}
      {form.resources.length < MAX_RESOURCES && (
        <FileField name="lesson-resource" label="Add a file for students" kind="resource" value="" error={errors.resources} onBusy={trackUpload}
          onChange={(path, file) => setForm(current => ({
            ...current, resources: [...current.resources, { title: file.name.replace(/\.[^.]+$/, ""), path }]
          }))} />
      )}
      <Checkbox name="lesson-preview" label="Free preview" help="Anyone can watch it without buying" checked={form.is_free_preview} onChange={value => change("is_free_preview", value)} />
      <Checkbox name="lesson-active" label="Show to students" checked={form.is_active} onChange={value => change("is_active", value)} />
      {message && <p className={arena.error} role="alert">{message}</p>}
    </ConfirmDialog>
  );
}
