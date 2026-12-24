"use client";
import React, { useState, useEffect } from "react";
import styles from "../brokerCredits.module.scss";
import { X, XCircle, AlertCircle, Loader2 } from "lucide-react";
import { getUserDisplay } from "./CreditRequestsTable";

export default function RejectModal({
  isOpen,
  request,
  submitting = false,
  onClose,
  onSubmit,
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setReason("");
      setError("");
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
  const typeKey = (request.request_type || "").toLowerCase();

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError("A rejection reason is required. The user will see it.");
      return;
    }

    setError("");
    const result = await onSubmit(request.id, trimmed);
    if (!result) return;

    if (result.success || result.shouldClose) {
      onClose();
      return;
    }

    if (result.errorDetail) {
      setError(result.errorDetail);
    }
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
        aria-label="Reject Broker Credit Request"
      >
        <div className={styles.modalHeader}>
          <div>
            <h3>
              <XCircle size={18} color="#fb7185" />
              <span>Reject Credit Request</span>
            </h3>
            <p>
              Provide a clear reason. This message is sent directly to the
              user&apos;s notification center.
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

        <form onSubmit={handleFormSubmit}>
          <div className={styles.modalBody}>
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

            <div className={styles.formGroup}>
              <label htmlFor="reject-reason-input" className={styles.formLabel}>
                Rejection Reason <span className={styles.reqStar}>*</span>
              </label>
              <textarea
                id="reject-reason-input"
                className={`${styles.formTextarea} ${
                  error ? styles.inputError : ""
                }`}
                placeholder="e.g. Account not found under this email in Tickmill portal"
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (error) setError("");
                }}
                disabled={submitting}
                autoFocus
              />
              <p className={styles.formHelp}>
                The user can view this reason and submit a new request once the
                issue is resolved.
              </p>
              {error && (
                <div className={styles.formError} role="alert">
                  <AlertCircle
                    size={15}
                    style={{ flexShrink: 0, marginTop: 1 }}
                  />
                  <span>{error}</span>
                </div>
              )}
            </div>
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
              className={styles.btnDanger}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={15} className={styles.spin} />
                  <span>Rejecting...</span>
                </>
              ) : (
                <>
                  <XCircle size={15} />
                  <span>Confirm Rejection</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
