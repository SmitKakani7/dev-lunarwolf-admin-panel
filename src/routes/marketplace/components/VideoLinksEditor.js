"use client";
import React from "react";
import { Plus, Trash2, AlertCircle } from "lucide-react";
import { VIDEO_LANGUAGES } from "@/utils/marketplaceHelpers";
import styles from "../marketplace.module.scss";

export default function VideoLinksEditor({
  links = [],
  onChange,
  error,
  disabled = false,
}) {
  const handleUpdate = (index, field, value) => {
    const next = links.map((row, i) =>
      i === index ? { ...row, [field]: value } : row
    );
    onChange(next);
  };

  const handleAddRow = () => {
    onChange([...links, { url: "", language: "English" }]);
  };

  const handleRemoveRow = (index) => {
    const next = links.filter((_, i) => i !== index);
    onChange(next.length > 0 ? next : [{ url: "", language: "English" }]);
  };

  return (
    <div className={styles.videoLinksWrap}>
      {links.map((row, idx) => (
        <div key={idx} className={styles.videoLinkRow}>
          <input
            type="url"
            className={styles.input}
            placeholder="https://www.youtube.com/watch?v=..."
            value={row.url || ""}
            onChange={(e) => handleUpdate(idx, "url", e.target.value)}
            disabled={disabled}
          />
          <select
            className={styles.select}
            value={row.language || "English"}
            onChange={(e) => handleUpdate(idx, "language", e.target.value)}
            disabled={disabled}
          >
            {VIDEO_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
            {row.language && !VIDEO_LANGUAGES.includes(row.language) && (
              <option value={row.language}>{row.language}</option>
            )}
          </select>
          <button
            type="button"
            className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
            onClick={() => handleRemoveRow(idx)}
            disabled={disabled}
            title="Remove video link"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ))}

      <div>
        <button
          type="button"
          className={styles.secondaryBtn}
          onClick={handleAddRow}
          disabled={disabled}
          style={{ padding: "6px 12px", fontSize: 12 }}
        >
          <Plus size={14} /> Add Video Link
        </button>
      </div>

      {error && (
        <span className={styles.fieldError}>
          <AlertCircle size={12} /> {error}
        </span>
      )}
    </div>
  );
}
