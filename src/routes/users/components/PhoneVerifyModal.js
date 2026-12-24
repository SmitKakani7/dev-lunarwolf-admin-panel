"use client";
import React from "react";
import styles from "../users.module.scss";
import actionStyles from "@/components/button/actions.module.scss";
import { Loader2 } from "lucide-react";

export default function PhoneVerifyModal({ user, onClose, onConfirm, isLoading }) {
  const isCurrentlyVerified = !!user?.is_phone_verified;
  const action = isCurrentlyVerified ? "Unverify Mobile Number" : "Verify Mobile Number";
  const confirmColor = isCurrentlyVerified ? "var(--danger)" : "var(--success)";
  const iconBg = isCurrentlyVerified ? "rgba(var(--danger-rgb), 0.14)" : "rgba(var(--success-rgb), 0.14)";

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.emailVerifyModal} onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className={styles.evHeader}>
          <div className={styles.evHeaderLeft}>
            <div className={styles.evIconCircle} style={{ background: iconBg, color: confirmColor }}>
              {isCurrentlyVerified ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
              )}
            </div>
            <div>
              <h3 className={styles.evTitle}>{action}</h3>
              <p className={styles.evSubtitle}>Mobile number verification status</p>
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
              <span className={styles.evUserEmail}>{user?.phone_number || user?.email || "—"}</span>
            </div>
            <div
              className={styles.evStatusBadge}
              style={{
                background: isCurrentlyVerified ? "rgba(var(--success-rgb), 0.14)" : "rgba(var(--warning-rgb), 0.14)",
                color: isCurrentlyVerified ? "var(--success)" : "var(--warning)",
              }}
            >
              {isCurrentlyVerified ? "✓ Verified" : "✗ Not Verified"}
            </div>
          </div>

          {/* Message */}
          <div className={styles.evMessage}>
            {isCurrentlyVerified ? (
              <p>
                Are you sure you want to mark this mobile number as <strong style={{ color: confirmColor }}>unverified</strong>? The user will lose their verified mobile status in the platform.
              </p>
            ) : (
              <p>
                Are you sure you want to mark this mobile number as <strong style={{ color: confirmColor }}>verified</strong>? This will manually confirm the user's mobile number in the platform.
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
            className={`${styles.evConfirmBtn} ${isCurrentlyVerified ? actionStyles.danger : actionStyles.success}`}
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
