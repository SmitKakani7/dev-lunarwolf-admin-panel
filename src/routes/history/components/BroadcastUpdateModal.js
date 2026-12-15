"use client";
import React, { useState, useEffect } from "react";
import styles from "./broadcastUpdateModal.module.scss";
import viewStyles from "./websiteUpdateViewModal.module.scss";
import { getUpdateTypeConfig, getPriorityConfig } from "./WebsiteUpdateViewModal";
import StyledSelect from "@/components/styledSelect";
import { broadcastWebsiteUpdate } from "@/api/supabaseHistory";
import { toast } from "sonner";
import { X, Send, Radio, Sparkles, ExternalLink, Tag } from "lucide-react";

const UPDATE_TYPES = [
  { value: "new_feature_added", label: "New Feature Added" },
  { value: "feature_updated", label: "Feature Updated" },
  { value: "new_tool_available", label: "New Tool Available" },
  { value: "website_improvements", label: "Website Improvements" },
  { value: "important_announcements", label: "Important Announcements" },
];

const PRIORITIES = [
  { value: "low", label: "Low", activeClass: styles.activeLow },
  { value: "normal", label: "Normal", activeClass: styles.activeNormal },
  { value: "high", label: "High", activeClass: styles.activeHigh },
  { value: "critical", label: "Critical", activeClass: styles.activeCritical },
];

export default function BroadcastUpdateModal({ onClose, onSuccess }) {
  const [updateType, setUpdateType] = useState(UPDATE_TYPES[0]);
  const [priority, setPriority] = useState("normal");
  const [title, setTitle] = useState("");
  const [version, setVersion] = useState("");
  const [link, setLink] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !loading) onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, loading]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanMessage = message.trim();

    if (!cleanTitle || cleanTitle.length < 2) {
      toast.error("Please enter a valid title (at least 2 characters).");
      return;
    }
    if (!cleanMessage || cleanMessage.length < 2) {
      toast.error("Please enter announcement message content.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        update_type: updateType.value,
        title: cleanTitle,
        message: cleanMessage,
        version: version.trim() || null,
        link: link.trim() || null,
        priority: priority,
      };

      await broadcastWebsiteUpdate(payload);
      toast.success("Website update broadcasted successfully!");
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error("Broadcast failed:", err);
      const errMsg =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        err.message ||
        "Failed to broadcast update.";
      toast.error(typeof errMsg === "string" ? errMsg : JSON.stringify(errMsg));
    } finally {
      setLoading(false);
    }
  };

  const previewTypeConfig = getUpdateTypeConfig(updateType?.value);
  const PreviewIcon = previewTypeConfig.icon;
  const previewPriorityConfig = getPriorityConfig(priority);

  return (
    <div className={styles.modalOverlay} onClick={() => !loading && onClose()}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.accentBar} />

        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Radio size={18} color="var(--primary-hover)" />
              <h3>Broadcast Website Update</h3>
            </div>
            <p>
              Publishes an announcement instantly to all online users via WebSocket and logs it into notifications.
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            disabled={loading}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ display: "contents" }}>
          <div className={styles.modalBody}>
            <div className={styles.formGrid}>
              {/* Update Type */}
              <div className={styles.fieldGroup}>
                <label>Update Type *</label>
                <StyledSelect
                  options={UPDATE_TYPES}
                  value={updateType}
                  onChange={(opt) => setUpdateType(opt)}
                  size="small"
                  isDisabled={loading}
                />
              </div>

              {/* Priority */}
              <div className={styles.fieldGroup}>
                <label>Priority Level</label>
                <div className={styles.priorityGroup}>
                  {PRIORITIES.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      disabled={loading}
                      className={`${styles.priorityPill} ${
                        priority === p.value ? p.activeClass : ""
                      }`}
                      onClick={() => setPriority(p.value)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div className={`${styles.fieldGroup} ${styles.fieldFull}`}>
                <label>Announcement Title *</label>
                <input
                  type="text"
                  placeholder="e.g. AI Chart Scanner 2.0 Released"
                  value={title}
                  onChange={(e) => setTitle(e.target.value.trimStart())}
                  maxLength={150}
                  disabled={loading}
                  required
                  className={styles.customTextarea}
                  style={{ minHeight: "44px", height: "44px", resize: "none" }}
                />
              </div>

              {/* Version */}
              <div className={styles.fieldGroup}>
                <label>Version Tag (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. v2.1.0"
                  value={version}
                  onChange={(e) => setVersion(e.target.value.trim())}
                  maxLength={30}
                  disabled={loading}
                  className={styles.customTextarea}
                  style={{ minHeight: "44px", height: "44px", resize: "none" }}
                />
              </div>

              {/* Action Link */}
              <div className={styles.fieldGroup}>
                <label>Feature Link / URL (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. https://chronosx.com/scanner"
                  value={link}
                  onChange={(e) => setLink(e.target.value.trim())}
                  disabled={loading}
                  className={styles.customTextarea}
                  style={{ minHeight: "44px", height: "44px", resize: "none" }}
                />
              </div>

              {/* Message */}
              <div className={`${styles.fieldGroup} ${styles.fieldFull}`}>
                <label>Announcement Message *</label>
                <textarea
                  placeholder="Detail what is new, feature enhancements, or important instructions..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value.trimStart())}
                  disabled={loading}
                  required
                  rows={4}
                  className={styles.customTextarea}
                />
              </div>

            </div>

            {/* Live Preview Card */}
            <div className={styles.previewBox}>
              <div className={styles.previewHeader}>
                <span className={styles.previewLabel}>
                  <Sparkles size={13} />
                  Live Announcement Preview
                </span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>
                  What users will see
                </span>
              </div>

              <div className={styles.previewCard}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span className={`${viewStyles.typeBadge} ${previewTypeConfig.className}`}>
                    <PreviewIcon size={12} />
                    {previewTypeConfig.label}
                  </span>

                  <span className={`${viewStyles.priorityBadge} ${previewPriorityConfig.className}`}>
                    {previewPriorityConfig.label}
                  </span>

                  {version && (
                    <span className={viewStyles.versionBadge}>
                      <Tag size={11} />
                      {version}
                    </span>
                  )}
                </div>

                <h4 className={styles.previewTitle}>
                  {title || "AI Chart Scanner 2.0 Released"}
                </h4>

                <p className={styles.previewMessage}>
                  {message || "We have launched multi-timeframe pattern detection and automated breakout alerts."}
                </p>

                {link && (
                  <div style={{ marginTop: "4px" }}>
                    <span className={styles.previewLink}>
                      {link} <ExternalLink size={12} />
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={loading || !title.trim() || !message.trim()}
            >
              <Send size={15} />
              {loading ? "Broadcasting..." : "Broadcast Update"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
