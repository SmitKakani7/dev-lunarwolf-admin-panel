"use client";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import styles from "../referrals.module.scss";
import {
  fetchAdminWithdrawals,
  approveAdminWithdrawal,
  rejectAdminWithdrawal,
} from "@/services/adminAffiliateService";
import ApproveWithdrawalModal from "./ApproveWithdrawalModal";
import RejectWithdrawalModal from "./RejectWithdrawalModal";
import TableSkeleton from "@/components/tableSkeleton";
import NoDataFound from "@/components/noDataFound";
import PagePagination from "@/components/pagePagination";
import {
  Search,
  RefreshCw,
  Wallet,
  Clock,
  CheckCircle,
  XCircle,
  ShieldCheck,
  AlertTriangle,
  Copy,
  Check,
  ExternalLink,
  DollarSign,
  ArrowUpRight,
  Phone,
  FileSpreadsheet,
} from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";

export default function AffiliateWithdrawalsTab() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [withdrawals, setWithdrawals] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Modal State
  const [selectedWithdrawalForApprove, setSelectedWithdrawalForApprove] = useState(null);
  const [selectedWithdrawalForReject, setSelectedWithdrawalForReject] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Copy state tracker
  const [copiedId, setCopiedId] = useState(null);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const loadWithdrawals = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAdminWithdrawals({
        page,
        limit,
        status: statusFilter,
        search: debouncedSearch,
      });

      const list =
        res?.withdrawals ||
        res?.items ||
        res?.data?.withdrawals ||
        res?.data?.items ||
        (Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []);

      const total =
        typeof res?.total === "number"
          ? res.total
          : typeof res?.data?.total === "number"
          ? res.data.total
          : typeof res?.count === "number"
          ? res.count
          : list.length;

      setWithdrawals(Array.isArray(list) ? list : []);
      setTotalRecords(total);
    } catch (err) {
      console.error("Failed to load affiliate withdrawals:", err);
      setError(err.message || "Failed to load withdrawals data");
      toast.error("Failed to fetch withdrawal requests.");
    } finally {
      setLoading(false);
    }
  }, [page, limit, statusFilter, debouncedSearch]);

  useEffect(() => {
    loadWithdrawals();
  }, [loadWithdrawals]);

  // Handle Approve Action
  const handleConfirmApprove = async (withdrawalId, { tx_hash }) => {
    setActionLoading(true);
    try {
      const res = await approveAdminWithdrawal(withdrawalId, { tx_hash });
      toast.success(res.message || "Withdrawal approved successfully!");
      setSelectedWithdrawalForApprove(null);
      loadWithdrawals();
    } catch (err) {
      toast.error(err.message || "Failed to approve withdrawal.");
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Reject Action
  const handleConfirmReject = async (withdrawalId, { reason }) => {
    setActionLoading(true);
    try {
      const res = await rejectAdminWithdrawal(withdrawalId, { reason });
      toast.success(res.message || "Withdrawal rejected and balance refunded!");
      setSelectedWithdrawalForReject(null);
      loadWithdrawals();
    } catch (err) {
      toast.error(err.message || "Failed to reject withdrawal.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCopyText = (text, id) => {
    if (text) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success("Copied to clipboard!");
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  // Export to Excel
  const handleExportExcel = () => {
    if (!withdrawals || withdrawals.length === 0) {
      toast.error("No withdrawals to export.");
      return;
    }

    try {
      const rows = withdrawals.map((w, index) => {
        const user = w.users || w.user || w.affiliate || {};
        const userEmail = w.affiliate_email || w.email || user.email || "—";
        const userPhone = user.phone_number || w.affiliate_phone || w.phone_number || "—";
        const userName =
          `${user.first_name || ""} ${user.last_name || ""}`.trim() ||
          w.affiliate_name ||
          w.name ||
          userEmail;

        return {
          "Sr No.": (page - 1) * limit + index + 1,
          "Withdrawal ID": w.id || `WD-${index + 1}`,
          "Affiliate Name": userName,
          "Affiliate Email": userEmail,
          "Contact Number": userPhone,
          "Amount ($)": Number(w.amount || w.usd_amount || 0).toFixed(2),
          "Currency": w.currency || "USDT",
          "Crypto Network": w.network || w.chain || "TRC20",
          "Destination Address": w.wallet_address || w.destination_address || "—",
          "Status": (w.status || "PENDING").toUpperCase(),
          "Transaction Hash": w.tx_hash || w.transaction_hash || "—",
          "Rejection Reason": w.rejection_reason || w.reason || "—",
          "Requested Date": w.created_at ? new Date(w.created_at).toLocaleString() : "—",
        };
      });

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Withdrawals");
      XLSX.writeFile(wb, `Affiliate_Withdrawals_${new Date().toISOString().slice(0, 10)}.xlsx`);
      toast.success("Withdrawals exported to Excel!");
    } catch (err) {
      console.error("Export error:", err);
      toast.error("Failed to export withdrawals.");
    }
  };

  // KPI counters
  const kpiStats = useMemo(() => {
    let pendingCount = 0;
    let pendingVol = 0;
    let approvedVol = 0;
    let rejectedCount = 0;

    withdrawals.forEach((w) => {
      const amt = Number(w.amount || w.usd_amount || 0);
      const s = (w.status || "PENDING").toUpperCase();
      if (s === "PENDING" || s === "PROCESSING") {
        pendingCount += 1;
        pendingVol += amt;
      } else if (s === "APPROVED" || s === "COMPLETED" || s === "PAID") {
        approvedVol += amt;
      } else if (s === "REJECTED" || s === "FAILED") {
        rejectedCount += 1;
      }
    });

    return {
      totalRequests: totalRecords || withdrawals.length,
      pendingCount,
      pendingVol,
      approvedVol,
      rejectedCount,
    };
  }, [withdrawals, totalRecords]);

  return (
    <div className={styles.tabContentWrap}>
      {/* Top KPI Cards */}
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiIconWrap} style={{ background: "rgba(245, 158, 11, 0.12)", color: "#F59E0B" }}>
            <Clock size={20} />
          </div>
          <div className={styles.kpiMeta}>
            <span className={styles.kpiLabel}>Pending Approvals</span>
            <h3 className={styles.kpiValue}>
              ${kpiStats.pendingVol.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <span className={styles.kpiSub}>{kpiStats.pendingCount} pending requests awaiting payout</span>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiIconWrap} style={{ background: "rgba(var(--primary-rgb), 0.12)", color: "var(--primary)" }}>
            <CheckCircle size={20} />
          </div>
          <div className={styles.kpiMeta}>
            <span className={styles.kpiLabel}>Approved Payouts</span>
            <h3 className={styles.kpiValue}>
              ${kpiStats.approvedVol.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <span className={styles.kpiSub}>Successfully disbursed on-chain</span>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiIconWrap} style={{ background: "rgba(239, 68, 68, 0.12)", color: "#EF4444" }}>
            <XCircle size={20} />
          </div>
          <div className={styles.kpiMeta}>
            <span className={styles.kpiLabel}>Rejected Requests</span>
            <h3 className={styles.kpiValue}>{kpiStats.rejectedCount}</h3>
            <span className={styles.kpiSub}>Balances refunded to affiliates</span>
          </div>
        </div>
      </div>

      {/* Filter Toolbar & Status Pills */}
      <div className={styles.withdrawalsToolbar}>
        {/* Status Filter Pills */}
        <div className={styles.statusPillsWrap}>
          {[
            { key: "ALL", label: "All Requests" },
            { key: "PENDING", label: "Pending Payouts" },
            { key: "APPROVED", label: "Approved" },
            { key: "REJECTED", label: "Rejected" },
          ].map((pill) => (
            <button
              key={pill.key}
              type="button"
              className={`${styles.statusPillBtn} ${statusFilter === pill.key ? styles.activeStatusPill : ""}`}
              onClick={() => {
                setStatusFilter(pill.key);
                setPage(1);
              }}
            >
              <span>{pill.label}</span>
            </button>
          ))}
        </div>

        {/* Search & Refresh */}
        <div className={styles.rightControls}>
          <div className={styles.searchBoxWrap}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search by affiliate, wallet address, tx hash..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <button
            type="button"
            className={styles.exportExcelBtn}
            onClick={handleExportExcel}
            disabled={loading || withdrawals.length === 0}
            title="Export to Excel"
          >
            <FileSpreadsheet size={15} />
            <span>Export Excel</span>
          </button>

          <button
            type="button"
            className={styles.refreshBtn}
            onClick={loadWithdrawals}
            disabled={loading}
            title="Refresh withdrawal requests"
          >
            <RefreshCw size={14} className={loading ? styles.spin : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Withdrawals Data Table */}
      <div className={styles.tableCard}>
        <div className={styles.tableResponsive}>
          <table className={styles.customTable}>
            <thead>
              <tr>
                <th>Sr No.</th>
                <th>Affiliate User</th>
                <th>Payout Amount</th>
                <th>Crypto Network</th>
                <th>Destination Wallet Address</th>
                <th>Status</th>
                <th>Transaction Hash / Reason</th>
                <th>Request Date</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableSkeleton cols={9} rows={6} />
              ) : withdrawals.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: "center", padding: "48px 16px" }}>
                    <NoDataFound message="No withdrawal requests found matching the current criteria." />
                  </td>
                </tr>
              ) : (
                withdrawals.map((item, index) => {
                  const user = item.users || item.user || item.affiliate || {};
                  const userEmail = item.affiliate_email || item.email || user.email || "";
                  const userName =
                    `${user.first_name || ""} ${user.last_name || ""}`.trim() ||
                    item.affiliate_name ||
                    item.name ||
                    userEmail ||
                    "Affiliate User";
                  const amt = Number(item.amount || item.usd_amount || 0).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  });
                  const currency = item.currency || "USDT";
                  const network = item.network || item.chain || "TRC20";
                  const address = item.wallet_address || item.destination_address || item.to_address || "—";
                  const status = (item.status || "PENDING").toUpperCase();
                  const txHash = item.tx_hash || item.transaction_hash;
                  const reason = item.rejection_reason || item.reason;

                  const isPending = status === "PENDING" || status === "PROCESSING" || status === "WAITING";
                  const isApproved = status === "APPROVED" || status === "COMPLETED" || status === "PAID";
                  const isRejected = status === "REJECTED" || status === "FAILED";

                  return (
                    <tr key={item.id || index}>
                      <td>
                        <span className={styles.srNumber}>
                          #{(page - 1) * limit + index + 1}
                        </span>
                      </td>

                      {/* Affiliate User */}
                      <td>
                        <div className={styles.userCell}>
                          <span className={styles.userName}>{userName}</span>
                          {userEmail && <span className={styles.userEmail}>{userEmail}</span>}
                          {(user.phone_number || item.affiliate_phone || item.phone_number) && (
                            <span className={styles.userPhone}>
                              <Phone size={11} />
                              {user.phone_number || item.affiliate_phone || item.phone_number}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Amount */}
                      <td>
                        <span className={styles.withdrawalAmount}>
                          ${amt} <small>{currency}</small>
                        </span>
                      </td>

                      {/* Network */}
                      <td>
                        <span className={styles.networkBadge}>
                          {network}
                        </span>
                      </td>

                      {/* Destination Address */}
                      <td>
                        <div className={styles.addressCell}>
                          <code className={styles.addressShort} title={address}>
                            {address.length > 20
                              ? `${address.slice(0, 8)}...${address.slice(-6)}`
                              : address}
                          </code>
                          {address !== "—" && (
                            <button
                              type="button"
                              className={styles.miniCopyBtn}
                              onClick={() => handleCopyText(address, `addr-${item.id}`)}
                              title="Copy Full Address"
                            >
                              {copiedId === `addr-${item.id}` ? (
                                <Check size={12} color="var(--success)" />
                              ) : (
                                <Copy size={12} />
                              )}
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td>
                        <span
                          className={`${styles.statusBadge} ${
                            isApproved
                              ? styles.statusApproved
                              : isPending
                              ? styles.statusPending
                              : isRejected
                              ? styles.statusRejected
                              : styles.statusDefault
                          }`}
                        >
                          {status}
                        </span>
                      </td>

                      {/* Tx Hash / Reason */}
                      <td>
                        {isApproved && txHash ? (
                          <div className={styles.txHashCell}>
                            <code className={styles.txHashCode} title={txHash}>
                              {txHash.length > 18
                                ? `${txHash.slice(0, 7)}...${txHash.slice(-5)}`
                                : txHash}
                            </code>
                            <button
                              type="button"
                              className={styles.miniCopyBtn}
                              onClick={() => handleCopyText(txHash, `tx-${item.id}`)}
                              title="Copy Tx Hash"
                            >
                              {copiedId === `tx-${item.id}` ? (
                                <Check size={12} color="var(--success)" />
                              ) : (
                                <Copy size={12} />
                              )}
                            </button>
                          </div>
                        ) : isRejected && reason ? (
                          <span className={styles.rejectionReason} title={reason}>
                            {reason}
                          </span>
                        ) : isPending ? (
                          <span className={styles.pendingAwaitingText}>Awaiting Payout</span>
                        ) : (
                          <span className={styles.mutedDash}>—</span>
                        )}
                      </td>

                      {/* Date */}
                      <td>
                        <span className={styles.dateText}>
                          {item.created_at
                            ? new Date(item.created_at).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })
                            : "—"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: "right" }}>
                        {isPending ? (
                          <div className={styles.actionButtonsWrap}>
                            <button
                              type="button"
                              className={styles.approveBtn}
                              onClick={() => setSelectedWithdrawalForApprove(item)}
                              title="Approve and enter Tx Hash"
                            >
                              <ShieldCheck size={13} />
                              <span>Approve</span>
                            </button>

                            <button
                              type="button"
                              className={styles.rejectBtn}
                              onClick={() => setSelectedWithdrawalForReject(item)}
                              title="Reject and refund balance"
                            >
                              <XCircle size={13} />
                              <span>Reject</span>
                            </button>
                          </div>
                        ) : isApproved ? (
                          <span className={styles.settledBadge}>
                            <CheckCircle size={13} /> Settled
                          </span>
                        ) : (
                          <span className={styles.rejectedBadge}>
                            <XCircle size={13} /> Refunded
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && totalRecords > 0 && (
          <div className={styles.paginationRow}>
            <PagePagination
              currentPage={page}
              totalPages={Math.ceil(totalRecords / limit) || 1}
              itemsPerPage={limit}
              totalItems={totalRecords}
              onPageChange={(newPage) => setPage(newPage)}
            />
          </div>
        )}
      </div>

      {/* Modals */}
      <ApproveWithdrawalModal
        isOpen={Boolean(selectedWithdrawalForApprove)}
        onClose={() => setSelectedWithdrawalForApprove(null)}
        withdrawal={selectedWithdrawalForApprove}
        onConfirm={handleConfirmApprove}
        isLoading={actionLoading}
      />

      <RejectWithdrawalModal
        isOpen={Boolean(selectedWithdrawalForReject)}
        onClose={() => setSelectedWithdrawalForReject(null)}
        withdrawal={selectedWithdrawalForReject}
        onConfirm={handleConfirmReject}
        isLoading={actionLoading}
      />
    </div>
  );
}
