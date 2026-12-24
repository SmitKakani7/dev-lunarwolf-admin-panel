"use client";
import React, { useState } from "react";
import styles from "../crm.module.scss";
import CloseIcon from "@/icons/closeIcon";
import Button from "@/components/button";
import OutlineButton from "@/components/outlineButton";
import { cleanFormData } from "@/utils/validation";

const CloseImg = "/assets/icons/close.svg";

export default function FollowUpFormModal({ lead, onClose, onSubmit, isLoading }) {
  const [reminderAt, setReminderAt] = useState("");
  const [note, setNote]             = useState("");
  const [error, setError]           = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reminderAt) { setError("Reminder date is required"); return; }
    setError("");
    const cleaned = cleanFormData({ note });
    const ok = await onSubmit(lead.id, { reminder_at: new Date(reminderAt).toISOString(), note: cleaned.note });
    if (ok) onClose();
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.smallModal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.smallModalHeader}>
          <h2>Schedule Follow-up</h2>
          <div className={styles.closeIcon} onClick={onClose}><CloseIcon color="#fff" /></div>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.smallModalBody}>
            <div className={styles.formField}>
              <label className={styles.fieldLabel}>Reminder At *</label>
              <input
                type="datetime-local"
                className={styles.textarea}
                style={{ minHeight: "unset", padding: "9px 12px", resize: "none" }}
                value={reminderAt}
                onChange={(e) => { setReminderAt(e.target.value); setError(""); }}
              />
              {error && <span className={styles.fieldError}>{error}</span>}
            </div>
            <div className={styles.formField}>
              <label className={styles.fieldLabel}>Note</label>
              <textarea
                className={styles.textarea}
                rows={3}
                placeholder="Follow-up note..."
                value={note}
                onChange={(e) => setNote(e.target.value.trimStart())}
                maxLength={500}
              />
            </div>
          </div>
          <div className={styles.smallModalFooter}>
            <OutlineButton text="Cancel" icon={CloseImg} type="button" onClick={onClose} disabled={isLoading} />
            <Button text="Schedule" type="submit" isLoading={isLoading} />
          </div>
        </form>
      </div>
    </div>
  );
}
