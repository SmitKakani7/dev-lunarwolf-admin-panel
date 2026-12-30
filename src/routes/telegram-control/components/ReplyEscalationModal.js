"use client";

import React, { useState, useEffect } from "react";
import { Send, AlertCircle } from "lucide-react";
import ModalHeader from "@/components/modalHeader";
import { formatSourceType } from "../utils";
import styles from "../telegramControl.module.scss";

const MIN_LEN = 1;
const MAX_LEN = 4000;

export default function ReplyEscalationModal({
  escalation,
  sending = false,
  apiError = "",
  onSubmit,
  onClose,
}) {
  const [replyText, setReplyText] = useState("");
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !sending) onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sending, onClose]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (trimmed.length < MIN_LEN) {
      setValidationError("Reply text is required.");
      return;
    }
    if (trimmed.length > MAX_LEN) {
      setValidationError(`Reply cannot exceed ${MAX_LEN} characters.`);
      return;
    }
    setValidationError("");
    onSubmit?.(trimmed);
  };

  const senderLabel = escalation?.sender_username
    ? `@${escalation.sender_username}`
    : escalation?.sender_email ||
      (escalation?.sender_telegram_id ? `TG ID: ${escalation.sender_telegram_id}` : "User");

  return (
    <div
      className={styles.modalOverlay}
      onClick={() => {
        if (!sending) onClose?.();
      }}
    >
      <div
        className={`${styles.modalDialog} ${styles.modalDialogWide}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Reply to Escalation"
      >
        <ModalHeader
          title={`Reply — ${escalation?.ticket_code || senderLabel}`}
          icon={<Send size={17} color="var(--primary)" />}
          onClose={() => {
            if (!sending) onClose?.();
          }}
        />

        <form onSubmit={handleSubmit}>
          <div className={styles.modalBody}>
            {apiError && (
              <div className={styles.errorBanner} style={{ marginBottom: 0 }}>
                <AlertCircle size={16} />
                <span>{apiError}</span>
              </div>
            )}

            <div className={styles.escalationMeta}>
              <span className={`${styles.badge} ${styles.badgePrimary}`}>
                {formatSourceType(escalation?.source_type)}
              </span>
              {escalation?.channel_slug && (
                <span className={`${styles.badge} ${styles.badgeNeutral} ${styles.mono}`}>
                  {escalation.channel_slug}
                </span>
              )}
              <span className={styles.userSecondary}>Recipient: {senderLabel}</span>
            </div>

            {escalation?.question_text && (
              <div className={styles.qaBlock}>
                <strong>User Question</strong>
                {escalation.question_text}
              </div>
            )}

            <div className={styles.field}>
              <label htmlFor="tg-escalation-reply">Admin Reply (Plain text, 1-4000 chars) *</label>
              <textarea
                id="tg-escalation-reply"
                className={styles.textareaInput}
                style={{ minHeight: 140 }}
                maxLength={MAX_LEN}
                placeholder="Write a clear plain-text reply to send to the user on Telegram..."
                value={replyText}
                disabled={sending}
                onChange={(e) => {
                  setReplyText(e.target.value);
                  if (validationError) setValidationError("");
                }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                {validationError ? (
                  <span className={styles.fieldError}>{validationError}</span>
                ) : (
                  <span className={styles.fieldHint}>
                    Sent as a plain text DM with no emojis.
                  </span>
                )}
                <span className={styles.fieldHint}>
                  {replyText.trim().length} / {MAX_LEN}
                </span>
              </div>
            </div>
          </div>

          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={onClose}
              disabled={sending}
            >
              Cancel
            </button>
            <button type="submit" className={styles.primaryBtn} disabled={sending}>
              <Send size={14} />
              {sending ? "Sending..." : "Send Reply"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
