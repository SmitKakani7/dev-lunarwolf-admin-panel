"use client";
import React from "react";
import styles from "../users.module.scss";
import { Loader2 } from "lucide-react";

export default function EmailVerifyModal({ user, onClose, onConfirm, isLoading }) {
  const isCurrentlyVerified = !!user?.is_email_verified;
  const action = isCurrentlyVerified ? "Unverify Email" : "Verify Email";
  const confirmColor = isCurrentlyVerified ? "#dc2626" : "#16a34a";
  const confirmHover = isCurrentlyVerified ? "#b91c1c" : "#15803d";
  const iconBg = isCurrentlyVerified ? "#fef2f2" : "#f0fdf4";
  const iconColor = isCurrentlyVerified ? "#dc2626" : "#16a34a";

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.emailVerifyModal} onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className={styles.evHeader}>
          <div className={styles.evHeaderLeft}>
            <div className={styles.evIconCircle} style={{ background: iconBg, color: iconColor }}>
              {isCurrentlyVerified ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 13V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7" />
                  <path d="M12 19l-7-7 7-7" style={{ display: "none" }} />
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </div>
            <div>
              <h3 className={styles.evTitle}>{action}</h3>
              <p className={styles.evSubtitle}>Email verification status</p>
            </div>
          </div>
          <button className={styles.evClose} onClick={onClose} type="button">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Divider */}
        <div className={styles.evDivider} />

        {/* Body */}
        <div className={styles.evBody}>

          {/* User card */}
          <div className={styles.evUserCard}>
            <div className={styles.evAvatar}>
              {(user?.first_name?.[0] || "U").toUpperCase()}
            </div>
            <div className={styles.evUserInfo}>
              <span className={styles.evUserName}>{user?.first_name} {user?.last_name}</span>
              <span className={styles.evUserEmail}>{user?.email}</span>
            </div>
            <div
              className={styles.evStatusBadge}
              style={{
                background: isCurrentlyVerified ? "#dcfce7" : "#fef9c3",
                color: isCurrentlyVerified ? "#166534" : "#854d0e",
              }}
            >
              {isCurrentlyVerified ? "✓ Verified" : "✗ Not Verified"}
            </div>
          </div>

          {/* Message */}
          <div className={styles.evMessage}>
            {isCurrentlyVerified ? (
              <p>
                Are you sure you want to mark this email as <strong style={{ color: confirmColor }}>unverified</strong>? The user will lose their verified email status in the platform.
              </p>
            ) : (
              <p>
                Are you sure you want to mark this email as <strong style={{ color: confirmColor }}>verified</strong>? This will manually confirm the user's email address in the platform.
              </p>
            )}
          </div>

        </div>

        {/* Divider */}
        <div className={styles.evDivider} />

        {/* Footer Buttons */}
        <div className={styles.evFooter}>
          <button
            type="button"
            className={styles.evCancelBtn}
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </button>
          <button
            type="button"
            className={styles.evConfirmBtn}
            style={{ "--confirm-color": confirmColor, "--confirm-hover": confirmHover }}
            onClick={onConfirm}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 size={16} className={styles.evSpinner} />
                <span>Updating...</span>
              </>
            ) : (
              action
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
