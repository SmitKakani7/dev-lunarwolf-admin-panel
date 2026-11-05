"use client";

import React from "react";
import styles from "../referralPlanAddons.module.scss";
import { AlertTriangle, Trash2, X, Loader2 } from "lucide-react";

export default function DeleteConfirmModal({
  isOpen,
  onClose,
  targetItem,
  targetUser,
  onConfirm,
  isLoading = false,
  tiers = [],
}) {
  if (!isOpen || !targetItem) return null;

  const userName = targetUser
    ? `${targetUser.first_name || ""} ${targetUser.last_name || ""}`.trim() || targetUser.email
    : null;

  const fallbackTiers = [
    { key: "basic", rawName: "Starter" },
    { key: "standard", rawName: "Growth" },
    { key: "premium", rawName: "Pro" },
  ];

  const activeTiers = Array.isArray(tiers) && tiers.length > 0 ? tiers : fallbackTiers;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.modalHeaderTitle}>
            <div className={`${styles.modalHeaderIcon} ${styles.dangerIcon}`}>
              <AlertTriangle size={20} />
            </div>
            <div>
              <h3>Delete Plan Add-on Credits</h3>
              <p>This action is irreversible and will remove configured bonus credits.</p>
            </div>
          </div>
          <button
            type="button"
            className={styles.modalCloseBtn}
            onClick={onClose}
            disabled={isLoading}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className={styles.deleteModalBody}>
          <p className={styles.deleteWarningText}>
            Are you sure you want to permanently delete referral plan add-on credits for:
          </p>

          <div className={styles.deleteTargetCard}>
            <div className={styles.deleteUserHeader}>
              <div className={styles.avatar}>
                {(userName?.[0] || targetItem.user_id?.[0] || "U").toUpperCase()}
              </div>
              <div className={styles.deleteUserInfo}>
                <span className={styles.deleteUserName}>{userName || "User"}</span>
                {targetUser?.email && (
                  <span className={styles.deleteUserEmail}>{targetUser.email}</span>
                )}
                
              </div>
            </div>

            <div className={styles.deleteAddonsSummary}>
              {activeTiers.map((tier) => {
                const credits =
                  targetItem.plan_addons?.[tier.key] ??
                  (tier.id ? targetItem.plan_addons?.[tier.id] : undefined) ??
                  (tier.rawName ? targetItem.plan_addons?.[tier.rawName.toLowerCase()] : undefined) ??
                  0;
                return (
                  <div key={tier.key} className={styles.summaryPill}>
                    <span>{tier.rawName || tier.key}:</span>{" "}
                    <strong>{Number(credits).toLocaleString()} credits</strong>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className={styles.modalActions}>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </button>
          <button
            type="button"
            className={styles.btnDanger}
            onClick={() => onConfirm(targetItem.user_id)}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 size={16} className={styles.spin} />
                <span>Deleting...</span>
              </>
            ) : (
              <>
                <Trash2 size={15} />
                <span>Confirm Delete</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
