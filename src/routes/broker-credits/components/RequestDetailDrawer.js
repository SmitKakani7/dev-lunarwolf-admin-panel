"use client";
import React, { useState, useEffect } from "react";
import styles from "../brokerCredits.module.scss";
import {
  X,
  User,
  Building2,
  ShieldCheck,
  Clock,
  Copy,
  Check,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { formatRequestDate, getUserDisplay } from "./CreditRequestsTable";

export default function RequestDetailDrawer({
  isOpen,
  request,
  canManage = true,
  onClose,
  onApprove,
  onReject,
}) {
  const [copiedKey, setCopiedKey] = useState(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) onClose();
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

  if (!isOpen || !request) return null;

  const { fullName, email, phone } = getUserDisplay(request);
  const ctx = request.admin_context || {};
  const welcomeFrom = Array.isArray(ctx.welcome_received_from)
    ? ctx.welcome_received_from.filter(Boolean)
    : [];
  const depositFrom = Array.isArray(ctx.deposit_received_from)
    ? ctx.deposit_received_from.filter(Boolean)
    : [];
  const linkedAccount = ctx.linked_account_number || request.account_number || "";
  const lastLot = ctx.last_lot_approval || null;
  const lotWindowFrom = ctx.lot_window?.from || request.lots_from || null;
  const lotWindowTo = ctx.lot_window?.to || "now";

  const statusKey = (request.status || "pending").toLowerCase();
  const typeKey = (request.request_type || "").toLowerCase();
  const isPending = statusKey === "pending";
  const isLot = typeKey === "lot";

  const handleCopy = (val, key, label = "Copied to clipboard") => {
    if (!val) return;
    navigator.clipboard.writeText(String(val));
    setCopiedKey(key);
    toast.success(label);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className={styles.drawerOverlay} onClick={onClose}>
      <div
        className={styles.drawerPanel}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Broker Credit Request Details"
      >
        {/* Header */}
        <div className={styles.drawerHeader}>
          <div className={styles.drawerTitleGroup}>
            <span className={styles.drawerSubtitle}>Broker Credit Request</span>
            <div className={styles.drawerTitleRow}>
              <h3 className={styles.drawerTitle}>
                {request.broker_name || "Broker"}
              </h3>
              <span className={`${styles.typeBadge} ${styles[typeKey] || ""}`}>
                {request.request_type || "—"}
              </span>
              <span
                className={`${styles.statusBadge} ${styles[statusKey] || ""}`}
              >
                <span className={styles.statusDot} />
                {statusKey}
              </span>
            </div>
            <span className={styles.drawerTimestamp}>
              Submitted {formatRequestDate(request.created_at)}
            </span>
          </div>

          <button
            type="button"
            className={styles.drawerCloseBtn}
            onClick={onClose}
            title="Close drawer (Esc)"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className={styles.drawerBody}>
          {/* Lot Window Highlighted Callout (for Lot requests) */}
          {isLot && (
            <div className={styles.lotWindowBox}>
              <Clock size={18} className={styles.lotWindowIcon} />
              <div>
                <p className={styles.lotWindowTitle}>Lot Verification Window</p>
                <p className={styles.lotWindowText}>
                  Count trades closed between{" "}
                  <strong>
                    {lotWindowFrom ? formatRequestDate(lotWindowFrom) : "account link date"}
                  </strong>{" "}
                  and{" "}
                  <strong>
                    {lotWindowTo === "now" ? "now" : formatRequestDate(lotWindowTo)}
                  </strong>
                  . Do not use the account&apos;s lifetime total lots.
                </p>
              </div>
            </div>
          )}

          {/* Approved / Rejected Outcome Callout */}
          {statusKey === "approved" && (
            <div className={styles.approvedBox}>
              <strong>Approved</strong>
              {request.credits_awarded !== undefined &&
                request.credits_awarded !== null && (
                  <>
                    {" "}
                    — <strong>{request.credits_awarded}</strong> credits awarded
                  </>
                )}
              {request.deposit_amount !== undefined &&
                request.deposit_amount !== null && (
                  <> (verified deposit: ${Number(request.deposit_amount).toLocaleString()})</>
                )}
              {request.lot_count !== undefined && request.lot_count !== null && (
                <> ({request.lot_count} lots)</>
              )}
              {request.approved_at && (
                <div style={{ marginTop: 4, fontSize: 12, opacity: 0.85 }}>
                  Processed on {formatRequestDate(request.approved_at)}
                </div>
              )}
            </div>
          )}

          {statusKey === "rejected" && (
            <div className={styles.rejectedBox}>
              <strong>Rejection Reason</strong>
              {request.rejected_reason || "No rejection reason recorded."}
            </div>
          )}

          {/* Section 1: User Info */}
          <div className={styles.drawerSection}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitleWithIcon}>
                <User size={15} color="var(--primary)" />
                <span>User Information</span>
              </div>
            </div>

            <div className={styles.infoGrid}>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Full Name</span>
                <span className={styles.infoValue}>{fullName}</span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Phone Number</span>
                <span className={styles.infoValue}>{phone || "—"}</span>
              </div>
              <div className={`${styles.infoItem} ${styles.infoItemFull}`}>
                <span className={styles.infoLabel}>Email Address</span>
                <span className={styles.infoValue}>
                  <span>{email}</span>
                  {email && email !== "—" && (
                    <button
                      type="button"
                      className={styles.copyBtn}
                      onClick={() => handleCopy(email, "email", "Email copied")}
                      title="Copy email"
                    >
                      {copiedKey === "email" ? (
                        <Check size={12} color="var(--success)" />
                      ) : (
                        <Copy size={12} />
                      )}
                    </button>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Section 2: Request Details */}
          <div className={styles.drawerSection}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitleWithIcon}>
                <Building2 size={15} color="#60a5fa" />
                <span>Request Details</span>
              </div>
            </div>

            <div className={styles.infoGrid}>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Broker</span>
                <span className={styles.infoValue}>
                  {request.broker_name || "—"}
                </span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Request Type</span>
                <span className={styles.infoValue}>
                  <span
                    className={`${styles.typeBadge} ${styles[typeKey] || ""}`}
                  >
                    {request.request_type || "—"}
                  </span>
                </span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Submitted Account #</span>
                <span className={styles.infoValue}>
                  <span>{request.account_number || "—"}</span>
                  {request.account_number && (
                    <button
                      type="button"
                      className={styles.copyBtn}
                      onClick={() =>
                        handleCopy(
                          request.account_number,
                          "acct",
                          "Account number copied"
                        )
                      }
                      title="Copy account number"
                    >
                      {copiedKey === "acct" ? (
                        <Check size={12} color="var(--success)" />
                      ) : (
                        <Copy size={12} />
                      )}
                    </button>
                  )}
                </span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Request ID</span>
                <span
                  className={styles.infoValue}
                  style={{ fontFamily: "monospace", fontSize: 12 }}
                >
                  <span>{request.id}</span>
                  <button
                    type="button"
                    className={styles.copyBtn}
                    onClick={() =>
                      handleCopy(request.id, "req_id", "Request ID copied")
                    }
                    title="Copy request ID"
                  >
                    {copiedKey === "req_id" ? (
                      <Check size={12} color="var(--success)" />
                    ) : (
                      <Copy size={12} />
                    )}
                  </button>
                </span>
              </div>
            </div>
          </div>

          {/* Section 3: Admin Verification Context */}
          <div className={styles.drawerSection}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitleWithIcon}>
                <ShieldCheck size={15} color="#a78bfa" />
                <span>Admin Verification Context</span>
              </div>
            </div>

            <div className={styles.infoGrid}>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>
                  Welcome Already Received From
                </span>
                <div className={styles.infoValue}>
                  {welcomeFrom.length > 0 ? (
                    welcomeFrom.map((b) => (
                      <span key={b} className={styles.brokerPill}>
                        {b}
                      </span>
                    ))
                  ) : (
                    <span className={styles.mutedText}>—</span>
                  )}
                </div>
              </div>

              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>
                  Deposit Already Received From
                </span>
                <div className={styles.infoValue}>
                  {depositFrom.length > 0 ? (
                    depositFrom.map((b) => (
                      <span key={b} className={styles.brokerPill}>
                        {b}
                      </span>
                    ))
                  ) : (
                    <span className={styles.mutedText}>—</span>
                  )}
                </div>
              </div>

              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Linked Account</span>
                <span
                  className={styles.infoValue}
                  style={{ fontFamily: "monospace" }}
                >
                  {linkedAccount ? (
                    <>
                      <span>{linkedAccount}</span>
                      <button
                        type="button"
                        className={styles.copyBtn}
                        onClick={() =>
                          handleCopy(
                            linkedAccount,
                            "linked_acct",
                            "Linked account copied"
                          )
                        }
                        title="Copy linked account"
                      >
                        {copiedKey === "linked_acct" ? (
                          <Check size={12} color="var(--success)" />
                        ) : (
                          <Copy size={12} />
                        )}
                      </button>
                    </>
                  ) : (
                    <span className={styles.mutedText}>Not linked yet</span>
                  )}
                </span>
              </div>

              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Total Lot Approvals</span>
                <span className={styles.infoValue}>
                  {ctx.total_lot_approvals ?? 0}
                </span>
              </div>
            </div>

            {/* Duplicate warning hints for admins */}
            {isPending && typeKey === "welcome" && welcomeFrom.length > 0 && (
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 8,
                  padding: "10px 12px",
                  borderRadius: 8,
                  background: "rgba(59, 130, 246, 0.1)",
                  border: "1px solid rgba(59, 130, 246, 0.28)",
                  color: "#bfdbfe",
                  fontSize: 12.5,
                  lineHeight: 1.45,
                }}
              >
                <AlertTriangle
                  size={15}
                  color="#60a5fa"
                  style={{ flexShrink: 0, marginTop: 1 }}
                />
                <span>
                  This user already received welcome credits from{" "}
                  <strong>{welcomeFrom.join(", ")}</strong>. Approving will link
                  their account with <strong>0 credits</strong>.
                </span>
              </div>
            )}

            {/* Last Lot Approval Card */}
            <div className={styles.lastLotCard}>
              <span className={styles.infoLabel}>Last Lot Approval</span>
              {lastLot ? (
                <div style={{ fontSize: 13, color: "#e5e7eb", lineHeight: 1.5 }}>
                  <strong>{lastLot.lot_count ?? 0} lots</strong>,{" "}
                  <strong style={{ color: "#34d399" }}>
                    {lastLot.credits_awarded ?? 0} credits
                  </strong>
                  {lastLot.approved_at && (
                    <> on {formatRequestDate(lastLot.approved_at)}</>
                  )}
                  {(lastLot.lots_from || lastLot.lots_to) && (
                    <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 3 }}>
                      Window: {formatRequestDate(lastLot.lots_from)} →{" "}
                      {formatRequestDate(lastLot.lots_to)}
                    </div>
                  )}
                </div>
              ) : (
                <span className={styles.mutedText}>No previous lot approvals</span>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions (for pending requests) */}
        {isPending && canManage && (
          <div className={styles.drawerFooter}>
            <button
              type="button"
              className={styles.btnDanger}
              onClick={() => onReject(request)}
            >
              <XCircle size={15} />
              <span>Reject Request</span>
            </button>
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={() => onApprove(request)}
            >
              <CheckCircle2 size={15} />
              <span>Approve Request</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
