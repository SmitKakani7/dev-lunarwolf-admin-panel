"use client";
import React, { useState } from "react";
import styles from "../crm.module.scss";
import CloseIcon from "@/icons/closeIcon";
import OutlineButton from "@/components/outlineButton";

const CloseImg = "/assets/icons/close.svg";

export const LEAD_STATUSES = [
  { value: "NEW",               label: "New" },
  { value: "CONTACTED",         label: "Contacted" },
  { value: "MEETING_SCHEDULED", label: "Meeting Scheduled" },
  { value: "DEMO_DONE",         label: "Demo Done" },
  { value: "IN_CLOSING",        label: "In Closing" },
  { value: "WON",               label: "Won" },
  { value: "LOST",              label: "Lost" },
  { value: "REVISIT_LATER",     label: "Revisit Later" },
];

export const STATUS_COLORS = {
  NEW: "#cbd5e1",
  REVISIT_LATER: "#475569",
  CONTACTED: "#93c5fd",
  MEETING_SCHEDULED: "#60a5fa",
  DEMO_DONE: "#3b82f6",
  IN_CLOSING: "#1d4ed8",
  WON: "#10b981",
  LOST: "#ef4444",
};

export default function UpdateLeadStatusModal({
  lead,
  onClose,
  onSubmit,
  isLoading,
  statusOptions = LEAD_STATUSES,
}) {
  const [clickedValue, setClickedValue] = useState(null);

  const handleStatusClick = async (statusValue) => {
    if (statusValue === lead?.status) return;
    setClickedValue(statusValue);
    try {
      await onSubmit(statusValue);
      onClose();
    } catch (err) {
      console.error("Failed to update status:", err);
    } finally {
      setClickedValue(null);
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.smallModal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.smallModalHeader}>
          <h2>Update Lead Status</h2>
          <div className={styles.closeIcon} onClick={onClose}>
            <CloseIcon color="#fff" />
          </div>
        </div>

        <div className={styles.smallModalBody}>
          <p className={styles.statusHelperText}>
            Select a status to instantly update <strong>{lead?.name || "this lead"}</strong>:
          </p>
          <div className={styles.statusButtonsGrid}>
            {statusOptions.map((opt) => {
              const isCurrent = lead?.status === opt.value;
              const color = STATUS_COLORS[opt.value] || "#64748b";
              const isPending = clickedValue === opt.value && isLoading;

              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={isLoading || isCurrent}
                  className={`${styles.statusOptionBtn} ${isCurrent ? styles.activeStatus : ""}`}
                  style={{
                    "--status-color-btn": color,
                    "--hover-bg-color": `${color}14`,
                    borderLeft: `4px solid ${color}`,
                  }}
                  onClick={() => handleStatusClick(opt.value)}
                >
                  <span className={styles.statusBtnLabel}>{opt.label}</span>
                  {isCurrent && <span className={styles.currentBadge}>Current</span>}
                  {isPending && <span className={styles.btnSpinner} />}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.smallModalFooter}>
          <OutlineButton
            text="Cancel"
            icon={CloseImg}
            type="button"
            onClick={onClose}
            disabled={isLoading}
          />
        </div>
      </div>
    </div>
  );
}
