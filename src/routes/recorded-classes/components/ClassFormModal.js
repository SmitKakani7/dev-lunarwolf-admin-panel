"use client";
import React, { useRef, useState } from "react";
import { toast } from "sonner";
import { adminClassesApi } from "@/services/recordedClasses/adminApi";
import { useApiData } from "../hooks/useApiData";
import ConfirmModal from "../shared/ConfirmModal";
import { CheckIcon } from "../shared/icons";
import Modal from "../shared/Modal";
import { ActionButton, ErrorState, TableSkeleton } from "../shared/ui";
import { EMPTY_CLASS_FORM, toClassChanges, toClassForm, toCreateClassBody } from "../utils/payloads";
import { validateClass } from "../utils/validation";
import CategoryModal from "./CategoryModal";
import { BasicsStep, MediaStep, PriceStep } from "./ClassFormSteps";
import adminStyles from "../styles/admin.module.scss";
import styles from "../styles/classForm.module.scss";

/** Fields not listed in a later step belong to the first one. */
const STEPS = [
  { label: "Basics" },
  { label: "Cover and trailer", fields: ["thumbnail_path", "preview_video_path"] },
  {
    label: "Price and access",
    fields: ["is_free", "price", "discount_price", "access_duration_days", "is_featured"],
  },
];
const LAST_STEP = STEPS.length - 1;
const CHECK_FIELDS = "Please check the highlighted fields.";
const getStepOf = (field) =>
  Math.max(
    0,
    STEPS.findIndex(({ fields }) => fields?.includes(field)),
  );

/** Server field names that differ from the form's own. */
function toFormErrors(error) {
  const errors = {};
  Object.entries(error.fieldErrors || {}).forEach(([field, message]) => {
    errors[field.split(".")[0]] = message;
  });
  if (error.code === "DUPLICATE_SLUG") errors.slug = error.message;
  return errors;
}

function StepList({ step, isNew, errors, onSelect }) {
  const errorSteps = Object.keys(errors)
    .filter((field) => errors[field])
    .map(getStepOf);
  return (
    <ol className={styles.steps}>
      {STEPS.map(({ label }, index) => (
        <li key={label}>
          <button
            type="button"
            aria-current={index === step ? "step" : undefined}
            data-error={errorSteps.includes(index) || undefined}
            onClick={() => onSelect(index)}
          >
            <span aria-hidden="true">{isNew && index < step ? <CheckIcon size={14} /> : index + 1}</span>
            {label}
          </button>
        </li>
      ))}
    </ol>
  );
}

