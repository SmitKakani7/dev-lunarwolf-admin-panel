"use client";
import React, { useState } from "react";
import styles from "../systemUsers.module.scss";
import ModalHeader from "@/components/modalHeader";
import Button from "@/components/button";
import OutlineButton from "@/components/outlineButton";
import StyledSelect from "@/components/styledSelect";

const CloseImg = "/assets/icons/close.svg";

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

export default function UpdateStatusModal({ user, onClose, onSubmit, isLoading }) {
  const [selected, setSelected] = useState(
    STATUS_OPTIONS.find((o) => o.value === user?.approval_status) || null
  );
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selected) {
      setError("Please select a status");
      return;
    }
    if (selected.value === user?.approval_status) {
      setError("Status is already set to this value");
      return;
    }
    setError("");
    await onSubmit(selected.value);
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.statusModal} onClick={(e) => e.stopPropagation()}>
        <ModalHeader title="Update Approval Status" onClose={onClose} />

        <div className={styles.statusModalUser}>
          <div className={styles.statusModalAvatar}>
            {(user?.first_name?.[0] || "U").toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p className={styles.statusModalName}>
              {user?.first_name} {user?.last_name}
            </p>
            <p className={styles.statusModalEmail}>{user?.email}</p>
          </div>
          <span
            className={`${styles.approvalBadge} ${styles[user?.approval_status] || ""}`}
          >
            {user?.approval_status}
          </span>
        </div>

        <form onSubmit={handleSubmit} className={styles.statusModalBody}>
          <label className={styles.statusModalLabel}>New Status</label>
          <StyledSelect
            options={STATUS_OPTIONS}
            value={selected}
            onChange={(opt) => {
              setSelected(opt);
              setError("");
            }}
            placeholder="Select approval status..."
            formatOptionLabel={(opt) => (
              <div className={styles.statusOption}>
                <span className={`${styles.statusOptionDot} ${styles[opt.value]}`} />
                <span>{opt.label}</span>
              </div>
            )}
          />
          {error && <span className={styles.statusModalError}>{error}</span>}

          <div className={styles.statusModalActions}>
            <OutlineButton
              text="Cancel"
              icon={CloseImg}
              onClick={onClose}
              disabled={isLoading}
            />
            <Button text="Update Status" type="submit" isLoading={isLoading} />
          </div>
        </form>
      </div>
    </div>
  );
}
