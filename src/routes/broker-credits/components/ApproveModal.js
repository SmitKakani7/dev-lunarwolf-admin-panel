"use client";
import React, { useState, useEffect } from "react";
import styles from "../brokerCredits.module.scss";
import {
  X,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Clock,
  XCircle,
  Loader2,
} from "lucide-react";
import { formatRequestDate, getUserDisplay } from "./CreditRequestsTable";

export default function ApproveModal({
  isOpen,
  request,
  depositThreshold = null,
  submitting = false,
  onClose,
  onSubmit,
  onSwitchToReject,
}) {
  const typeKey = (request?.request_type || "").toLowerCase();
  const isAccountStep = typeKey === "welcome" || typeKey === "link";
  const isDeposit = typeKey === "deposit";
  const isLot = typeKey === "lot";

  const [accountNumber, setAccountNumber] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [lotCount, setLotCount] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [conflictError, setConflictError] = useState("");

  useEffect(() => {
    if (isOpen && request) {
      setAccountNumber(
        request.account_number ||
          request.admin_context?.linked_account_number ||
          ""
      );
      setDepositAmount("");
      setLotCount("");
      setFieldError("");
      setConflictError("");
    }
  }, [isOpen, request]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen && !submitting) onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen || !request) return null;

  const { fullName, email } = getUserDisplay(request);
  const ctx = request.admin_context || {};
  const welcomeFrom = Array.isArray(ctx.welcome_received_from)
    ? ctx.welcome_received_from.filter(Boolean)
    : [];
  const lotWindowFrom = ctx.lot_window?.from || request.lots_from || null;
  const lotWindowTo = ctx.lot_window?.to || "now";
  const formattedLotFrom = lotWindowFrom
    ? formatRequestDate(lotWindowFrom)
    : "the link date";

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFieldError("");
    setConflictError("");

    let payload = {};

    if (isAccountStep) {
      const trimmed = accountNumber.trim();
      if (!trimmed) {
        setFieldError("Please provide the verified account number.");
        return;
      }
      payload = { account_number: trimmed };
    } else if (isDeposit) {
      const num = Number(depositAmount);
      if (depositAmount === "" || Number.isNaN(num) || num <= 0) {
        setFieldError("Please enter a valid deposit amount (> 0).");
        return;
      }
      if (
        depositThreshold !== null &&
        depositThreshold !== undefined &&
        !Number.isNaN(Number(depositThreshold)) &&
        num < Number(depositThreshold)
      ) {
        setFieldError(
          `Deposit amount ($${num.toFixed(2)}) is below the required minimum threshold of $${Number(depositThreshold).toFixed(2)}.`
        );
        return;
      }
      payload = { deposit_amount: num };
    } else if (isLot) {
      const num = Number(lotCount);
      if (lotCount === "" || Number.isNaN(num) || num <= 0) {
        setFieldError("Please provide a valid lot count (> 0).");
        return;
      }
      payload = { lot_count: num };
    }

    const result = await onSubmit(request.id, payload);
    if (!result) return;

    if (result.success || result.shouldClose) {
      onClose();
      return;
    }

    if (result.showRejectShortcut) {
      setConflictError(
        result.errorDetail ||
          "This request cannot be approved due to a conflict. Please reject it."
      );
      return;
    }

    if (result.errorDetail) {
      setFieldError(result.errorDetail);
    }
  };

  const titleByType = {
    welcome: "Approve Welcome Credit & Link",
    link: "Approve Account Link",
    deposit: "Approve Deposit Credit",
    lot: "Approve Lot Credits",
  };

  return (
    <div
      className={styles.modalOverlay}
      onClick={() => !submitting && onClose()}
    >
      <div
        className={styles.modalContent}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Approve Broker Credit Request"
      >
        {/* Header */}
        <div className={styles.modalHeader}>
          <div>
            <h3>
              <CheckCircle2 size={18} color="var(--success)" />
              <span>{titleByType[typeKey] || "Approve Request"}</span>
            </h3>
            <p>
              Verify details in the {request.broker_name} broker portal before
              confirming approval.
            </p>
          </div>
          <button
            type="button"
            className={styles.drawerCloseBtn}
            onClick={onClose}
            disabled={submitting}
            title="Close"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} noValidate>
          <div className={styles.modalBody}>
            {/* Summary Strip */}
            <div className={styles.summaryStrip}>
              <div className={styles.summaryItem}>
                <span>User</span>
                <strong>{fullName}</strong>
              </div>
              <div className={styles.summaryItem}>
                <span>Email</span>
                <strong>{email}</strong>
              </div>
              <div className={styles.summaryItem}>
                <span>Broker</span>
                <strong>{request.broker_name || "—"}</strong>
              </div>
              <div className={styles.summaryItem}>
                <span>Type</span>
                <strong>
                  <span
                    className={`${styles.typeBadge} ${styles[typeKey] || ""}`}
                  >
                    {request.request_type}
                  </span>
                </strong>
              </div>
            </div>

            {/* 409 Conflict Banner with Reject Shortcut */}
            {conflictError && (
              <div className={styles.conflictBanner} role="alert">
                <div className={styles.conflictBannerTop}>
                  <AlertTriangle
                    size={18}
                    color="#fbbf24"
                    style={{ flexShrink: 0, marginTop: 1 }}
                  />
                  <span>{conflictError}</span>
                </div>
                {onSwitchToReject && (
                  <div className={styles.conflictActions}>
                    <button
                      type="button"
                      className={styles.btnDanger}
                      style={{ height: 34, padding: "0 14px", fontSize: 12.5 }}
                      onClick={() => onSwitchToReject(request)}
                    >
                      <XCircle size={14} />
                      <span>Reject This Request</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Welcome already received informational notice */}
            {typeKey === "welcome" && welcomeFrom.length > 0 && (
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 8,
                  padding: "10px 12px",
                  borderRadius: 9,
                  background: "rgba(59, 130, 246, 0.1)",
                  border: "1px solid rgba(59, 130, 246, 0.28)",
                  color: "#bfdbfe",
                  fontSize: 12.5,
                  lineHeight: 1.45,
                }}
              >
                <AlertTriangle
                  size={15}
                  color="#60a5fa"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <span>
                  Welcome credits were already awarded via{" "}
                  <strong>{welcomeFrom.join(", ")}</strong>. Approving will link
                  this account with <strong>0 welcome credits</strong>.
                </span>
              </div>
            )}

            {/* Lot Window Highlight Box */}
            {isLot && (
              <div className={styles.lotWindowBox}>
                <Clock size={17} className={styles.lotWindowIcon} />
                <div>
                  <p className={styles.lotWindowTitle}>Lot Counting Period</p>
                  <p className={styles.lotWindowText}>
                    Count trades closed between{" "}
                    <strong>{formattedLotFrom}</strong> and{" "}
                    <strong>
                      {lotWindowTo === "now"
                        ? "now"
                        : formatRequestDate(lotWindowTo)}
                    </strong>
                    .
                  </p>
                </div>
              </div>
            )}

            {/* Dynamic Field: Welcome / Link */}
            {isAccountStep && (
              <div className={styles.formGroup}>
                <label
                  htmlFor="approve-account-number"
                  className={styles.formLabel}
                >
                  Verified Account Number <span className={styles.reqStar}>*</span>
                </label>
                <input
                  id="approve-account-number"
                  type="text"
                  className={`${styles.formInput} ${
                    fieldError ? styles.inputError : ""
                  }`}
                  placeholder="e.g. 778899"
                  value={accountNumber}
                  onChange={(e) => {
                    setAccountNumber(e.target.value);
                    if (fieldError) setFieldError("");
                  }}
                  disabled={submitting}
                  autoFocus
                />
                <p className={styles.formHelp}>
                  Verify this account exists in the broker portal under the
                  user&apos;s email.
                </p>
                {fieldError && (
                  <div className={styles.formError} role="alert">
                    <AlertCircle
                      size={15}
                      style={{ flexShrink: 0, marginTop: 1 }}
                    />
                    <span>{fieldError}</span>
                  </div>
                )}
              </div>
            )}

            {/* Dynamic Field: Deposit */}
            {isDeposit && (
              <div className={styles.formGroup}>
                <label
                  htmlFor="approve-deposit-amount"
                  className={styles.formLabel}
                >
                  Verified Net Deposit ($) <span className={styles.reqStar}>*</span>
                </label>
                <input
                  id="approve-deposit-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  className={`${styles.formInput} ${
                    fieldError ? styles.inputError : ""
                  }`}
                  placeholder="e.g. 350"
                  value={depositAmount}
                  onChange={(e) => {
                    setDepositAmount(e.target.value);
                    if (fieldError) setFieldError("");
                  }}
                  disabled={submitting}
                  autoFocus
                />
                <p className={styles.formHelp}>
                  {depositThreshold !== null && depositThreshold !== undefined
                    ? `Enter the verified net deposit. Minimum $${depositThreshold}.`
                    : "Enter the verified net deposit."}
                </p>
                {fieldError && (
                  <div className={styles.formError} role="alert">
                    <AlertCircle
                      size={15}
                      style={{ flexShrink: 0, marginTop: 1 }}
                    />
                    <span>{fieldError}</span>
                  </div>
                )}
              </div>
            )}

            {/* Dynamic Field: Lot */}
            {isLot && (
              <div className={styles.formGroup}>
                <label htmlFor="approve-lot-count" className={styles.formLabel}>
                  Verified Closed Lots <span className={styles.reqStar}>*</span>
                </label>
                <input
                  id="approve-lot-count"
                  type="number"
                  step="0.01"
                  min="0"
                  className={`${styles.formInput} ${
                    fieldError ? styles.inputError : ""
                  }`}
                  placeholder="e.g. 2.5"
                  value={lotCount}
                  onChange={(e) => {
                    setLotCount(e.target.value);
                    if (fieldError) setFieldError("");
                  }}
                  disabled={submitting}
                  autoFocus
                />
                <p className={styles.formHelp}>
                  Enter lots{" "}
                  <strong>
                    closed between {formattedLotFrom} and{" "}
                    {lotWindowTo === "now"
                      ? "now"
                      : formatRequestDate(lotWindowTo)}
                  </strong>
                  . Not the account&apos;s total.
                </p>
                {fieldError && (
                  <div className={styles.formError} role="alert">
                    <AlertCircle
                      size={15}
                      style={{ flexShrink: 0, marginTop: 1 }}
                    />
                    <span>{fieldError}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.btnPrimary}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={15} className={styles.spin} />
                  <span>Approving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={15} />
                  <span>Confirm Approval</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
