"use client";
import React, { useState } from "react";
import styles from "../deposits.module.scss";
import {
  Copy,
  Check,
  ExternalLink,
  Eye,
  Coins,
  Inbox,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import Link from "next/link";
import TableSkeleton from "@/components/tableSkeleton";

// Blockchain explorer URL resolver
export function getExplorerTxUrl(chain, txHash) {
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

// Truncate helper
export function truncateMiddle(str, frontChars = 6, backChars = 4) {
  if (!str) return "—";
  if (str.length <= frontChars + backChars + 3) return str;
  return `${str.slice(0, frontChars)}...${str.slice(-backChars)}`;
}

export default function DepositsTable({
  deposits = [],
  loading = false,
  onViewDetail,
}) {
  const [copiedId, setCopiedId] = useState(null);

  const handleCopy = (text, idKey, label = "Copied to clipboard") => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedId(idKey);
    toast.success(label);
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  const formatDate = (isoString) => {
    if (!isoString) return "—";
    try {
      return format(new Date(isoString), "dd MMM yyyy, hh:mm a");
    } catch {
      return isoString;
    }
  };

  const renderStatusBadge = (status) => {
    const s = (status || "").toUpperCase();
    if (s === "COMPLETED" || s === "PAID" || s === "SUCCESS") {
      return (
        <span className={`${styles.statusBadge} ${styles.completed}`}>
          <span className={styles.statusDot} />
          {s === "PAID" ? "Paid" : "Completed"}
        </span>
      );
    }
    if (s === "WAITING_PAYMENT" || s === "CREATED" || s === "PENDING") {
      return (
        <span className={`${styles.statusBadge} ${styles.waitingPayment}`}>
          <span className={styles.statusDot} />
          {s === "CREATED" ? "Created" : s === "PENDING" ? "Pending" : "Waiting Payment"}
        </span>
      );
    }
    if (s === "EXPIRED") {
      return (
        <span className={`${styles.statusBadge} ${styles.failed}`} style={{ color: "#f87171", background: "rgba(239, 68, 68, 0.12)" }}>
          <span className={styles.statusDot} style={{ background: "#ef4444" }} />
          Expired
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

  if (loading) {
    return (
      <div className={styles.tableCard}>
        <div style={{ padding: "12px 18px" }}>
          <TableSkeleton rows={8} columns={9} />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.tableCard}>
      <div className={styles.tableResponsive}>
        <table className={styles.depositsTable}>
          <thead>
            <tr>
              <th>Order ID</th>
              <th>User</th>
              <th>Plan</th>
              <th>Amount</th>
              <th>Network</th>
              <th>Tx Hash</th>
              <th>Status</th>
              <th>Date</th>
              <th style={{ textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {deposits.length === 0 ? (
              <tr>
                <td colSpan={9}>
                  <div className={styles.emptyState}>
                    <div className={styles.emptyIcon}>
                      <Inbox size={24} />
                    </div>
                    <span className={styles.emptyTitle}>No crypto deposits found</span>
                    <p className={styles.emptyDesc}>
                      There are no deposit transactions matching your current filter criteria.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              deposits.map((item) => {
                const orderId = item.cregis_order_id || item.invoice_number || item.id;
                const explorerUrl = getExplorerTxUrl(item.chain, item.tx_hash);
                let userEmail = item.users?.email || item.user?.email || item.email || "";
                let userName = item.users?.full_name || item.user?.full_name || "";

                if (!userEmail && item.webhook_payload) {
                  try {
                    const rawData = item.webhook_payload.data;
                    const parsed = typeof rawData === "string" ? JSON.parse(rawData) : rawData;
                    if (parsed?.payer_email) {
                      userEmail = parsed.payer_email;
                      userName = parsed.payer_id || userEmail.split("@")[0];
                    }
                  } catch (_) {}
                }
                if (!userName) userName = userEmail ? userEmail.split("@")[0] : "Anonymous User";
                const planName = item.subscription_plans?.name || item.plan_name || item.tier || item.plan;

                return (
                  <tr key={item.id}>
                    {/* Order ID with 1-click copy */}
                    <td>
                      <div className={styles.orderIdCell}>
                        <span title={orderId}>{truncateMiddle(orderId, 10, 4)}</span>
                        <button
                          type="button"
                          className={styles.copyBtn}
                          onClick={() => handleCopy(orderId, `order_${item.id}`, "Order ID copied")}
                          title="Copy Order ID"
                        >
                          {copiedId === `order_${item.id}` ? (
                            <Check size={12} color="var(--success)" />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* User info with link to user management */}
                    <td>
                      <div className={styles.userCell}>
                        {userEmail ? (
                          <Link
                            href={`/user?search=${encodeURIComponent(userEmail)}`}
                            className={styles.userName}
                            title="View user in User Management"
                          >
                            {userName}
                          </Link>
                        ) : (
                          <span className={styles.userName}>{userName}</span>
                        )}
                        {userEmail && <span className={styles.userEmail}>{userEmail}</span>}
                      </div>
                    </td>

                    {/* Subscription Plan or Direct Deposit */}
                    <td>
                      {planName ? (
                        <span className={styles.planBadge}>{planName}</span>
                      ) : (
                        <span className={`${styles.planBadge} ${styles.directDeposit}`}>
                          Direct Deposit
                        </span>
                      )}
                    </td>

                    {/* Amount & Currency */}
                    <td>
                      <div className={styles.amountCell}>
                        <span className={styles.cryptoIcon}>
                          <Coins size={12} />
                        </span>
                        <span>
                          {Number(item.amount || 0).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          {item.currency || "USDT"}
                        </span>
                      </div>
                    </td>

                    {/* Network Badge */}
                    <td>{renderNetworkBadge(item.chain)}</td>

                    {/* Tx Hash with explorer link */}
                    <td>
                      <div className={styles.txHashCell}>
                        {item.tx_hash ? (
                          <>
                            <a
                              href={explorerUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.txLink}
                              title="Open in Blockchain Explorer"
                            >
                              <span>{truncateMiddle(item.tx_hash, 5, 4)}</span>
                              <ExternalLink size={12} />
                            </a>
                            <button
                              type="button"
                              className={styles.copyBtn}
                              onClick={() =>
                                handleCopy(item.tx_hash, `tx_${item.id}`, "Tx Hash copied")
                              }
                              title="Copy Tx Hash"
                            >
                              {copiedId === `tx_${item.id}` ? (
                                <Check size={11} color="var(--success)" />
                              ) : (
                                <Copy size={11} />
                              )}
                            </button>
                          </>
                        ) : (
                          <span className={styles.noTx}>— Pending</span>
                        )}
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td>{renderStatusBadge(item.status)}</td>

                    {/* Formatted Datetime */}
                    <td>
                      <span className={styles.dateCell}>
                        {formatDate(item.created_at)}
                      </span>
                    </td>

                    {/* Actions button opening drawer */}
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className={styles.actionViewBtn}
                        onClick={() => onViewDetail(item)}
                        title="View payment details"
                      >
                        <Eye size={13} />
                        <span>View</span>
                      </button>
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
