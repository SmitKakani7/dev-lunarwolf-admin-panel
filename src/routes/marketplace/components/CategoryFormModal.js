"use client";
import React, { useState, useEffect } from "react";
import { X, Loader2, AlertCircle } from "lucide-react";
import styles from "../marketplace.module.scss";

export default function CategoryFormModal({
  editTarget,
  saving = false,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(editTarget);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    if (editTarget) {
      setName(editTarget.name || "");
      setDescription(editTarget.description || "");
      setIsActive(editTarget.is_active !== false);
    } else {
      setName("");
      setDescription("");
      setIsActive(true);
    }
    setErrors({});
    setServerError("");
  }, [editTarget]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const nextErrors = {};
    if (!name.trim()) {
      nextErrors.name = "Category name is required.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      is_active: Boolean(isActive),
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      if (err?.status === 409 || err?.code === "CATEGORY_ALREADY_EXISTS") {
        setErrors({
          name: err.message || "A category with this name or slug already exists.",
        });
      } else {
        setServerError(err?.message || "Failed to save category.");
      }
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={saving ? undefined : onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div>
            <h3>{isEditing ? "Edit Category" : "Create Category"}</h3>
            <p>
              {isEditing
                ? "Update category metadata, ordering, and visibility."
                : "Add a new category to organize marketplace strategies."}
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

        <form onSubmit={handleSubmit} style={{ display: "contents" }}>
          <div className={styles.modalBody}>
            {serverError && (
              <div className={styles.inlineBannerError}>
                <AlertCircle size={15} />
                <span>{serverError}</span>
              </div>
            )}

            <div className={styles.formGroup}>
              <label htmlFor="mp-cat-name">
                Category Name <span className={styles.req}>*</span>
              </label>
              <input
                id="mp-cat-name"
                type="text"
                className={`${styles.input} ${errors.name ? styles.inputError : ""}`}
                placeholder="e.g. ARBITRAGE ALGO"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: null }));
                }}
                disabled={saving}
                autoFocus
              />
              {errors.name && (
                <span className={styles.fieldError}>
                  <AlertCircle size={12} /> {errors.name}
                </span>
              )}
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="mp-cat-desc">Description (Optional)</label>
              <textarea
                id="mp-cat-desc"
                className={styles.textarea}
                placeholder="Brief summary of strategies in this category..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={saving}
              />
            </div>

            <label className={styles.checkboxCard}>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                disabled={saving}
              />
              <div>
                <span>Active Category</span>
                <small>Visible as a filter tab on the public Marketplace.</small>
              </div>
            </label>
          </div>

          <div className={styles.modalFooter}>
            <span />
            <div className={styles.footerGroup}>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={onClose}
                disabled={saving}
              >
                Cancel
              </button>
              <button type="submit" className={styles.primaryBtn} disabled={saving}>
                {saving && <Loader2 size={14} className={styles.spin} />}
                {isEditing ? "Save Changes" : "Create Category"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
