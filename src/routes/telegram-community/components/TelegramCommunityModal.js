"use client";
import React, { useState } from "react";
import { X, Trash2, AlertCircle, Plus, Loader2 } from "lucide-react";
import { PlatformIcon } from "./platformIcon";
import styles from "../telegramCommunity.module.scss";

const PLATFORM_SUGGESTIONS = ["Telegram", "Discord", "WhatsApp", "YouTube", "Instagram", "X"];

const safeTrim = (val) => String(val || "").trim();

const normalizeDescriptionForCompare = (val) => {
  const trimmed = safeTrim(val);
  return trimmed === "" ? null : trimmed;
};

const normalizeFeaturesForCompare = (arr) =>
  Array.isArray(arr) ? arr.map((f) => safeTrim(f)).filter(Boolean) : [];

const areStringArraysEqual = (a, b) =>
  a.length === b.length && a.every((item, idx) => item === b[idx]);

export default function TelegramCommunityModal({
  editTarget,
  saving = false,
  onClose,
  onSubmit,
}) {
  const [fieldErrors, setFieldErrors] = useState({});

  const [formPlatform, setFormPlatform] = useState(editTarget?.platform || "Telegram");
  const [formTitle, setFormTitle] = useState(editTarget?.title || "");
  const [formLink, setFormLink] = useState(editTarget?.link || "");
  const [formDescription, setFormDescription] = useState(editTarget?.description || "");
  const [formIsActive, setFormIsActive] = useState(
    editTarget?.is_active !== undefined ? Boolean(editTarget.is_active) : true
  );
  const [formFeatures, setFormFeatures] = useState(
    Array.isArray(editTarget?.features) && editTarget.features.length > 0
      ? [...editTarget.features]
      : [""]
  );

  const clearError = (key) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: null }));
    }
  };

  const handleFeatureChange = (idx, value) => {
    setFormFeatures((prev) => prev.map((item, i) => (i === idx ? value : item)));
    clearError("features");
  };

  const handleAddFeature = () => {
    setFormFeatures((prev) => [...prev, ""]);
  };

  const handleRemoveFeature = (idx) => {
    setFormFeatures((prev) => {
      if (prev.length <= 1) return [];
      return prev.filter((_, i) => i !== idx);
    });
    clearError("features");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const errors = {};
    const platform = safeTrim(formPlatform);
    const title = safeTrim(formTitle);
    const link = safeTrim(formLink);
    const description = normalizeDescriptionForCompare(formDescription);
    const features = normalizeFeaturesForCompare(formFeatures);

    if (!platform) {
      errors.platform = "Platform is required (1–50 characters).";
    } else if (platform.length > 50) {
      errors.platform = "Platform must not exceed 50 characters.";
    }

    if (!title) {
      errors.title = "Title is required (1–255 characters).";
    } else if (title.length > 255) {
      errors.title = "Title must not exceed 255 characters.";
    }

    if (!link) {
      errors.link = "Link is required.";
    } else {
      try {
        const parsed = new URL(link);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          errors.link = "Link must start with http:// or https://";
        }
      } catch {
        errors.link = "Enter a valid URL starting with http:// or https://";
      }
    }

    if (features.some((item) => item.length > 255)) {
      errors.features = "Each feature must not exceed 255 characters.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    if (!editTarget) {
      await onSubmit({
        platform,
        title,
        link,
        description,
        features,
        is_active: Boolean(formIsActive),
      });
      return;
    }

    // PATCH: send only changed fields
    const changedFields = {};
    if (platform !== safeTrim(editTarget.platform)) {
      changedFields.platform = platform;
    }
    if (title !== safeTrim(editTarget.title)) {
      changedFields.title = title;
    }
    if (link !== safeTrim(editTarget.link)) {
      changedFields.link = link;
    }
    if (description !== normalizeDescriptionForCompare(editTarget.description)) {
      changedFields.description = description;
    }
    const origFeatures = normalizeFeaturesForCompare(editTarget.features);
    if (!areStringArraysEqual(features, origFeatures)) {
      changedFields.features = features;
    }
    if (Boolean(formIsActive) !== Boolean(editTarget.is_active)) {
      changedFields.is_active = Boolean(formIsActive);
    }

    await onSubmit(changedFields);
  };

  return (
    <div className={styles.modalOverlay} onClick={saving ? undefined : onClose}>
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div>
            <h2 className={styles.modalTitle}>
              {editTarget ? "Edit Community Card" : "Add Community Card"}
            </h2>
            <p className={styles.modalSubtitle}>
              Configure community platform, title, description, features, invite link, and visibility
            </p>
          </div>
          <button
            type="button"
            className={styles.btnClose}
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.modalBody}>
          <div className={styles.formGrid}>
            <div className={styles.sectionHeader}>
              <PlatformIcon platform={formPlatform} size={15} /> Community Details
            </div>

            <div className={styles.fieldGroup}>
              <label>
                Platform <span className={styles.reqStar}>*</span>
              </label>
              <input
                type="text"
                list="community-platform-suggestions"
                maxLength={50}
                className={`${styles.input} ${fieldErrors.platform ? styles.hasError : ""}`}
                placeholder="e.g. Telegram, Discord"
                value={formPlatform}
                onChange={(e) => {
                  setFormPlatform(e.target.value);
                  clearError("platform");
                }}
              />
              <datalist id="community-platform-suggestions">
                {PLATFORM_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
              {fieldErrors.platform && (
                <span className={styles.fieldError}>
                  <AlertCircle size={12} /> {fieldErrors.platform}
                </span>
              )}
            </div>

            <div className={styles.fieldGroup}>
              <label>
                Community Link <span className={styles.reqStar}>*</span>
              </label>
              <input
                type="url"
                className={`${styles.input} ${fieldErrors.link ? styles.hasError : ""}`}
                placeholder="https://t.me/your_link"
                value={formLink}
                onChange={(e) => {
                  setFormLink(e.target.value);
                  clearError("link");
                }}
              />
              {fieldErrors.link && (
                <span className={styles.fieldError}>
                  <AlertCircle size={12} /> {fieldErrors.link}
                </span>
              )}
            </div>

            <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
              <label>
                Card Title <span className={styles.reqStar}>*</span>
              </label>
              <input
                type="text"
                maxLength={255}
                className={`${styles.input} ${fieldErrors.title ? styles.hasError : ""}`}
                placeholder="e.g. Join Our Telegram Community"
                value={formTitle}
                onChange={(e) => {
                  setFormTitle(e.target.value);
                  clearError("title");
                }}
              />
              {fieldErrors.title && (
                <span className={styles.fieldError}>
                  <AlertCircle size={12} /> {fieldErrors.title}
                </span>
              )}
            </div>

            <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
              <label>Description (Optional — supports paragraphs with line breaks)</label>
              <textarea
                className={styles.textarea}
                placeholder={"Join our Telegram community to stay updated, ask questions, and connect with fellow traders.\n\nEngage in real time discussions and get support whenever you need it."}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
              />
            </div>

            <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label>Features (Optional — blank rows are removed automatically)</label>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  style={{ height: 30, padding: "0 10px", fontSize: 12 }}
                  onClick={handleAddFeature}
                >
                  <Plus size={13} /> Add Feature
                </button>
              </div>

              {formFeatures.length > 0 ? (
                <div className={styles.dynamicList}>
                  {formFeatures.map((feat, idx) => (
                    <div key={idx} className={styles.dynamicRow}>
                      <input
                        type="text"
                        maxLength={255}
                        className={`${styles.input} ${fieldErrors.features ? styles.hasError : ""}`}
                        placeholder={`Feature #${idx + 1} (e.g. Real time discussions)`}
                        value={feat}
                        onChange={(e) => handleFeatureChange(idx, e.target.value)}
                      />
                      <button
                        type="button"
                        className={`${styles.btnIcon} ${styles.danger}`}
                        onClick={() => handleRemoveFeature(idx)}
                        title="Remove feature"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={styles.emptyFeatureNote}>
                  No features added (the feature list will be hidden on the card).
                </div>
              )}

              {fieldErrors.features && (
                <span className={styles.fieldError}>
                  <AlertCircle size={12} /> {fieldErrors.features}
                </span>
              )}
            </div>

            {/* Active Toggle */}
            <div className={`${styles.modalStatusToggle} ${styles.fullWidth}`}>
              <label className={styles.switchLabel}>
                <input
                  type="checkbox"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                />
                <span className={styles.slider} />
              </label>
              <div className={styles.modalStatusInfo}>
                <span className={formIsActive ? styles.statusTextActive : styles.statusTextInactive}>
                  {formIsActive ? "Active (Visible on Landing Page)" : "Hidden (Disabled on Landing Page)"}
                </span>
                <small>
                  Switch OFF to hide this card from the public landing page without deleting it.
                </small>
              </div>
            </div>
          </div>

          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className={styles.btnPrimary} disabled={saving}>
              {saving && <Loader2 size={14} className={styles.spin} />}
              {saving
                ? editTarget
                  ? "Saving..."
                  : "Adding..."
                : editTarget
                  ? "Save Changes"
                  : "Add Community"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
