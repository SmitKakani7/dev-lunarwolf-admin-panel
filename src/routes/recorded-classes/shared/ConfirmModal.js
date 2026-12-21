"use client";
import React from "react";
import styles from "../styles/admin.module.scss";
import Modal from "./Modal";
import { ActionButton } from "./ui";

/** Confirmation dialog. It stays open while working and shows why an action failed. */
export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  itemLabel,
  confirmText = "Confirm",
  loadingText = "Working…",
  cancelText = "Cancel",
  isLoading = false,
  variant = "danger",
  errorMessage,
}) {
  if (!isOpen) return null;
  return (
    <Modal
      title={title}
      onClose={onClose}
      isLocked={isLoading}
      footer={
        <>
          <ActionButton variant="secondary" onClick={onClose} disabled={isLoading}>
            {cancelText}
          </ActionButton>
          <ActionButton
            variant={variant === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
            isLoading={isLoading}
          >
            {isLoading ? loadingText : confirmText}
          </ActionButton>
        </>
      }
    >
      <div className={styles.modalForm}>
        {itemLabel && <strong className={styles.confirmItem}>{itemLabel}</strong>}
        <p>{description}</p>
        {errorMessage && (
          <p className={styles.formError} role="alert">
            {errorMessage}
          </p>
        )}
      </div>
    </Modal>
  );
}
