"use client";
import React, { useState, useEffect } from "react";
import styles from "../deposits.module.scss";
import {
  X,
  Copy,
  Check,
  ShieldCheck,
  User,
  CreditCard,
  Coins,
  ExternalLink,
  Clock,
  QrCode,
  CheckCircle2,
  Mail,
  Phone,
  Wallet,
  Calendar,
  Layers,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

// Blockchain explorer URL resolver
function getExplorerTxUrl(chain, txHash) {
  if (!txHash) return null;
  const upperChain = (chain || "").toUpperCase();
  switch (upperChain) {
    case "SOLANA":
      return `https://solscan.io/tx/${txHash}`;
    case "TRON":
      return `https://tronscan.org/#/transaction/${txHash}`;
    case "ETHEREUM":
      return `https://etherscan.io/tx/${txHash}`;
    case "POLYGON":
      return `https://polygonscan.com/tx/${txHash}`;
    default:
      return `https://etherscan.io/tx/${txHash}`;
  }
}

// Regex to check if a string is a raw UUID
const isUuid = (str) =>
  typeof str === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);

export default function DepositAuditModal({
  isOpen,
  onClose,
  deposit,
}) {
  const [copiedField, setCopiedField] = useState(null);
  const [showQr, setShowQr] = useState(false);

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

  const handleCopy = (text, fieldKey, label = "Copied to clipboard") => {
    if (!text) return;
    navigator.clipboard.writeText(String(text));
    setCopiedField(fieldKey);
    toast.success(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const formatDate = (isoString) => {
    if (!isoString) return "—";
    try {
      return format(new Date(isoString), "dd MMM yyyy, hh:mm a");
    } catch {
      return String(isoString);
    }
  };

  const renderStatusBadge = (status) => {
    const s = (status || "").toUpperCase();
    if (s === "COMPLETED" || s === "PAID" || s === "SUCCESS") {
      return (
        <span className={`${styles.statusBadge} ${styles.completed}`}>
          <span className={styles.statusDot} />
          Completed
        </span>
      );
    }
    if (s === "WAITING_PAYMENT" || s === "CREATED" || s === "PENDING") {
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

  const renderNetworkBadge = (chain) => {
    const c = (chain || "SOLANA").toUpperCase();
    let networkClass = styles.solana;
    if (c === "TRON") networkClass = styles.tron;
    else if (c === "ETHEREUM") networkClass = styles.ethereum;
    else if (c === "POLYGON") networkClass = styles.polygon;

    return (
      <span className={`${styles.networkBadge} ${networkClass}`}>
        <span className={styles.dot} />
        {c}
      </span>
    );
  };

  // Only use clean merchant reference (e.g. cregis_53fb1156), never raw database UUID
  const cleanOrderRef =
    deposit.cregis_order_id && !isUuid(deposit.cregis_order_id)
      ? deposit.cregis_order_id
      : null;

  const depositAddress = deposit.deposit_address || "";
  const explorerUrl = getExplorerTxUrl(deposit.chain, deposit.tx_hash);
  let payerEmail = "";
  let payerId = "";
  if (deposit.webhook_payload) {
    try {
      const rawData = deposit.webhook_payload.data;
      const parsed = typeof rawData === "string" ? JSON.parse(rawData) : rawData;
      if (parsed?.payer_email) payerEmail = parsed.payer_email;
      if (parsed?.payer_id) payerId = parsed.payer_id;
    } catch (_) {}
  }
  const planName = deposit.subscription_plans?.name || deposit.plan_name || deposit.tier || deposit.plan || "Direct Deposit";
  const planPrice = deposit.subscription_plans?.price || deposit.amount;
  const userEmail = deposit.users?.email || deposit.user?.email || deposit.email || payerEmail || "—";
  const userName = deposit.users?.full_name || deposit.user?.full_name || payerId || (userEmail !== "—" ? userEmail.split("@")[0] : "Anonymous User");
  const userPhone = deposit.users?.phone_number || deposit.user?.phone_number || "Not specified";

  const qrImageUrl = depositAddress
    ? `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
        depositAddress
      )}&margin=4`
    : null;

  return (
    <div
      className={styles.modalOverlay}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div className={styles.auditModal} onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className={styles.auditModalHeader}>
          <div className={styles.auditHeaderLeft}>
            <div className={styles.auditIconWrapper}>
              <ShieldCheck size={20} color="var(--primary)" />
            </div>
            <div>
              <h2 className={styles.auditTitle}>Payment Details</h2>
              <div className={styles.auditSub}>
                {cleanOrderRef ? (
                  <>
                    <span>Reference:</span>
                    <span className={styles.orderRefPill}>
                      {cleanOrderRef}
                      <button
                        type="button"
                        className={styles.copyBtn}
                        onClick={() =>
                          handleCopy(cleanOrderRef, "order_ref", "Reference copied")
                        }
                        title="Copy Reference"
                      >
                        {copiedField === "order_ref" ? (
                          <Check size={11} color="var(--success)" />
                        ) : (
                          <Copy size={11} />
                        )}
                      </button>
                    </span>
                  </>
                ) : (
                  <span>Verified Transaction Breakdown & Settlement</span>
                )}
              </div>
            </div>
          </div>

          <div className={styles.auditHeaderMeta}>
            {renderStatusBadge(deposit.status)}
            <button
              type="button"
              className={styles.modalCloseBtn}
              onClick={onClose}
              title="Close modal (Esc)"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className={styles.auditModalBody}>
          {/* Hero Payment Highlight Banner */}
          <div className={styles.auditHeroCard}>
            <div className={styles.heroAmountGroup}>
              <span className={styles.heroLabel}>Total Amount Paid</span>
              <div className={styles.heroAmount}>
                <span>
                  {Number(deposit.amount || 0).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  {deposit.currency || "USDT"}
                </span>
                <span className={styles.planBadge}>{planName}</span>
              </div>
            </div>

            <div className={styles.heroMeta}>
              {renderNetworkBadge(deposit.chain)}
              {deposit.completed_at ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 12,
                    color: "#34d399",
                    fontWeight: 600,
                  }}
                >
                  <CheckCircle2 size={14} />
                  <span>Settled on {formatDate(deposit.completed_at)}</span>
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 12,
                    color: "#fbbf24",
                    fontWeight: 600,
                  }}
                >
                  <Clock size={14} />
                  <span>Awaiting settlement confirmation</span>
                </div>
              )}
            </div>
          </div>

          {/* Section 1: Customer Account Details */}
          <div className={styles.auditSection}>
            <div className={styles.auditSectionHeader}>
              <div className={styles.auditSectionTitle}>
                <User size={15} color="var(--primary)" />
                <span>Customer Information</span>
              </div>
            </div>

            <div className={styles.auditInfoGridThree}>
              <div className={styles.auditInfoItem}>
                <span className={styles.auditInfoLabel}>
                  <User size={12} />
                  Full Name
                </span>
                <span className={styles.auditInfoValue}>{userName}</span>
              </div>

              <div className={styles.auditInfoItem}>
                <span className={styles.auditInfoLabel}>
                  <Mail size={12} />
                  Email Address
                </span>
                <span className={styles.auditInfoValue}>{userEmail}</span>
              </div>

              <div className={styles.auditInfoItem}>
                <span className={styles.auditInfoLabel}>
                  <Phone size={12} />
                  Phone Number
                </span>
                <span className={styles.auditInfoValue}>{userPhone}</span>
              </div>
            </div>
          </div>

          {/* Section 2: Payment & Plan Breakdown */}
          <div className={styles.auditSection}>
            <div className={styles.auditSectionHeader}>
              <div className={styles.auditSectionTitle}>
                <CreditCard size={15} color="#60a5fa" />
                <span>Payment & Subscription Breakdown</span>
              </div>
            </div>

            <div className={styles.auditInfoGrid}>
              <div className={styles.auditInfoItem}>
                <span className={styles.auditInfoLabel}>Subscription Plan</span>
                <span className={styles.auditInfoValue}>{planName}</span>
              </div>

              <div className={styles.auditInfoItem}>
                <span className={styles.auditInfoLabel}>Plan Value / Price</span>
                <span className={styles.auditInfoValue}>
                  {planPrice != null
                    ? `$${Number(planPrice).toFixed(2)}`
                    : `$${Number(deposit.amount || 0).toFixed(2)}`}
                </span>
              </div>

              <div className={styles.auditInfoItem}>
                <span className={styles.auditInfoLabel}>Payment Method</span>
                <span className={styles.auditInfoValue}>
                  Cryptocurrency ({deposit.currency || "USDT"})
                </span>
              </div>

              <div className={styles.auditInfoItem}>
                <span className={styles.auditInfoLabel}>Payment Gateway</span>
                <span className={styles.auditInfoValue}>
                  Cregis Crypto Gateway
                </span>
              </div>

              <div className={styles.auditInfoItem}>
                <span className={styles.auditInfoLabel}>
                  <Calendar size={12} />
                  Transaction Created
                </span>
                <span className={styles.auditInfoValue}>
                  {formatDate(deposit.created_at)}
                </span>
              </div>

              <div className={styles.auditInfoItem}>
                <span className={styles.auditInfoLabel}>
                  <Clock size={12} />
                  Payment Completed
                </span>
                <span className={styles.auditInfoValue}>
                  {deposit.completed_at
                    ? formatDate(deposit.completed_at)
                    : "Pending confirmation"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className={styles.auditModalFooter}>
          <button
            type="button"
            className={styles.modalDismissBtn}
            onClick={onClose}
          >
            Close
          </button>
          {explorerUrl && (
            <a
              href={explorerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.explorerActionBtn}
              title="Open transaction in blockchain explorer"
            >
              <ExternalLink size={13} />
              <span>Verify on Explorer</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
