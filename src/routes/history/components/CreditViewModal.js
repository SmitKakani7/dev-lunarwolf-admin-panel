"use client";
import React, { useEffect, useState } from "react";
import styles from "./creditViewModal.module.scss";
import { X, Coins, Clock, Copy, Check, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { toast } from "sonner";

export default function CreditViewModal({ data, onClose }) {
  const [copiedField, setCopiedField] = useState(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  if (!data) return null;

  const isDeduct =
    ["deduct", "debit", "used", "minus", "sub"].includes(
      (data.transaction_type || "").toLowerCase()
    ) || Number(data.amount) < 0;

  const receiver = data.user || data.users;
  const receiverName = receiver
    ? `${receiver.first_name || ""} ${receiver.last_name || ""}`.trim() || receiver.email
    : data.receiverName || "User";
  const receiverEmail = receiver?.email;

  const addedByUser = data.added_by_user;
  const addedByName = addedByUser
    ? `${addedByUser.first_name || ""} ${addedByUser.last_name || ""}`.trim() || addedByUser.email
    : data.addedByName || (data.added_by ? "Admin" : "System");
  const addedByEmail = addedByUser?.email;

  const formattedDate = data.created_at
    ? new Date(data.created_at).toLocaleString("en-GB", {
        dateStyle: "medium",
        timeStyle: "medium",
      })
    : "—";

  const handleCopy = (text, field) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.accentBar} />

        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerTitle}>
            <span className={styles.headerIcon}>
              <Coins size={20} />
            </span>
            <h3>Credit Transaction Details</h3>
          </div>
          <button className={styles.closeBtn} onClick={onClose} title="Close">
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className={styles.modalBody}>
          {/* Hero Card */}
          <div className={styles.heroCard}>
            <div className={styles.heroTop}>
              <span
                className={`${styles.typeBadge} ${
                  isDeduct ? styles.typeDeduct : styles.typeAdd
                }`}
              >
                {isDeduct ? <ArrowDownRight size={13} /> : <ArrowUpRight size={13} />}
                {data.transaction_type || "Transaction"}
              </span>
              <span className={styles.dateInfo}>
                <Clock size={13} />
                {formattedDate}
              </span>
            </div>

            <div className={styles.amountDisplay}>
              <span
                className={`${styles.amountNumber} ${
                  isDeduct ? styles.deduct : styles.add
                }`}
              >
                {isDeduct ? "-" : "+"}
                {Math.abs(Number(data.amount))}
              </span>
              <span className={styles.amountUnit}>Credits</span>
            </div>
          </div>

          {/* User & Admin Dual Section */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            {/* Recipient User */}
            <div className={styles.detailSection}>
              <span className={styles.sectionLabel}>Credited User (Recipient)</span>
              <div className={styles.addedByCard}>
                <div className={styles.avatar}>
                  {(receiverName?.[0] || "U").toUpperCase()}
                </div>
                <div className={styles.addedByInfo}>
                  <span className={styles.name}>{receiverName}</span>
                  {receiverEmail && <span className={styles.email}>{receiverEmail}</span>}
                </div>
              </div>
            </div>

            {/* Admin (Added By) */}
            <div className={styles.detailSection}>
              <span className={styles.sectionLabel}>Given By (Admin / Source)</span>
              <div className={styles.addedByCard}>
                {addedByUser ? (
                  <div className={styles.avatar}>
                    {(addedByName?.[0] || "A").toUpperCase()}
                  </div>
                ) : (
                  <div className={styles.avatarSystem}>⚡</div>
                )}
                <div className={styles.addedByInfo}>
                  <span className={styles.name}>{addedByName}</span>
                  {addedByEmail ? (
                    <span className={styles.email}>{addedByEmail}</span>
                  ) : !addedByUser && (
                    <span className={styles.email}>System Automated</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Description Section */}
          <div className={styles.detailSection}>
            <span className={styles.sectionLabel}>Description / Reason</span>
            <div className={styles.descBox}>
              {data.description || "No description provided for this transaction."}
            </div>
          </div>

          {/* Identifiers */}
          <div className={styles.detailSection}>
            <span className={styles.sectionLabel}>Transaction Reference</span>
            <div className={styles.idRow}>
              <span className={styles.idLabel}>Transaction ID</span>
              <div className={styles.idValueWrap}>
                <span className={styles.idValue}>{data.id || "—"}</span>
                {data.id && (
                  <button
                    className={styles.copyBtn}
                    onClick={() => handleCopy(data.id, "txId")}
                    title="Copy Transaction ID"
                  >
                    {copiedField === "txId" ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                )}
              </div>
            </div>

            {data.user_id && (
              <div className={styles.idRow}>
                <span className={styles.idLabel}>User ID</span>
                <div className={styles.idValueWrap}>
                  <span className={styles.idValue}>{data.user_id}</span>
                  <button
                    className={styles.copyBtn}
                    onClick={() => handleCopy(data.user_id, "userId")}
                    title="Copy User ID"
                  >
                    {copiedField === "userId" ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className={styles.modalFooter}>
          <button className={styles.actionBtn} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
