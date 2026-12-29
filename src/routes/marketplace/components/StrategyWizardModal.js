"use client";
import React, { useState, useEffect, useCallback } from "react";
import { X, ChevronLeft, ChevronRight, Check, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import {
  buildStrategyFormData,
  createAdminStrategy,
  updateAdminStrategy,
} from "@/api/marketplace";
import { isValidHttpUrl } from "@/utils/marketplaceHelpers";
import StrategyStepGeneral from "./StrategyStepGeneral";
import StrategyStepPlans from "./StrategyStepPlans";
import styles from "../marketplace.module.scss";

function createInitialState(strategy) {
  if (strategy) {
    const existingLinks = Array.isArray(strategy.tutorial_video_links)
      ? strategy.tutorial_video_links.filter((l) => l && (l.url || l.language))
      : [];

    const existingPlans = Array.isArray(strategy.plans)
      ? strategy.plans.map((p, idx) => ({
          id: p.id, // preserve ID for PUT sync
          plan_name: p.plan_name || "6 Months",
          duration_days: p.duration_days ?? null,
          price: Number(p.price ?? p.mrp ?? 0),
          discount_percent: Number(p.discount_percent ?? 0),
          bot_provider_company: p.bot_provider_company || null,
          bot_id: p.bot_id || null,
          bot_name: p.bot_name || null,
          sort_order: p.sort_order ?? idx,
          is_active: p.is_active !== false,
        }))
      : [];

    return {
      strategy_id: strategy.id,
      strategy_name: strategy.strategy_name || "",
      category_id: strategy.category_id || strategy.category?.id || "",
      execution_type: strategy.execution_type || "Automated",
      meta_no_required: Boolean(strategy.meta_no_required),
      is_active: strategy.is_active !== false,
      short_description: strategy.short_description || "",
      description: strategy.description || "",
      tutorial_video_links:
        existingLinks.length > 0 ? existingLinks : [{ url: "", language: "English" }],
      existingImageUrl: strategy.image_url || null,
      imageFile: null,
      imagePreviewUrl: null,
      imageError: null,
      plans: existingPlans,
    };
  }

  return {
    strategy_id: "new",
    strategy_name: "",
    category_id: "",
    execution_type: "Automated",
    meta_no_required: false,
    is_active: true,
    short_description: "",
    description: "",
    tutorial_video_links: [{ url: "", language: "English" }],
    existingImageUrl: null,
    imageFile: null,
    imagePreviewUrl: null,
    imageError: null,
    plans: [],
  };
}

export default function StrategyWizardModal({
  editTarget = null,
  categories = [],
  onClose,
  onSaved,
}) {
  const isEditing = Boolean(editTarget);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(() => createInitialState(editTarget));
  const [plansDirty, setPlansDirty] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);

  // Clean up object URL on unmount or replacement
  useEffect(() => {
    return () => {
      if (form.imagePreviewUrl) {
        URL.revokeObjectURL(form.imagePreviewUrl);
      }
    };
  }, [form.imagePreviewUrl]);

  const handleFieldChange = useCallback((key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: null } : prev));
  }, []);

  const handleImageSelect = useCallback((file) => {
    const objectUrl = URL.createObjectURL(file);
    setForm((prev) => {
      if (prev.imagePreviewUrl) URL.revokeObjectURL(prev.imagePreviewUrl);
      return {
        ...prev,
        imageFile: file,
        imagePreviewUrl: objectUrl,
        imageError: null,
      };
    });
    setErrors((prev) => (prev.image ? { ...prev, image: null } : prev));
  }, []);

  const handleImageClear = useCallback(() => {
    setForm((prev) => {
      if (prev.imagePreviewUrl) URL.revokeObjectURL(prev.imagePreviewUrl);
      return {
        ...prev,
        imageFile: null,
        imagePreviewUrl: null,
        imageError: null,
      };
    });
  }, []);

  const handlePlansChange = useCallback((nextPlans) => {
    setPlansDirty(true);
    setForm((prev) => ({ ...prev, plans: nextPlans }));
  }, []);

  const validateGeneralStep = () => {
    const nextErrors = {};
    if (!form.strategy_name.trim()) {
      nextErrors.strategy_name = "Strategy name is required.";
    }
    if (!form.category_id) {
      nextErrors.category_id = "Please select a category.";
    }
    if (form.imageError) {
      nextErrors.image = form.imageError;
    }

    // Validate non-blank tutorial video link rows
    const nonBlankLinks = form.tutorial_video_links.filter(
      (row) => row && String(row.url || "").trim() !== ""
    );
    for (const row of nonBlankLinks) {
      if (!isValidHttpUrl(row.url)) {
        nextErrors.tutorial_video_links =
          "All video links must be valid http:// or https:// URLs.";
        break;
      }
      if (!String(row.language || "").trim()) {
        nextErrors.tutorial_video_links =
          "Please select a language for each video link.";
        break;
      }
    }

    setErrors(nextErrors);
    return { valid: Object.keys(nextErrors).length === 0, nonBlankLinks };
  };

  const handleNext = () => {
    const { valid } = validateGeneralStep();
    if (!valid) return;
    setStep(2);
  };

  const handleDone = async () => {
    if (saving) return;
    setSubmitError("");

    const { valid, nonBlankLinks } = validateGeneralStep();
    if (!valid) {
      setStep(1);
      toast.error("Please complete all required fields in General info.");
      return;
    }

    // PUT sync rule: omit `plans` if editing and user didn't modify plans
    const plansPayload = isEditing && !plansDirty
      ? undefined
      : form.plans.map((p, idx) => ({
          ...(p.id ? { id: p.id } : {}),
          plan_name: p.plan_name,
          duration_days: p.duration_days ?? null,
          price: Number(p.price),
          discount_percent: Number(p.discount_percent || 0),
          bot_provider_company: p.bot_provider_company || null,
          bot_id: p.bot_id || null,
          bot_name: p.bot_name || null,
          sort_order: idx,
          is_active: p.is_active !== false,
        }));

    const fd = buildStrategyFormData({
      strategy_name: form.strategy_name,
      category_id: form.category_id,
      short_description: form.short_description,
      description: form.description,
      tutorial_video_links: nonBlankLinks.map((row) => ({
        url: row.url.trim(),
        language: row.language.trim(),
      })),
      execution_type: form.execution_type,
      meta_no_required: form.meta_no_required,
      is_active: form.is_active,
      plans: plansPayload,
      imageFile: form.imageFile || undefined,
    });

    setSaving(true);
    try {
      if (isEditing) {
        const res = await updateAdminStrategy(editTarget.id, fd);
        toast.success(res?.message || "Strategy updated successfully.");
      } else {
        const res = await createAdminStrategy(fd);
        toast.success(res?.message || "Strategy created successfully.");
      }
      onSaved?.();
    } catch (err) {
      let msg = err?.message || "Failed to save strategy.";
      if (
        err?.code === "STORAGE_BUCKET_MISSING" ||
        err?.code === "IMAGE_UPLOAD_FAILED" ||
        err?.code === "INVALID_IMAGE_TYPE" ||
        err?.code === "IMAGE_EMPTY" ||
        err?.code === "IMAGE_TOO_LARGE"
      ) {
        msg = `Image upload failed: ${err.message}`;
        setErrors((prev) => ({ ...prev, image: err.message }));
        setStep(1);
      } else if (err?.code === "STRATEGY_ALREADY_EXISTS") {
        setErrors((prev) => ({ ...prev, strategy_name: err.message }));
        setStep(1);
      }
      // Keep modal open so admin doesn't lose data
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={saving ? undefined : onClose}>
      <div
        className={`${styles.modal} ${styles.wizardModal}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={styles.modalHeader}>
          <div>
            <h3>{isEditing ? `Edit Strategy: ${editTarget.strategy_name}` : "Create Strategy"}</h3>
            <p>
              Step {step} of 2 — image upload and all plan changes submit together when you click Done.
            </p>
          </div>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Stepper */}
        <div className={styles.stepper}>
          <button
            type="button"
            className={`${styles.stepItem} ${step === 1 ? styles.stepItemActive : ""}`}
            onClick={() => setStep(1)}
            disabled={saving}
          >
            <span className={styles.stepNum}>1</span>
            <span>General</span>
          </button>
          <div className={styles.stepDivider} />
          <button
            type="button"
            className={`${styles.stepItem} ${step === 2 ? styles.stepItemActive : ""}`}
            onClick={() => {
              if (step === 1) handleNext();
              else setStep(2);
            }}
            disabled={saving}
          >
            <span className={styles.stepNum}>2</span>
            <span>Plans ({form.plans.length}) — Optional</span>
          </button>
        </div>

        {/* Body */}
        <div className={styles.modalBody}>
          {submitError && (
            <div className={styles.inlineBannerError}>
              <AlertCircle size={15} />
              <span>{submitError}</span>
            </div>
          )}

          {step === 1 ? (
            <StrategyStepGeneral
              form={form}
              categories={categories}
              errors={errors}
              disabled={saving}
              onFieldChange={handleFieldChange}
              onImageSelect={handleImageSelect}
              onImageClear={handleImageClear}
            />
          ) : (
            <StrategyStepPlans
              plans={form.plans}
              onPlansChange={handlePlansChange}
              disabled={saving}
            />
          )}
        </div>

        {/* Footer */}
        <div className={styles.modalFooter}>
          <div>
            {step === 2 && (
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => setStep(1)}
                disabled={saving}
              >
                <ChevronLeft size={15} /> Back
              </button>
            )}
          </div>

          <div className={styles.footerGroup}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            {step === 1 ? (
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={handleNext}
                disabled={saving}
              >
                Next <ChevronRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={handleDone}
                disabled={saving}
              >
                {saving ? (
                  <Loader2 size={14} className={styles.spin} />
                ) : (
                  <Check size={15} />
                )}
                {saving ? "Saving..." : "Done"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
