"use client";
import React from "react";
import CloseIcon from "@/icons/closeIcon";
import styles from "./modalHeader.module.scss";

/**
 * Shared modal header used across all modals.
 * Props:
 *   title    – string
 *   onClose  – fn
 *   icon     – optional JSX element shown left of title
 */
export default function ModalHeader({ title, onClose, icon }) {
    return (
        <div className={styles.modalHeader}>
            <div className={styles.modalHeaderLeft}>
                {icon && <div className={styles.modalHeaderIcon}>{icon}</div>}
                <h2>{title}</h2>
            </div>
            <div className={styles.closeIcon} onClick={onClose} role="button" aria-label="Close">
                <CloseIcon color="#fff" />
            </div>
        </div>
    );
}