/** Create a class, or edit `cls`, in three short steps. */
export default function ClassFormModal({ cls, onClose, onSaved }) {
  const isNew = !cls;
  const formRef = useRef(null);
  const [initialForm] = useState(() => (cls ? toClassForm(cls) : EMPTY_CLASS_FORM));
  const [form, setForm] = useState(initialForm);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [uploads, setUploads] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const categories = useApiData("admin-categories", adminClassesApi.listCategories);

  const isUploading = Object.values(uploads).some(Boolean);
  const isLocked = isSaving || isUploading;
  const isDirty = JSON.stringify(form) !== JSON.stringify(initialForm);

  const set = (field) => (value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
    setFormError("");
  };
  const setBusy = (kind) => (isBusy) => setUploads((prev) => ({ ...prev, [kind]: isBusy }));

  const showStep = (index) => {
    setStep(index);
    setFormError("");
    requestAnimationFrame(() => formRef.current?.parentElement.scrollTo({ top: 0 }));
  };

  /** Open the first step with a problem and focus the field. */
  const showErrors = (nextErrors, message) => {
    setErrors(nextErrors);
    setFormError(message);
    const fields = Object.keys(nextErrors);
    if (!fields.length) return;
    setStep(Math.min(...fields.map(getStepOf)));
    requestAnimationFrame(() => {
      const target = formRef.current?.querySelector(
        'section:not([hidden]) :is([aria-invalid="true"], [role="alert"])',
      );
      target?.focus?.();
      target?.scrollIntoView?.({ block: "center" });
    });
  };

  const goTo = (index) => {
    // A new class is filled in order. An existing one can be edited anywhere.
    const problems = isNew
      ? Object.entries(validateClass(form)).filter(([field]) => getStepOf(field) < index)
      : [];
    if (problems.length) showErrors(Object.fromEntries(problems), CHECK_FIELDS);
    else showStep(index);
  };

  const save = async () => {
    const problems = validateClass(form);
    if (Object.keys(problems).length) {
      showErrors(problems, CHECK_FIELDS);
      return;
    }
    const changes = isNew ? null : toClassChanges(form, initialForm);
    if (changes && !Object.keys(changes).length) {
      toast.info("There are no changes to save.");
      return;
    }
    setIsSaving(true);
    setFormError("");
    try {
      const { data } = isNew
        ? await adminClassesApi.create(toCreateClassBody(form))
        : await adminClassesApi.update(cls.id, changes);
      toast.success(isNew ? "Draft saved. Now add your lessons." : "Class saved");
      await onSaved(data);
    } catch (failure) {
      showErrors(toFormErrors(failure), failure.message);
      setIsSaving(false);
    }
  };

  const submit = (event) => {
    event.preventDefault();
    if (isLocked) return;
    if (isNew && step < LAST_STEP) goTo(step + 1);
    else save();
  };

  const requestClose = () => (isDirty ? setIsDiscarding(true) : onClose());
  const stepProps = { cls, form, initialForm, errors, set, setBusy };
  const newClassAction = step < LAST_STEP ? "Next" : "Save as draft";

  return (
    <>
      <Modal
        isWide
        title={isNew ? "New class" : "Edit class"}
        onClose={requestClose}
        isLocked={isLocked}
        footer={
          <>
            {isUploading && <span className={adminStyles.footerNote}>Wait for the upload to finish.</span>}
            {!isUploading && formError && (
              <span className={styles.footerError} role="alert">
                {formError}
              </span>
            )}
            {isNew && step > 0 ? (
              <ActionButton variant="secondary" onClick={() => showStep(step - 1)} disabled={isSaving}>
                Back
              </ActionButton>
            ) : (
              <ActionButton variant="secondary" onClick={requestClose} disabled={isLocked}>
                Cancel
              </ActionButton>
            )}
            <ActionButton type="submit" form="class-form" isLoading={isSaving} disabled={isUploading}>
              {isNew ? newClassAction : "Save changes"}
            </ActionButton>
          </>
        }
      >
        <form id="class-form" ref={formRef} onSubmit={submit} noValidate>
          <StepList step={step} isNew={isNew} errors={errors} onSelect={goTo} />
          {/* Every step stays mounted so that an upload survives switching steps. */}
          <section className={styles.step} hidden={step !== 0} aria-label={STEPS[0].label}>
            <BasicsStep
              {...stepProps}
              categories={categories}
              onAddCategory={() => setIsAddingCategory(true)}
            />
          </section>
          <section className={styles.step} hidden={step !== 1} aria-label={STEPS[1].label}>
            <MediaStep {...stepProps} />
          </section>
          <section className={styles.step} hidden={step !== 2} aria-label={STEPS[2].label}>
            <PriceStep {...stepProps} />
          </section>
        </form>
      </Modal>

      {isAddingCategory && (
        <CategoryModal
          onClose={() => setIsAddingCategory(false)}
          onSaved={async (category) => {
            setIsAddingCategory(false);
            await categories.refresh();
            if (category?.id) set("category_id")(category.id);
          }}
        />
      )}
      <ConfirmModal
        isOpen={isDiscarding}
        onClose={() => setIsDiscarding(false)}
        onConfirm={onClose}
        variant="danger"
        title="Close without saving?"
        description="What you entered in this form will be lost."
        confirmText="Discard"
        cancelText="Keep editing"
      />
    </>
  );
}

/** The class list has only part of each class, so load all of it before editing. */
export function EditClassModal({ classId, onClose, onSaved }) {
  const { data: cls, error, reload } = useApiData(classId, () => adminClassesApi.get(classId));
  if (cls) return <ClassFormModal cls={cls} onClose={onClose} onSaved={onSaved} />;
  return (
    <Modal isWide title="Edit class" onClose={onClose}>
      {error ? <ErrorState error={error} onRetry={reload} /> : <TableSkeleton />}
    </Modal>
  );
}
