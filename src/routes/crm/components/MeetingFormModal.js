"use client";
import React, { useState } from "react";
import styles from "../crm.module.scss";
import CloseIcon from "@/icons/closeIcon";
import Button from "@/components/button";
import OutlineButton from "@/components/outlineButton";
import Input from "@/components/input";
import { cleanFormData } from "@/utils/validation";

const CloseImg = "/assets/icons/close.svg";

export default function MeetingFormModal({ lead, onClose, onSubmit, isLoading }) {
  const [title, setTitle]             = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [errors, setErrors]           = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!title.trim())       errs.title       = "Title is required";
    if (!scheduledAt.trim()) errs.scheduledAt = "Date & time is required";
    if (Object.keys(errs).length) { setErrors(errs); return; }
    const cleaned = cleanFormData({ title });
    const ok = await onSubmit(lead.id, { title: cleaned.title, scheduled_at: new Date(scheduledAt).toISOString() });
    if (ok) onClose();
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.smallModal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.smallModalHeader}>
          <h2>Schedule Meeting</h2>
          <div className={styles.closeIcon} onClick={onClose}><CloseIcon color="#fff" /></div>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.smallModalBody}>
            <Input
              label="Title *"
              placeholder="Meeting title"
              value={title}
              onChange={(e) => { setTitle(e.target.value.trimStart()); setErrors((p) => ({ ...p, title: "" })); }}
              error={errors.title}
              maxLength={100}
            />
            <div className={styles.formField}>
              <label className={styles.fieldLabel}>Scheduled At *</label>
              <input
                type="datetime-local"
                className={styles.textarea}
                style={{ minHeight: "unset", padding: "9px 12px", resize: "none" }}
                value={scheduledAt}
                onChange={(e) => { setScheduledAt(e.target.value); setErrors((p) => ({ ...p, scheduledAt: "" })); }}
              />
              {errors.scheduledAt && <span className={styles.fieldError}>{errors.scheduledAt}</span>}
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
