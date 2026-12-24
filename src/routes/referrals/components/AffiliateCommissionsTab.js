"use client";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import styles from "../referrals.module.scss";
import { fetchAdminCommissions } from "@/services/adminAffiliateService";
import TableSkeleton from "@/components/tableSkeleton";
import NoDataFound from "@/components/noDataFound";
import PagePagination from "@/components/pagePagination";
import { Search, RefreshCw, DollarSign, TrendingUp, CheckCircle, Clock, FileSpreadsheet, Percent, Layers, PlusCircle, Phone } from "lucide-react";
import ManualCommissionModal from "./ManualCommissionModal";
import { toast } from "sonner";
import * as XLSX from "xlsx";

export default function AffiliateCommissionsTab() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [manualCommissionOpen, setManualCommissionOpen] = useState(false);

  const [commissions, setCommissions] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const loadCommissions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAdminCommissions({
        page,
        limit,
        search: debouncedSearch,
        status: statusFilter,
      });

      const list =
        res?.commissions ||
        res?.items ||
        res?.data?.commissions ||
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

      setCommissions(Array.isArray(list) ? list : []);
      setTotalRecords(total);
    } catch (err) {
      console.error("Failed to load affiliate commissions:", err);
      setError(err.message || "Failed to load commissions data");
      toast.error("Failed to load commissions.");
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter]);

  useEffect(() => {
    loadCommissions();
  }, [loadCommissions]);

  // Aggregate KPI stats
  const kpiStats = useMemo(() => {
    let totalVol = 0;
    let paidVol = 0;
    let pendingVol = 0;
    let paidCount = 0;

    commissions.forEach((item) => {
      const amt = Number(item.amount || item.commission_amount || item.usd_amount || 0);
      const s = (item.status || "COMPLETED").toUpperCase();
      totalVol += amt;
      if (s === "PAID" || s === "COMPLETED" || s === "APPROVED") {
        paidVol += amt;
        paidCount += 1;
      } else if (s === "PENDING" || s === "PROCESSING") {
        pendingVol += amt;
      }
    });

    return {
      totalCount: totalRecords || commissions.length,
      totalVolume: totalVol,
      paidVolume: paidVol,
      pendingVolume: pendingVol,
      paidRate: commissions.length ? Math.round((paidCount / commissions.length) * 100) : 100,
    };
  }, [commissions, totalRecords]);

  // Export to Excel
  const handleExportExcel = () => {
    if (!commissions || commissions.length === 0) {
      toast.error("No commissions to export.");
      return;
    }

    try {
      const rows = commissions.map((c, index) => {
        const affiliate = c.affiliate_user || c.affiliate || {};
        const referee = c.referee_user || c.referee || c.referred_user || {};
        const affEmail = c.affiliate_email || affiliate.email || "—";
        const affPhone = affiliate.phone_number || c.affiliate_phone || c.phone_number || "—";
        const affName =
          `${affiliate.first_name || ""} ${affiliate.last_name || ""}`.trim() ||
          c.affiliate_name ||
          affEmail;
        const refEmail = c.referred_user_email || referee.email || "—";
        const refPhone = referee.phone_number || c.referee_phone || c.referred_user_phone || "—";
        const refName =
          `${referee.first_name || ""} ${referee.last_name || ""}`.trim() ||
          c.referred_user_name ||
          c.referee_name ||
          refEmail;

        return {
          "Sr No.": (page - 1) * limit + index + 1,
          "Commission ID": c.id || `COMM-${index + 1}`,
          "Affiliate Name": affName,
          "Affiliate Email": affEmail,
          "Affiliate Phone": affPhone,
          "Referee Name": refName,
          "Referee Email": refEmail,
          "Referee Phone": refPhone,
          "Plan / Source": c.plan_name || c.tier_name || c.source || "Subscription Plan",
          "Order Amount ($)": Number(c.order_amount || c.base_amount || 0).toFixed(2),
          "Commission Rate (%)": c.rate_percent || c.commission_rate || c.rate || 20,
          "Commission Earned ($)": Number(c.amount || c.commission_amount || 0).toFixed(2),
          "Status": (c.status || "COMPLETED").toUpperCase(),
          "Date": c.created_at ? new Date(c.created_at).toLocaleString() : "—",
        };
      });

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Commissions");
      XLSX.writeFile(wb, `Affiliate_Commissions_${new Date().toISOString().slice(0, 10)}.xlsx`);
      toast.success("Commissions exported to Excel!");
    } catch (err) {
      console.error("Export error:", err);
      toast.error("Failed to export commissions.");
    }
  };

  return (
    <div className={styles.tabContentWrap}>
      {/* Top Summary KPI Cards */}
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiIconWrap} style={{ background: "rgba(var(--primary-rgb), 0.12)", color: "var(--primary)" }}>
            <DollarSign size={20} />
          </div>
          <div className={styles.kpiMeta}>
            <span className={styles.kpiLabel}>Total Commissions</span>
            <h3 className={styles.kpiValue}>
              ${kpiStats.totalVolume.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <span className={styles.kpiSub}>{kpiStats.totalCount} total commission entries</span>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiIconWrap} style={{ background: "rgba(var(--primary-rgb), 0.12)", color: "var(--primary-hover)" }}>
            <CheckCircle size={20} />
          </div>
          <div className={styles.kpiMeta}>
            <span className={styles.kpiLabel}>Paid Out to Affiliates</span>
            <h3 className={styles.kpiValue}>
              ${kpiStats.paidVolume.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <span className={styles.kpiSub}>{kpiStats.paidRate}% settled payout rate</span>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiIconWrap} style={{ background: "rgba(245, 158, 11, 0.12)", color: "#F59E0B" }}>
            <Clock size={20} />
          </div>
          <div className={styles.kpiMeta}>
            <span className={styles.kpiLabel}>Pending Balance</span>
            <h3 className={styles.kpiValue}>
              ${kpiStats.pendingVolume.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <span className={styles.kpiSub}>Awaiting withdrawal settlement</span>
          </div>
        </div>
      </div>

      {/* Filter & Action Controls Bar */}
      <div className={styles.commissionsToolbar}>
        <div className={styles.searchBoxWrap}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search by affiliate name, email, or referee..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className={styles.filterGroup}>
          <select
            className={styles.statusSelect}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="PAID">Paid</option>
            <option value="PENDING">Pending</option>
          </select>

          <button
            type="button"
            className={styles.giveCommissionBtn}
            onClick={() => setManualCommissionOpen(true)}
            title="Give extra manual commission to an affiliate"
          >
            <PlusCircle size={15} />
            <span>Give Extra Commission</span>
          </button>

          <button
            type="button"
            className={styles.exportExcelBtn}
            onClick={handleExportExcel}
            disabled={loading || commissions.length === 0}
            title="Export to Excel"
          >
            <FileSpreadsheet size={15} />
            <span>Export Excel</span>
          </button>

          <button
            type="button"
            className={styles.refreshBtn}
            onClick={loadCommissions}
            disabled={loading}
            title="Refresh list"
          >
            <RefreshCw size={14} className={loading ? styles.spin : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Commissions Table */}
      <div className={styles.tableCard}>
        <div className={styles.tableResponsive}>
          <table className={styles.customTable}>
            <thead>
              <tr>
                <th>Sr No.</th>
                <th>Affiliate (Referrer)</th>
                <th>Referred User (Referee)</th>
                <th>Triggering Plan</th>
                <th>Commission Rate</th>
                <th>Amount Earned</th>
                <th>Status</th>
                <th>Date & Time</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableSkeleton cols={8} rows={6} />
              ) : commissions.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: "48px 16px" }}>
                    <NoDataFound message="No affiliate commissions found matching the current criteria." />
                  </td>
                </tr>
              ) : (
                commissions.map((item, index) => {
                  const affiliate = item.affiliate_user || item.affiliate || {};
                  const referee = item.referee_user || item.referee || item.referred_user || {};
                  const affEmail = item.affiliate_email || affiliate.email || "";
                  const affName =
                    `${affiliate.first_name || ""} ${affiliate.last_name || ""}`.trim() ||
                    item.affiliate_name ||
                    affEmail ||
                    "Affiliate User";
                  const refEmail = item.referred_user_email || referee.email || "";
                  const refName =
                    `${referee.first_name || ""} ${referee.last_name || ""}`.trim() ||
                    item.referred_user_name ||
                    item.referee_name ||
                    refEmail ||
                    "Referred User";
                  const amt = Number(item.amount || item.commission_amount || 0).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  });
                  const rate = item.rate_percent || item.commission_rate || item.rate || 20;
                  const status = (item.status || "COMPLETED").toUpperCase();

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
                          <span className={styles.userName}>{affName}</span>
                          {affEmail && <span className={styles.userEmail}>{affEmail}</span>}
                          {(affiliate.phone_number || item.affiliate_phone || item.phone_number) && (
                            <span className={styles.userPhone}>
                              <Phone size={11} />
                              {affiliate.phone_number || item.affiliate_phone || item.phone_number}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Referee User */}
                      <td>
                        <div className={styles.userCell}>
                          <span className={styles.userName}>{refName}</span>
                          {refEmail && <span className={styles.userEmail}>{refEmail}</span>}
                          {(referee.phone_number || item.referee_phone || item.referred_user_phone) && (
                            <span className={styles.userPhone}>
                              <Phone size={11} />
                              {referee.phone_number || item.referee_phone || item.referred_user_phone}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Plan / Source */}
                      <td>
                        <span className={styles.planBadge}>
                          <Layers size={12} />
                          {item.plan_name || item.tier_name || item.source || "Subscription Tier"}
                        </span>
                      </td>

                      {/* Commission Rate */}
                      <td>
                        <span className={styles.ratePill}>
                          <Percent size={11} />
                          {rate}%
                        </span>
                      </td>

                      {/* Commission Amount */}
                      <td>
                        <span className={styles.amountEarned}>
                          +${amt} <small>USDT</small>
                        </span>
                      </td>

                      {/* Status Badge */}
                      <td>
                        <span className={`${styles.statusBadge} ${status === "PAID" || status === "COMPLETED" || status === "APPROVED" ? styles.statusApproved : status === "PENDING" ? styles.statusPending : styles.statusDefault}`}>
                          {status}
                        </span>
                      </td>

                      {/* Date */}
                      <td>
                        <span className={styles.dateText}>
                          {item.created_at ? new Date(item.created_at).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          }) : "—"}
                        </span>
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

      {/* Manual Extra Commission Modal */}
      <ManualCommissionModal
        isOpen={manualCommissionOpen}
        onClose={() => setManualCommissionOpen(false)}
        onSuccess={loadCommissions}
      />
    </div>
  );
}
