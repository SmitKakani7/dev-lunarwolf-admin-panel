"use client";
import React from "react";
import { Edit, Trash2, ExternalLink, Eye, Loader2, Users } from "lucide-react";
import { PlatformIcon } from "./platformIcon";
import styles from "../telegramCommunity.module.scss";

function formatShortDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function TelegramCommunitiesGrid({
  loading = false,
  communities,
  togglingId = null,
  onView,
  onEdit,
  onDelete,
  onOpenCreate,
  onToggleActive,
  hasActiveFilters,
}) {
  if (loading) {
    return (
      <div className={styles.emptyState}>
        <Loader2 size={24} className={styles.spin} />
        <p>Loading communities...</p>
      </div>
    );
  }

  if (communities.length === 0) {
    return (
      <div className={styles.emptyState}>
        <Users size={32} style={{ color: "var(--text-muted)" }} />
        <p>
          {hasActiveFilters
            ? "No communities found matching your filters."
            : "No communities added yet. Click \"Add Community\" to create your first card."}
        </p>
        {!hasActiveFilters && (
          <button
            type="button"
            className={styles.btnPrimary}
            style={{ marginTop: 14 }}
            onClick={onOpenCreate}
          >
            Add Community
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={styles.cardsGrid}>
      {communities.map((community) => {
        const hasFeatures = Array.isArray(community.features) && community.features.length > 0;
        const isActive = community.is_active !== false;

        return (
          <div
            key={community.id}
            className={`${styles.communityCard} ${!isActive ? styles.inactiveCard : ""}`}
          >
            <div>
              {/* Card Header */}
              <div className={styles.cardHeader}>
                <div className={styles.logoWrapper}>
                  <PlatformIcon platform={community.platform} size={22} />
                </div>

                <div className={styles.titleArea}>
                  <h3 className={styles.communityName}>{community.title}</h3>
                  <p className={styles.communitySubtitle}>{community.platform}</p>
                </div>

                {/* Status Toggle Switch */}
                <div className={styles.cardStatusWrap}>
                  <label
                    className={styles.switchLabel}
                    title={
                      isActive
                        ? "Card is Active (Click to Hide from Landing Page)"
                        : "Card is Hidden (Click to Show on Landing Page)"
                    }
                  >
                    <input
                      type="checkbox"
                      checked={isActive}
                      disabled={togglingId === community.id}
                      onChange={() => onToggleActive && onToggleActive(community)}
                    />
                    <span className={styles.slider} />
                  </label>
                  <span className={`${styles.statusBadge} ${isActive ? styles.active : styles.inactive}`}>
                    {togglingId === community.id ? "..." : isActive ? "Active" : "Hidden"}
                  </span>
                </div>
              </div>

              {/* Description (supports \n\n paragraphs) */}
              {community.description && (
                <p className={styles.cardDescription}>{community.description}</p>
              )}

              {/* Features (hidden when empty list per API spec) */}
              {hasFeatures && (
                <div className={styles.sectionBlock}>
                  <h4>FEATURES</h4>
                  <ul className={styles.featuresList}>
                    {community.features.map((feat, idx) => (
                      <li key={idx}>{feat}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Card Footer */}
            <div className={styles.cardFooter}>
              <div className={styles.footerMeta}>
                <span>{community.platform}</span>
                {community.created_at && <span>• {formatShortDate(community.created_at)}</span>}
                <span>
                  • ID: <code className={styles.idCode}>{String(community.id).slice(0, 8)}</code>
                </span>
              </div>

              <div className={styles.actionBtns}>
                {community.link && (
                  <a
                    href={community.link}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.btnIcon}
                    title="Join Our Community"
                  >
                    <ExternalLink size={14} />
                  </a>
                )}

                <button
                  type="button"
                  className={styles.btnIcon}
                  onClick={() => onView(community)}
                  title="Preview Community Card"
                >
                  <Eye size={14} />
                </button>

                <button
                  type="button"
                  className={styles.btnIcon}
                  onClick={() => onEdit(community)}
                  title="Edit Community"
                >
                  <Edit size={14} />
                </button>

                <button
                  type="button"
                  className={`${styles.btnIcon} ${styles.danger}`}
                  onClick={() => onDelete(community)}
                  title="Delete Community"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
