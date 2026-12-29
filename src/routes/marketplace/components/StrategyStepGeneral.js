"use client";
import React, { useRef, useState, useEffect } from "react";
import {
  UploadCloud,
  Trash2,
  AlertCircle,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Heading3,
  RemoveFormatting,
  Code2,
} from "lucide-react";
import { toast } from "sonner";
import {
  EXECUTION_TYPES,
  validateStrategyImage,
  sanitizeDescriptionHtml,
} from "@/utils/marketplaceHelpers";
import VideoLinksEditor from "./VideoLinksEditor";
import styles from "../marketplace.module.scss";

export default function StrategyStepGeneral({
  form,
  categories = [],
  errors = {},
  disabled = false,
  onFieldChange,
  onImageSelect,
  onImageClear,
}) {
  const fileInputRef = useRef(null);
  const editorRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showSource, setShowSource] = useState(false);
  const lastHtmlRef = useRef(form.description || "");

  // Keep contentEditable synced when editing target loads or switches back from HTML view
  useEffect(() => {
    if (!showSource && editorRef.current) {
      const next = form.description || "";
      if (editorRef.current.innerHTML !== next) {
        editorRef.current.innerHTML = next;
        lastHtmlRef.current = next;
      }
    }
  }, [showSource, form.strategy_id]);

  const handleFile = (file) => {
    if (!file) return;
    const errMsg = validateStrategyImage(file);
    if (errMsg) {
      toast.error(errMsg);
      onFieldChange("imageError", errMsg);
      return;
    }
    onFieldChange("imageError", null);
    onImageSelect(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    handleFile(file);
  };

  const execFormat = (command, value = null) => {
    if (disabled || showSource) return;
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    const updated = editorRef.current?.innerHTML || "";
    lastHtmlRef.current = updated;
    onFieldChange("description", updated);
  };

  const toggleSourceMode = () => {
    if (!showSource) {
      const current = editorRef.current?.innerHTML || form.description || "";
      lastHtmlRef.current = current;
      onFieldChange("description", current);
      setShowSource(true);
    } else {
      const safe = sanitizeDescriptionHtml(form.description || "");
      lastHtmlRef.current = safe;
      onFieldChange("description", safe);
      setShowSource(false);
    }
  };

  const previewUrl = form.imagePreviewUrl || form.existingImageUrl || null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Strategy Name */}
      <div className={styles.formGroup}>
        <label htmlFor="mp-strategy-name">
          Strategy Name <span className={styles.req}>*</span>
        </label>
        <input
          id="mp-strategy-name"
          type="text"
          className={`${styles.input} ${errors.strategy_name ? styles.inputError : ""}`}
          placeholder="e.g. Plus (Semi Auto Arbitrage)"
          value={form.strategy_name}
          onChange={(e) => onFieldChange("strategy_name", e.target.value)}
          disabled={disabled}
        />
        {errors.strategy_name && (
          <span className={styles.fieldError}>
            <AlertCircle size={12} /> {errors.strategy_name}
          </span>
        )}
      </div>

      {/* Category & Execution Type */}
      <div className={styles.formGrid2}>
        <div className={styles.formGroup}>
          <label htmlFor="mp-strategy-category">
            Select Category <span className={styles.req}>*</span>
          </label>
          <select
            id="mp-strategy-category"
            className={`${styles.select} ${errors.category_id ? styles.inputError : ""}`}
            value={form.category_id}
            onChange={(e) => onFieldChange("category_id", e.target.value)}
            disabled={disabled}
          >
            <option value="">-- Select Category --</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
                {cat.is_active === false ? " (Inactive)" : ""}
              </option>
            ))}
          </select>
          {errors.category_id && (
            <span className={styles.fieldError}>
              <AlertCircle size={12} /> {errors.category_id}
            </span>
          )}
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="mp-strategy-exec">Execution Type</label>
          <select
            id="mp-strategy-exec"
            className={styles.select}
            value={form.execution_type}
            onChange={(e) => onFieldChange("execution_type", e.target.value)}
            disabled={disabled}
          >
            {EXECUTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
            {form.execution_type && !EXECUTION_TYPES.includes(form.execution_type) && (
              <option value={form.execution_type}>{form.execution_type}</option>
            )}
          </select>
        </div>
      </div>

      {/* Checkboxes */}
      <div className={styles.checkboxGrid}>
        <label className={styles.checkboxCard}>
          <input
            type="checkbox"
            checked={Boolean(form.meta_no_required)}
            onChange={(e) => onFieldChange("meta_no_required", e.target.checked)}
            disabled={disabled}
          />
          <div>
            <span>Meta No Required</span>
            <small>Users must enter a Meta account number when requesting.</small>
          </div>
        </label>

        <label className={styles.checkboxCard}>
          <input
            type="checkbox"
            checked={Boolean(form.is_active)}
            onChange={(e) => onFieldChange("is_active", e.target.checked)}
            disabled={disabled}
          />
          <div>
            <span>Is Active</span>
            <small>Show this strategy publicly in the user Marketplace.</small>
          </div>
        </label>
      </div>

      {/* Tutorial Video Links */}
      <div className={styles.formGroup}>
        <label>Tutorial Video Links</label>
        <VideoLinksEditor
          links={form.tutorial_video_links}
          onChange={(next) => onFieldChange("tutorial_video_links", next)}
          error={errors.tutorial_video_links}
          disabled={disabled}
        />
      </div>

      {/* Image Upload */}
      <div className={styles.formGroup}>
        <label>Cover Image (.png, .jpg, .jpeg, .jpe, .jfif, .webp — max 5 MB)</label>
        <div
          className={`${styles.dropZone} ${isDragging ? styles.dropZoneDragging : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={handleDrop}
          onClick={() => !disabled && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.jpe,.jfif,.webp,image/png,image/jpeg,image/webp"
            style={{ display: "none" }}
            disabled={disabled}
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />

          {previewUrl ? (
            <div className={styles.imagePreviewWrap}>
              <img src={previewUrl} alt="Strategy preview" />
              <div className={styles.imagePreviewMeta}>
                <strong>
                  {form.imageFile
                    ? form.imageFile.name
                    : "Current uploaded image"}
                </strong>
                <span>
                  {form.imageFile
                    ? `${(form.imageFile.size / (1024 * 1024)).toFixed(2)} MB — click to replace`
                    : "Click or drop a new image to replace (keeps existing if unchanged)"}
                </span>
              </div>
              {form.imageFile && (
                <button
                  type="button"
                  className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                  title="Revert new image"
                  disabled={disabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    onImageClear();
                  }}
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ) : (
            <div className={styles.dropPlaceholder}>
              <UploadCloud size={26} />
              <span>
                <strong>Click to upload</strong> or drag and drop image here
              </span>
              <span style={{ fontSize: 11.5 }}>PNG, JPG, JPEG, or WEBP (max 5 MB)</span>
            </div>
          )}
        </div>
        {(errors.image || form.imageError) && (
          <span className={styles.fieldError}>
            <AlertCircle size={12} /> {errors.image || form.imageError}
          </span>
        )}
      </div>

      {/* Short Description */}
      <div className={styles.formGroup}>
        <label htmlFor="mp-short-desc">Short Description</label>
        <textarea
          id="mp-short-desc"
          className={styles.textarea}
          style={{ minHeight: 68 }}
          placeholder="Concise summary shown on marketplace cards..."
          value={form.short_description}
          onChange={(e) => onFieldChange("short_description", e.target.value)}
          disabled={disabled}
        />
      </div>

      {/* Rich Text Description */}
      <div className={styles.formGroup}>
        <label>Description (Rich Text HTML)</label>
        <div className={styles.richEditor}>
          <div className={styles.editorToolbar}>
            <button
              type="button"
              className={styles.toolbarBtn}
              title="Bold"
              disabled={disabled || showSource}
              onClick={() => execFormat("bold")}
            >
              <Bold size={14} />
            </button>
            <button
              type="button"
              className={styles.toolbarBtn}
              title="Italic"
              disabled={disabled || showSource}
              onClick={() => execFormat("italic")}
            >
              <Italic size={14} />
            </button>
            <button
              type="button"
              className={styles.toolbarBtn}
              title="Underline"
              disabled={disabled || showSource}
              onClick={() => execFormat("underline")}
            >
              <Underline size={14} />
            </button>
            <button
              type="button"
              className={styles.toolbarBtn}
              title="Strikethrough"
              disabled={disabled || showSource}
              onClick={() => execFormat("strikeThrough")}
            >
              <Strikethrough size={14} />
            </button>

            <span className={styles.toolbarSep} />

            <button
              type="button"
              className={styles.toolbarBtn}
              title="Heading"
              disabled={disabled || showSource}
              onClick={() => execFormat("formatBlock", "H3")}
            >
              <Heading3 size={14} />
            </button>
            <button
              type="button"
              className={styles.toolbarBtn}
              title="Bullet List"
              disabled={disabled || showSource}
              onClick={() => execFormat("insertUnorderedList")}
            >
              <List size={14} />
            </button>
            <button
              type="button"
              className={styles.toolbarBtn}
              title="Numbered List"
              disabled={disabled || showSource}
              onClick={() => execFormat("insertOrderedList")}
            >
              <ListOrdered size={14} />
            </button>
            <button
              type="button"
              className={styles.toolbarBtn}
              title="Clear Formatting"
              disabled={disabled || showSource}
              onClick={() => execFormat("removeFormat")}
            >
              <RemoveFormatting size={14} />
            </button>

            <span className={styles.toolbarSep} />

            <button
              type="button"
              className={`${styles.toolbarBtn} ${showSource ? styles.toolbarBtnActive : ""}`}
              title="Toggle HTML Source"
              disabled={disabled}
              onClick={toggleSourceMode}
            >
              <Code2 size={14} />
            </button>
          </div>

          {showSource ? (
            <textarea
              className={styles.editorSource}
              value={form.description}
              onChange={(e) => onFieldChange("description", e.target.value)}
              placeholder="<p>Detailed strategy description...</p>"
              disabled={disabled}
            />
          ) : (
            <div
              ref={editorRef}
              className={styles.editorContent}
              contentEditable={!disabled}
              suppressContentEditableWarning
              data-placeholder="Write detailed features, setup guide, risk notes..."
              onInput={(e) => {
                const html = e.currentTarget.innerHTML;
                lastHtmlRef.current = html;
                onFieldChange("description", html);
              }}
            />
          )}
        </div>
        <span className={styles.fieldHelp}>
          HTML is sanitized on save by the backend and sanitized again before preview/display.
        </span>
      </div>
    </div>
  );
}
