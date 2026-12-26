"use client";

import { useState } from "react";
import { toast } from "sonner";
import { createSection, updateSection } from "@/api/recordedClasses";
import { ConfirmDialog, Field } from "@/routes/lunar-arena/components";
import { Checkbox } from "./ui";
import arena from "@/routes/lunar-arena/arena.module.scss";

export default function SectionDialog({ classId, section, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: section?.title || "", description: section?.description || "", is_active: section?.is_active ?? true
  });
  const [failure, setFailure] = useState(null);
  const [saving, setSaving] = useState(false);
  const change = (name, value) => setForm(current => ({ ...current, [name]: value }));

  async function save() {
    if (saving) return;
    setSaving(true);
    setFailure(null);
    const data = { title: form.title.trim(), description: form.description.trim() || null, is_active: form.is_active };
    try {
      if (section) await updateSection(classId, section.id, data);
      else await createSection(classId, data);
      toast.success(section ? "Section saved" : "Section added");
      await onSaved();
    } catch (error) {
      setFailure(error);
      setSaving(false);
    }
  }

  return (
    <ConfirmDialog title={section ? "Edit section" : "Add section"} description="Sections group the lessons of a class."
      onClose={onClose} onConfirm={save} confirmLabel={saving ? "Saving…" : "Save"} disabled={saving || !form.title.trim()}>
      <Field name="section-title" label="Title" error={failure?.fields.title}>
        <input id="section-title" value={form.title} onChange={event => change("title", event.target.value)} />
      </Field>
      <Field name="section-description" label="Description (optional)" error={failure?.fields.description}>
        <textarea id="section-description" rows={3} value={form.description} onChange={event => change("description", event.target.value)} />
      </Field>
      <Checkbox name="section-active" label="Show to students" checked={form.is_active} onChange={value => change("is_active", value)} />
      {failure && <p className={arena.error} role="alert">{failure.message}</p>}
    </ConfirmDialog>
  );
}
