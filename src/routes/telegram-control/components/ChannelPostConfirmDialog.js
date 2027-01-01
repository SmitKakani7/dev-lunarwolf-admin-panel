"use client";

import React, { useRef } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Send, AlertTriangle, X, AlertCircle } from "lucide-react";
import styles from "../telegramControl.module.scss";

export function ChannelPostConfirmDialog({
  open,
  channelName,
  templateLabel,
  message,
  submitting = false,
  error = "",
  onConfirm,
  onClose,
  returnFocusRef,
}) {
  const dialogRef = useRef(null);

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen && !submitting) {
      onClose?.();
    }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={styles.modalOverlay} />
        <DialogPrimitive.Content
          ref={dialogRef}
          className={`${styles.radixDialogContent} ${styles.radixDialogWide}`}
          tabIndex={-1}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            dialogRef.current?.focus();
          }}
          onCloseAutoFocus={(e) => {
            if (returnFocusRef?.current) {
              e.preventDefault();
              returnFocusRef.current.focus();
            }
          }}
          onEscapeKeyDown={(e) => {
            if (submitting) e.preventDefault();
          }}
          onInteractOutside={(e) => {
            if (submitting) e.preventDefault();
          }}
        >
          <div className={styles.dialogHeader}>
            <div className={styles.dialogTitleRow}>
              <span className={styles.dialogIconWrap}>
                <Send size={17} color="var(--primary)" />
              </span>
              <div>
                <DialogPrimitive.Title className={styles.dialogTitle}>
                  Review Channel Post
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className={styles.dialogSubtitle}>
                  Confirm the destination channel and exact plain-text message before posting.
                </DialogPrimitive.Description>
              </div>
            </div>
            <button
              type="button"
              className={styles.channelModalClose}
              onClick={() => !submitting && onClose?.()}
              disabled={submitting}
              aria-label="Close dialog"
            >
              <X size={16} />
            </button>
          </div>

          <div className={styles.modalBody}>
            {error && (
              <div className={styles.errorBanner} role="alert" style={{ marginBottom: 0 }}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className={styles.reviewMetaGrid}>
              <div className={styles.healthItem}>
                <span className={styles.healthLabel}>Community Channel</span>
                <span className={styles.healthValue}>{channelName || "—"}</span>
              </div>
              {templateLabel && (
                <div className={styles.healthItem}>
                  <span className={styles.healthLabel}>Template</span>
                  <span className={styles.healthValue}>{templateLabel}</span>
                </div>
              )}
            </div>

            <div className={styles.field}>
              <span className={styles.previewLabel}>Message Preview (Plain Text)</span>
              <pre className={styles.plainTextPreview}>{message}</pre>
            </div>
          </div>

          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={onConfirm}
              disabled={submitting}
              aria-busy={submitting}
            >
              <Send size={14} />
              {submitting ? "Posting to channel..." : "Post to Telegram Channel"}
            </button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function ReplaceDraftDialog({
  open,
  targetTemplateLabel,
  onConfirm,
  onCancel,
  returnFocusRef,
}) {
  const dialogRef = useRef(null);

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onCancel?.();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={styles.modalOverlay} />
        <DialogPrimitive.Content
          ref={dialogRef}
          className={styles.radixDialogContent}
          tabIndex={-1}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            dialogRef.current?.focus();
          }}
          onCloseAutoFocus={(e) => {
            if (returnFocusRef?.current) {
              e.preventDefault();
              returnFocusRef.current.focus();
            }
          }}
        >
          <div className={styles.dialogHeader}>
            <div className={styles.dialogTitleRow}>
              <span className={styles.dialogIconWrapWarning}>
                <AlertTriangle size={17} color="var(--warning)" />
              </span>
              <div>
                <DialogPrimitive.Title className={styles.dialogTitle}>
                  Replace edited draft?
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className={styles.dialogSubtitle}>
                  Switching to {targetTemplateLabel || "another template"} will replace your current message edits.
                </DialogPrimitive.Description>
              </div>
            </div>
            <button
              type="button"
              className={styles.channelModalClose}
              onClick={onCancel}
              aria-label="Close dialog"
            >
              <X size={16} />
            </button>
          </div>

          <div className={styles.modalFooter}>
            <button type="button" className={styles.secondaryBtn} onClick={onCancel}>
              Keep Current Draft
            </button>
            <button type="button" className={styles.primaryBtn} onClick={onConfirm}>
              Replace Draft
            </button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
