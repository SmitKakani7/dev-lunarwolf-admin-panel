"use client";
import React, { useState, useEffect } from "react";
import styles from "../deposits.module.scss";
import {
  X,
  Copy,
  Check,
  User,
  CreditCard,
  FileCode,
  Clock,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { getExplorerTxUrl } from "./DepositsTable";

export default function DepositDetailDrawer({
  isOpen,
  onClose,
  deposit,
  loading = false,
}) {
  const [copiedField, setCopiedField] = useState(null);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen || !deposit) return null;

  const orderId = deposit.cregis_order_id || deposit.id;
  const depositAddress = deposit.deposit_address || "";

  const handleCopy = (text, fieldKey, label = "Copied to clipboard") => {
    if (!text) return;
    navigator.clipboard.writeText(
      typeof text === "object" ? JSON.stringify(text, null, 2) : String(text)
    );
    setCopiedField(fieldKey);
    toast.success(label);
    setTimeout(() => {
      setCopiedField(null);
    }, 2000);
  };

  const formatDate = (isoString) => {
    if (!isoString) return "—";
    try {
      return format(new Date(isoString), "dd MMMM yyyy, hh:mm:ss a");
    } catch {
      return isoString;
    }
  };

  const renderStatusBadge = (status) => {
    const s = (status || "").toUpperCase();
    if (s === "COMPLETED") {
      return (
        <span className={`${styles.statusBadge} ${styles.completed}`}>
          <span className={styles.statusDot} />
          Completed
        </span>
      );
    }
    if (s === "WAITING_PAYMENT" || s === "CREATED") {
      return (
        <span className={`${styles.statusBadge} ${styles.waitingPayment}`}>
          <span className={styles.statusDot} />
          {s === "CREATED" ? "Created" : "Waiting Payment"}
        </span>
      );
    }
    return (
      <span className={`${styles.statusBadge} ${styles.failed}`}>
        <span className={styles.statusDot} />
        {s === "CANCELLED" ? "Cancelled" : "Failed"}
      </span>
    );
  };

  const qrImageUrl = depositAddress
    ? `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
        depositAddress
      )}&margin=4`
    : null;

  return (
    <div className={styles.drawerOverlay} onClick={onClose}>
      <div
        className={styles.drawerPanel}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header: Order ID + Status Badge + Creation Timestamp */}
        <div className={styles.drawerHeader}>
          <div className={styles.drawerTitleGroup}>
            <span className={styles.drawerSubtitle}>Transaction Audit Details</span>
            <div className={styles.drawerOrderIdRow}>
              <span className={styles.drawerOrderId}>{orderId}</span>
              <button
                type="button"
                className={styles.copyBtn}
                onClick={() => handleCopy(orderId, "drawer_order_id", "Order ID copied")}
                title="Copy Order ID"
              >
                {copiedField === "drawer_order_id" ? (
                  <Check size={13} color="var(--success)" />
                ) : (
                  <Copy size={13} />
                )}
              </button>
              {renderStatusBadge(deposit.status)}
            </div>
            <span className={styles.drawerTimestamp}>
              Created on {formatDate(deposit.created_at)}
            </span>
          </div>

          <button
            type="button"
            className={styles.drawerCloseBtn}
            onClick={onClose}
            title="Close Drawer (Esc)"
          >
            <X size={18} />
          </button>
        </div>

        {/* Drawer Body */}
        <div className={styles.drawerBody}>
          {/* Section 1: User Info */}
          <div className={styles.drawerSection}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitleWithIcon}>
                <User size={16} color="var(--primary)" />
                <span>User Account</span>
              </div>
            </div>

            <div className={styles.infoGrid}>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Full Name</span>
                <span className={styles.infoValue}>
                  {deposit.users?.full_name || "Anonymous User"}
                </span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Email Address</span>
                <span className={styles.infoValue}>
                  {deposit.users?.email || "—"}
                </span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Phone Number</span>
                <span className={styles.infoValue}>
                  {deposit.users?.phone_number || "Not specified"}
                </span>
              </div>
            </div>
          </div>

          {/* Section 2: Payment Breakdown */}
          <div className={styles.drawerSection}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitleWithIcon}>
                <CreditCard size={16} color="#60a5fa" />
                <span>Payment Breakdown</span>
              </div>
              {deposit.completed_at && (
                <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: "#34d399" }}>
                  <Clock size={12} />
                  <span>Settled</span>
                </div>
              )}
            </div>

            <div className={styles.infoGrid}>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Amount Payable</span>
                <span className={styles.infoValue} style={{ fontSize: 16, color: "var(--primary)", fontWeight: 800 }}>
                  {Number(deposit.amount || 0).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  {deposit.currency || "USDT"}
                </span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Target Plan</span>
                <span className={styles.infoValue}>
                  {deposit.subscription_plans?.name || "Direct Account Deposit"}
                </span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Blockchain Network</span>
                <span className={styles.infoValue} style={{ fontWeight: 700, color: "#e0e7ff" }}>
                  {deposit.chain}
                </span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Settled Timestamp</span>
                <span className={styles.infoValue}>
                  {formatDate(deposit.completed_at)}
                </span>
              </div>
            </div>

            {/* Deposit Address Box with QR Code */}
            <div className={styles.depositAddressBox}>
              <div className={styles.addressHeader}>
                <span>Assigned Deposit Address ({deposit.chain})</span>
                <button
                  type="button"
                  className={styles.copyBtn}
                  onClick={() =>
                    handleCopy(depositAddress, "deposit_addr", "Deposit Address copied")
                  }
                  title="Copy Deposit Address"
                >
                  {copiedField === "deposit_addr" ? (
                    <Check size={12} color="var(--success)" />
                  ) : (
                    <Copy size={12} />
                  )}
                </button>
              </div>

              <div className={styles.addressTextRow}>
                <span className={styles.addressString}>{depositAddress || "—"}</span>
              </div>

              {qrImageUrl && (
                <div className={styles.qrContainer} title="Scan QR code for Deposit Address">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrImageUrl}
                    alt="Deposit Address QR Code"
                    width={140}
                    height={140}
                    loading="lazy"
                  />
                </div>
              )}
            </div>
          </div>

   
        </div>
      </div>
    </div>
  );
}
