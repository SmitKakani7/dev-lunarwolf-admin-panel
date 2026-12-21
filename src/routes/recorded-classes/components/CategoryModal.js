"use client";
import React, { useState } from "react";
import { toast } from "sonner";
import { adminClassesApi } from "@/services/recordedClasses/adminApi";
import { Field, TextInput } from "../shared/fields";
import Modal from "../shared/Modal";
import { ActionButton } from "../shared/ui";
import { validateCategoryName } from "../utils/validation";

/** `onSaved` receives the saved category. */
export default function CategoryModal({ category, onClose, onSaved }) {
  const [name, setName] = useState(category?.name || "");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    const problem = validateCategoryName(name);
    setError(problem);
    if (problem) return;
    setIsSaving(true);
    try {
      const { data } = category
        ? await adminClassesApi.updateCategory(category.id, { name: name.trim() })
        : await adminClassesApi.createCategory(name.trim());
      toast.success("Category saved");
      onSaved(data);
    } catch (failure) {
      setError(failure.fieldErrors?.name || failure.message);
      setIsSaving(false);
    }
  };

  return (
    <Modal
      title={category ? "Edit category" : "Add category"}
      onClose={onClose}
      isLocked={isSaving}
      footer={
        <>
          <ActionButton variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </ActionButton>
          <ActionButton type="submit" form="category-form" isLoading={isSaving}>
            Save
          </ActionButton>
        </>
      }
    >
      <form id="category-form" onSubmit={save} noValidate>
        <Field label="Name" error={error} isRequired>
          <TextInput value={name} onChange={setName} maxLength={60} autoFocus />
        </Field>
      </form>
    </Modal>
  );
}
