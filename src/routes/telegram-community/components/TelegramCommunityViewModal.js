"use client";
import React from "react";
import { X, ExternalLink, Edit, Calendar, Clock } from "lucide-react";
import { PlatformIcon } from "./platformIcon";
import styles from "../telegramCommunity.module.scss";

function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function TelegramCommunityViewModal({ community, onClose, onEdit }) {
  if (!community) return null;

  const isActive = community.is_active !== false;
  const hasFeatures = Array.isArray(community.features) && community.features.length > 0;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div
        className={styles.modalCard}
        style={{ maxWidth: 560, width: "100%" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.modalHeader}>
          <div>
            <h2 className={styles.modalTitle}>Community Card Preview</h2>
            <p className={styles.modalSubtitle}>
              Preview how this card displays on the landing page
            </p>
          </div>
          <button type="button" className={styles.btnClose} onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className={styles.modalBody}>
          <div className={styles.communityCard} style={{ margin: 0 }}>
            <div>
              <div className={styles.cardHeader}>
                <div className={styles.logoWrapper}>
                  <PlatformIcon platform={community.platform} size={22} />
                </div>

                <div className={styles.titleArea}>
                  <h3 className={styles.communityName}>{community.title}</h3>
                  <p className={styles.communitySubtitle}>{community.platform}</p>
                </div>

                <span className={`${styles.statusBadge} ${isActive ? styles.active : styles.inactive}`}>
                  {isActive ? "Active" : "Hidden"}
                </span>
              </div>

              {community.description && (
                <p
                  className={styles.cardDescription}
                  style={{ WebkitLineClamp: "unset", whiteSpace: "pre-line" }}
                >
                  {community.description}
                </p>
              )}

              {hasFeatures && (
                <div className={styles.sectionBlock}>
                  <h4>FEATURES</h4>
                  <ul className={styles.featuresList}>
                    {community.features.map((feat, idx) => (
                      <li key={idx} style={{ whiteSpace: "normal" }}>
                        {feat}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {community.link && (
                <div style={{ marginTop: 16 }}>
                  <a
                    href={community.link}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.btnPrimary}
                    style={{ width: "100%", justifyContent: "center" }}
                  >
                    Join Our Community <ExternalLink size={14} />
                  </a>
                  <div className={styles.inviteBox}>
                    <span>{community.link}</span>
                  </div>
                </div>
              )}

              <div className={styles.previewMetaRow} style={{ marginTop: 14, marginBottom: 0 }}>
                <span className={styles.metaPill}>
                  <Calendar size={12} /> Created: {formatDateTime(community.created_at)}
                </span>
                <span className={styles.metaPill}>
                  <Clock size={12} /> Updated: {formatDateTime(community.updated_at)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.modalFooter}>
          {onEdit && (
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => {
                onClose();
                onEdit(community);
              }}
            >
              <Edit size={14} /> Edit
            </button>
          )}
          <button type="button" className={styles.btnPrimary} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
