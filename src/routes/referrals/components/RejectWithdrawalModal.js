"use client";
import React, { useState } from "react";
import styles from "../referrals.module.scss";
import { X, AlertTriangle, User, DollarSign, Wallet, RotateCcw } from "lucide-react";

export default function RejectWithdrawalModal({
  isOpen,
  onClose,
  withdrawal,
  onConfirm,
  isLoading = false,
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  if (!isOpen || !withdrawal) return null;

  const user = withdrawal.users || withdrawal.user || withdrawal.affiliate || {};
  const userEmail = withdrawal.affiliate_email || withdrawal.email || user.email || "";
  const userName =
    `${user.first_name || ""} ${user.last_name || ""}`.trim() ||
    withdrawal.affiliate_name ||
    withdrawal.name ||
    userEmail ||
    "Affiliate User";
  const amount = Number(withdrawal.amount || withdrawal.usd_amount || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const currency = withdrawal.currency || "USDT";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError("Please provide a reason for rejecting this withdrawal request.");
      return;
    }
    setError("");
    onConfirm(withdrawal.id || withdrawal._id, { reason: reason.trim() });
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div className={styles.modalHeaderTitle}>
            <div className={styles.rejectIconWrap}>
              <AlertTriangle size={20} />
            </div>
            <div>
              <h3>Reject Withdrawal Request</h3>
              <p>Locked balance will be automatically refunded back to the user</p>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Notice Box */}
        <div className={styles.refundNoticeBox}>
          <RotateCcw size={16} />
          <span>
            Rejecting this request will immediately refund <strong>${amount} {currency}</strong> back to <strong>{userName}</strong>&apos;s available affiliate balance.
          </span>
        </div>

        {/* Withdrawal Details */}
        <div className={styles.withdrawalSummaryCard}>
          <div className={styles.summaryRow}>
            <span className={styles.summaryLabel}>
              <User size={14} /> Affiliate User
            </span>
            <div className={styles.summaryUserVal}>
              <strong>{userName}</strong>
              {user.email && <span>{user.email}</span>}
            </div>
          </div>

          <div className={styles.summaryRow}>
            <span className={styles.summaryLabel}>
              <DollarSign size={14} /> Refund Amount
            </span>
            <span className={styles.summaryAmount}>
              ${amount} <small>{currency}</small>
            </span>
          </div>
        </div>

        {/* Form with Reason Textarea */}
        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label className={styles.fieldLabel}>
              Rejection Reason *
            </label>
            <textarea
              className={`${styles.textareaField} ${error ? styles.inputError : ""}`}
              placeholder="e.g. Invalid or unsupported wallet address specified. Please provide a valid TRC-20 address."
              rows={4}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError("");
              }}
              autoFocus
            />
            {error ? (
              <span className={styles.errorText}>{error}</span>
            ) : (
              <span className={styles.helperText}>
                This reason will be recorded and displayed to the affiliate member.
              </span>
            )}
          </div>

          {/* Modal Actions */}
          <div className={styles.modalActions}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.rejectSubmitBtn}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className={styles.btnSpinner} />
                  <span>Rejecting Request...</span>
                </>
              ) : (
                <>
                  <AlertTriangle size={16} />
                  <span>Reject & Refund Balance</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
