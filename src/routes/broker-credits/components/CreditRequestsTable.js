"use client";
import React, { useState } from "react";
import styles from "../brokerCredits.module.scss";
import {
  Eye,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Building2,
  Inbox,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

const TYPE_LABELS = {
  welcome: "Welcome",
  link: "Link",
  deposit: "Deposit",
  lot: "Lot",
};

export function formatRequestDate(isoString) {
  if (!isoString) return "—";
  try {
    return format(new Date(isoString), "dd MMM yyyy, hh:mm a");
  } catch {
    return isoString;
  }
}

export function getUserDisplay(request) {
  const u = request?.users || {};
  const fullName =
    u.full_name ||
    `${u.first_name || ""} ${u.last_name || ""}`.trim() ||
    "Unnamed User";
  const email = u.email || request?.email || "—";
  const phone = u.phone_number || "";
  return { fullName, email, phone };
}

export default function CreditRequestsTable({
  requests = [],
  loading = false,
  canManage = true,
  onView,
  onApprove,
  onReject,
}) {
  const [copiedId, setCopiedId] = useState(null);

  const handleCopyAccount = (e, accountNumber, rowId) => {
    e.stopPropagation();
    if (!accountNumber) return;
    navigator.clipboard.writeText(String(accountNumber));
    setCopiedId(rowId);
    toast.success("Account number copied");
    setTimeout(() => setCopiedId(null), 1800);
  };

  const renderTypeBadge = (type) => {
    const key = (type || "").toLowerCase();
    const label = TYPE_LABELS[key] || type || "—";
    return (
      <span className={`${styles.typeBadge} ${styles[key] || ""}`}>
        {label}
      </span>
    );
  };

  const renderStatusBadge = (status) => {
    const key = (status || "pending").toLowerCase();
    return (
      <span className={`${styles.statusBadge} ${styles[key] || ""}`}>
        <span className={styles.statusDot} />
        {key}
      </span>
    );
  };

  return (
    <div className={styles.tableCard}>
      <div className={styles.tableResponsive}>
        <table className={styles.requestsTable}>
          <thead>
            <tr>
              <th>User</th>
              <th>Broker</th>
              <th>Type</th>
              <th>Account Number</th>
              <th>Created</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <tr key={`skeleton-${idx}`}>
                  <td>
                    <div
                      className={styles.skeletonCell}
                      style={{ width: 150, marginBottom: 6 }}
                    />
                    <div className={styles.skeletonCell} style={{ width: 190 }} />
                  </td>
                  <td>
                    <div className={styles.skeletonCell} style={{ width: 90 }} />
                  </td>
                  <td>
                    <div className={styles.skeletonCell} style={{ width: 70 }} />
                  </td>
                  <td>
                    <div className={styles.skeletonCell} style={{ width: 100 }} />
                  </td>
                  <td>
                    <div className={styles.skeletonCell} style={{ width: 130 }} />
                  </td>
                  <td>
                    <div className={styles.skeletonCell} style={{ width: 80 }} />
                  </td>
                  <td>
                    <div className={styles.skeletonCell} style={{ width: 160 }} />
                  </td>
                </tr>
              ))
            ) : requests.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <div className={styles.emptyState}>
                    <Inbox size={34} color="#6b7280" />
                    <h4>No broker credit requests found</h4>
                    <p>
                      There are no requests matching your current status, broker,
                      or type filters.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              requests.map((req) => {
                const { fullName, email, phone } = getUserDisplay(req);
                const accountNumber =
                  req.account_number ||
                  req.admin_context?.linked_account_number ||
                  "";
                const isPending = (req.status || "").toLowerCase() === "pending";

                return (
                  <tr
                    key={req.id}
                    onClick={() => onView(req)}
                    style={{ cursor: "pointer" }}
                  >
                    <td>
                      <div className={styles.userCell}>
                        <span className={styles.userName}>{fullName}</span>
                        <span className={styles.userEmail}>{email}</span>
                        {phone && (
                          <span className={styles.userPhone}>{phone}</span>
                        )}
                      </div>
                    </td>

                    <td>
                      <span className={styles.brokerCell}>
                        <Building2 size={14} color="var(--primary)" />
                        <span>{req.broker_name || "—"}</span>
                      </span>
                    </td>

                    <td>{renderTypeBadge(req.request_type)}</td>

                    <td>
                      {accountNumber ? (
                        <span className={styles.accountCell}>
                          <span>{accountNumber}</span>
                          <button
                            type="button"
                            className={styles.copyBtn}
                            onClick={(e) =>
                              handleCopyAccount(e, accountNumber, req.id)
                            }
                            title="Copy account number"
                          >
                            {copiedId === req.id ? (
                              <Check size={12} color="var(--success)" />
                            ) : (
                              <Copy size={12} />
                            )}
                          </button>
                        </span>
                      ) : (
                        <span className={styles.mutedText}>—</span>
                      )}
                    </td>

                    <td className={styles.dateCell}>
                      {formatRequestDate(req.created_at)}
                    </td>

                    <td>{renderStatusBadge(req.status)}</td>

                    <td onClick={(e) => e.stopPropagation()}>
                      <div className={styles.actionGroup}>
                        <button
                          type="button"
                          className={`${styles.actionBtn} ${styles.viewBtn}`}
                          onClick={() => onView(req)}
                          title="View request details & admin context"
                        >
                          <Eye size={13} />
                          <span>View</span>
                        </button>

                        {isPending && canManage && (
                          <>
                            <button
                              type="button"
                              className={`${styles.actionBtn} ${styles.approveBtn}`}
                              onClick={() => onApprove(req)}
                              title="Approve request"
                            >
                              <CheckCircle2 size={13} />
                              <span>Approve</span>
                            </button>

                            <button
                              type="button"
                              className={`${styles.actionBtn} ${styles.rejectBtn}`}
                              onClick={() => onReject(req)}
                              title="Reject request"
                            >
                              <XCircle size={13} />
                              <span>Reject</span>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
