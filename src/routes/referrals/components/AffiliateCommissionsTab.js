"use client";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import styles from "../referrals.module.scss";
import { fetchAdminCommissions } from "@/services/adminAffiliateService";
import TableSkeleton from "@/components/tableSkeleton";
import NoDataFound from "@/components/noDataFound";
import PagePagination from "@/components/pagePagination";
import { Search, RefreshCw, DollarSign, TrendingUp, CheckCircle, Clock, FileSpreadsheet, Percent, Layers } from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";

export default function AffiliateCommissionsTab() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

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

      if (res?.items) {
        setCommissions(res.items);
        setTotalRecords(res.total || res.items.length);
      } else if (Array.isArray(res)) {
        setCommissions(res);
        setTotalRecords(res.length);
      } else {
        setCommissions([]);
        setTotalRecords(0);
      }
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
        const referee = c.referee_user || c.referee || {};
        return {
          "Sr No.": (page - 1) * limit + index + 1,
          "Commission ID": c.id || `COMM-${index + 1}`,
          "Affiliate Name": `${affiliate.first_name || ""} ${affiliate.last_name || ""}`.trim() || affiliate.email || "—",
          "Affiliate Email": affiliate.email || "—",
          "Referee Name": `${referee.first_name || ""} ${referee.last_name || ""}`.trim() || referee.email || "—",
          "Referee Email": referee.email || "—",
          "Plan / Source": c.plan_name || c.tier_name || c.source || "Subscription Plan",
          "Order Amount ($)": Number(c.order_amount || c.base_amount || 0).toFixed(2),
          "Commission Rate (%)": c.rate_percent || c.commission_rate || 20,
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
          <div className={styles.kpiIconWrap} style={{ background: "rgba(24, 201, 139, 0.12)", color: "#18C98B" }}>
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
          <div className={styles.kpiIconWrap} style={{ background: "rgba(32, 223, 154, 0.12)", color: "#20DF9A" }}>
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
                  <td colSpan={8}>
                    <NoDataFound message="No affiliate commissions found matching the current criteria." />
                  </td>
                </tr>
              ) : (
                commissions.map((item, index) => {
                  const affiliate = item.affiliate_user || item.affiliate || {};
                  const referee = item.referee_user || item.referee || {};
                  const affName = `${affiliate.first_name || ""} ${affiliate.last_name || ""}`.trim() || affiliate.email || "Affiliate User";
                  const refName = `${referee.first_name || ""} ${referee.last_name || ""}`.trim() || referee.email || "Referred User";
                  const amt = Number(item.amount || item.commission_amount || 0).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  });
                  const rate = item.rate_percent || item.commission_rate || 20;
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
                          {affiliate.email && <span className={styles.userEmail}>{affiliate.email}</span>}
                        </div>
                      </td>

                      {/* Referee User */}
                      <td>
                        <div className={styles.userCell}>
                          <span className={styles.userName}>{refName}</span>
                          {referee.email && <span className={styles.userEmail}>{referee.email}</span>}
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
        {!loading && totalRecords > limit && (
          <div className={styles.paginationRow}>
            <PagePagination
              currentPage={page}
              totalPages={Math.ceil(totalRecords / limit)}
              onPageChange={(newPage) => setPage(newPage)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
