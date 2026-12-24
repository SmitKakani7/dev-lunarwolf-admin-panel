"use client";
import React, { useState } from "react";
import styles from "../referrals.module.scss";
import { X, CheckCircle, ShieldCheck, Hash, Wallet, User, DollarSign, Copy, Check } from "lucide-react";
import { toast } from "sonner";

export default function ApproveWithdrawalModal({
  isOpen,
  onClose,
  withdrawal,
  onConfirm,
  isLoading = false,
}) {
  const [txHash, setTxHash] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen || !withdrawal) return null;

  const user = withdrawal.users || withdrawal.user || withdrawal.affiliate || {};
  const userEmail = withdrawal.affiliate_email || withdrawal.email || user.email || "";
  const userName =
    `${user.first_name || ""} ${user.last_name || ""}`.trim() ||
    withdrawal.affiliate_name ||
    withdrawal.name ||
    userEmail ||
    "Affiliate User";
  const amount = Number(withdrawal.amount || withdrawal.usd_amount || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const currency = withdrawal.currency || "USDT";
  const network = withdrawal.network || withdrawal.chain || "TRC20";
  const address = withdrawal.wallet_address || withdrawal.destination_address || withdrawal.to_address || "—";

  const handleCopyAddress = () => {
    if (address && address !== "—") {
      navigator.clipboard.writeText(address);
      setCopied(true);
      toast.success("Destination wallet address copied!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!txHash.trim()) {
      setError("Please provide a valid blockchain Transaction Hash (Tx Hash).");
      return;
    }
    setError("");
    onConfirm(withdrawal.id || withdrawal._id, { tx_hash: txHash.trim() });
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div className={styles.modalHeaderTitle}>
            <div className={styles.approveIconWrap}>
              <ShieldCheck size={20} />
            </div>
            <div>
              <h3>Approve Crypto Withdrawal</h3>
              <p>Verify payout details and attach blockchain transaction hash</p>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Withdrawal Overview Summary */}
        <div className={styles.withdrawalSummaryCard}>
          <div className={styles.summaryRow}>
            <span className={styles.summaryLabel}>
              <User size={14} /> Affiliate Member
            </span>
            <div className={styles.summaryUserVal}>
              <strong>{userName}</strong>
              {userEmail && <span>{userEmail}</span>}
            </div>
          </div>

          <div className={styles.summaryRow}>
            <span className={styles.summaryLabel}>
              <DollarSign size={14} /> Payout Amount
            </span>
            <span className={styles.summaryAmount}>
              ${amount} <small>{currency} ({network})</small>
            </span>
          </div>

          <div className={styles.summaryRow}>
            <span className={styles.summaryLabel}>
              <Wallet size={14} /> Destination Address
            </span>
            <div className={styles.addressBoxWrap}>
              <code className={styles.addressCode}>{address}</code>
              <button
                type="button"
                className={styles.copyBtn}
                onClick={handleCopyAddress}
                title="Copy Address"
              >
                {copied ? <Check size={13} color="var(--success)" /> : <Copy size={13} />}
              </button>
            </div>
          </div>
        </div>

        {/* Form with Tx Hash Input */}
        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label className={styles.fieldLabel}>
              <Hash size={14} /> Blockchain Transaction Hash (Tx Hash) *
            </label>
            <input
              type="text"
              className={`${styles.inputField} ${error ? styles.inputError : ""}`}
              placeholder="e.g. 0x123456789abcdef0123456789abcdef0123456789abcdef..."
              value={txHash}
              onChange={(e) => {
                setTxHash(e.target.value);
                if (error) setError("");
              }}
              autoFocus
            />
            {error ? (
              <span className={styles.errorText}>{error}</span>
            ) : (
              <span className={styles.helperText}>
                Paste the on-chain explorer hash confirming the payout transfer.
              </span>
            )}
          </div>

          {/* Modal Actions */}
          <div className={styles.modalActions}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.approveSubmitBtn}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className={styles.btnSpinner} />
                  <span>Approving Payout...</span>
                </>
              ) : (
                <>
                  <CheckCircle size={16} />
                  <span>Confirm Approval</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
