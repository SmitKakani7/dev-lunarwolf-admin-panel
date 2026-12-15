"use client";
import React, { useEffect } from "react";
import styles from "./websiteUpdateViewModal.module.scss";
import { X, ExternalLink, Sparkles, AlertCircle, Info, RefreshCw, Wrench, Megaphone, Tag, Clock } from "lucide-react";

export function getUpdateTypeConfig(type = "") {
  const norm = String(type || "").toLowerCase().trim();
  switch (norm) {
    case "new_feature_added":
      return {
        label: "New Feature Added",
        className: styles.typeFeatureAdded,
        icon: Sparkles,
      };
    case "feature_updated":
      return {
        label: "Feature Updated",
        className: styles.typeFeatureUpdated,
        icon: RefreshCw,
      };
    case "new_tool_available":
      return {
        label: "New Tool Available",
        className: styles.typeToolAvailable,
        icon: Wrench,
      };
    case "website_improvements":
      return {
        label: "Website Improvements",
        className: styles.typeImprovements,
        icon: Info,
      };
    case "important_announcements":
      return {
        label: "Important Announcement",
        className: styles.typeAnnouncements,
        icon: Megaphone,
      };
    default:
      return {
        label: norm.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) || "Update",
        className: styles.typeFeatureUpdated,
        icon: Info,
      };
  }
}

export function getPriorityConfig(priority = "normal") {
  const norm = String(priority || "normal").toLowerCase().trim();
  switch (norm) {
    case "critical":
      return { label: "Critical Priority", className: styles.priorityCritical };
    case "high":
      return { label: "High Priority", className: styles.priorityHigh };
    case "low":
      return { label: "Low Priority", className: styles.priorityLow };
    case "normal":
    default:
      return { label: "Normal Priority", className: styles.priorityNormal };
  }
}

export default function WebsiteUpdateViewModal({ data, onClose }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  if (!data) return null;

  const eventType = data.event_type || data.update_type || "website_update";
  const typeConfig = getUpdateTypeConfig(eventType);
  const TypeIcon = typeConfig.icon;
  const priorityConfig = getPriorityConfig(data.priority);
  const version = data.data?.version || data.version;
  const link = data.data?.link || data.link;

  const formattedDate = data.created_at
    ? new Date(data.created_at).toLocaleString("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.accentBar} />

        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <TypeIcon size={20} color="var(--primary-hover)" />
            <h3>Website Update Details</h3>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className={styles.modalBody}>
          {/* Badge Row */}
          <div className={styles.badgeRow}>
            <span className={`${styles.typeBadge} ${typeConfig.className}`}>
              <TypeIcon size={12} />
              {typeConfig.label}
            </span>

            <span className={`${styles.priorityBadge} ${priorityConfig.className}`}>
              {priorityConfig.label}
            </span>

            {version && (
              <span className={styles.versionBadge}>
                <Tag size={11} />
                {version}
              </span>
            )}
          </div>

          {/* Title */}
          <h2 className={styles.updateTitle}>{data.title}</h2>

          {/* Message text */}
          <div className={styles.messageSection}>
            <span className={styles.messageLabel}>Announcement Message</span>
            <p className={styles.messageText}>{data.message || "No message content."}</p>
          </div>

          {/* Link destination if present */}
          {link && (
            <div className={styles.linkSection}>
              <span className={styles.messageLabel}>Destination Link</span>
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.linkBtn}
              >
                <span>{link}</span>
                <ExternalLink size={14} />
              </a>
            </div>
          )}

          {/* Meta Details Grid */}
          <div className={styles.metaGrid}>
            <div className={styles.metaItem}>
              <span className={styles.metaKey}>Notification ID</span>
              <span className={styles.metaVal}>{data.id || "—"}</span>
            </div>
            <div className={styles.metaItem}>
              <span className={styles.metaKey}>Category</span>
              <span className={styles.metaVal}>{data.category || "website_updates"}</span>
            </div>
            <div className={styles.metaItem}>
              <span className={styles.metaKey}>Target Audience</span>
              <span className={styles.metaVal} style={{ color: "#34d399" }}>
                ● Global Broadcast (All Users)
              </span>
            </div>
            <div className={styles.metaItem}>
              <span className={styles.metaKey}>Broadcast Date</span>
              <span className={styles.metaVal}>{formattedDate}</span>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className={styles.modalFooter}>
          <button type="button" className={styles.closeActionBtn} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
