"use client";
import React, { useState } from "react";
import styles from "../systemUsers.module.scss";
import ModalHeader from "@/components/modalHeader";
import Button from "@/components/button";
import OutlineButton from "@/components/outlineButton";
import Input from "@/components/input";
import { cleanFormData } from "@/utils/validation";

const CloseImg = "/assets/icons/close.svg";

export default function AddCreditModal({ user, onClose, onSubmit, isLoading }) {
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const validate = () => {
    const num = Number(amount);
    if (!amount.toString().trim()) {
      setError("Amount is required");
      return false;
    }
    if (isNaN(num) || !Number.isInteger(num)) {
      setError("Amount must be a whole number");
      return false;
    }
    if (num <= 0) {
      setError("Amount must be greater than 0");
      return false;
    }
    if (num > 100000) {
      setError("Amount cannot exceed 100,000");
      return false;
    }
    setError("");
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    const cleaned = cleanFormData({ description });
    const success = await onSubmit(Number(amount), cleaned.description);
    if (success) onClose();
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.creditModal} onClick={(e) => e.stopPropagation()}>
        <ModalHeader title="Add Credits" onClose={onClose} />

        <div className={styles.creditModalUser}>
          <div className={styles.creditModalAvatar}>
            {(user?.first_name?.[0] || "U").toUpperCase()}
          </div>
          <div>
            <p className={styles.creditModalUserName}>
              {user?.first_name} {user?.last_name}
            </p>
            <p className={styles.creditModalUserEmail}>{user?.email}</p>
          </div>
        </div>

        <div className={styles.creditModalBody}>
          <form onSubmit={handleSubmit}>
            <div className={styles.creditInputWrapper}>
              <Input
                label="Credit Amount"
                type="number"
                placeholder="Enter number of credits"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value.trimStart());
                  if (error) setError("");
                }}
                error={error}
              />
              <Input
                label="Description (optional)"
                type="text"
                placeholder="Reason for adding credits"
                value={description}
                onChange={(e) => setDescription(e.target.value.trimStart())}
                maxLength={100}
              />
            </div>
            <div className={styles.creditModalActions}>
              <OutlineButton
                text="Cancel"
                icon={CloseImg}
                onClick={onClose}
                disabled={isLoading}
              />
              <Button text="Add Credits" type="submit" isLoading={isLoading} />
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
