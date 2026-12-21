"use client";
import React, { useState } from "react";
import { toast } from "sonner";
import { adminClassesApi } from "@/services/recordedClasses/adminApi";
import { Field, TextArea, TextInput, Toggle } from "../shared/fields";
import Modal from "../shared/Modal";
import { ActionButton } from "../shared/ui";
import { validateSection } from "../utils/validation";
import styles from "../styles/admin.module.scss";

export default function SectionModal({ classId, section, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: section?.title || "",
    description: section?.description || "",
    is_active: section?.is_active !== false,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const set = (field) => (value) => setForm((prev) => ({ ...prev, [field]: value }));

  const save = async (event) => {
    event.preventDefault();
    const problems = validateSection(form);
    setErrors(problems);
    setFormError("");
    if (Object.keys(problems).length) return;

    const body = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      is_active: form.is_active,
    };
    setIsSaving(true);
    try {
      if (section) await adminClassesApi.updateSection(classId, section.id, body);
      else await adminClassesApi.createSection(classId, body);
      toast.success("Section saved");
      onSaved();
    } catch (failure) {
      setErrors(failure.fieldErrors || {});
      setFormError(failure.message);
      setIsSaving(false);
    }
  };

  return (
    <Modal
      title={section ? "Edit section" : "Add section"}
      onClose={onClose}
      isLocked={isSaving}
      footer={
        <>
          <ActionButton variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </ActionButton>
          <ActionButton type="submit" form="section-form" isLoading={isSaving}>
            Save
          </ActionButton>
        </>
      }
    >
      <form id="section-form" className={styles.modalForm} onSubmit={save} noValidate>
        <Field label="Title" error={errors.title} isRequired>
          <TextInput value={form.title} onChange={set("title")} maxLength={100} autoFocus />
        </Field>
        <Field label="Description (optional)" error={errors.description}>
          <TextArea value={form.description} onChange={set("description")} rows={3} maxLength={500} />
        </Field>
        <Toggle
          label="Active"
          hint="Students only see active items."
          checked={form.is_active}
          onChange={set("is_active")}
        />
        {formError && (
          <p className={styles.formError} role="alert">
            {formError}
          </p>
        )}
      </form>
    </Modal>
  );
}
