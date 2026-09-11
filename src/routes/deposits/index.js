"use client";
import React, { useState, useEffect, useCallback } from "react";
import styles from "./deposits.module.scss";
import {
  fetchDepositStats,
  fetchDepositsList,
  fetchDepositDetail,
} from "@/services/adminDepositService";
import DepositKpiCards from "./components/DepositKpiCards";
import DepositFilters from "./components/DepositFilters";
import DepositsTable from "./components/DepositsTable";
import DepositAuditModal from "./components/DepositAuditModal";
import PagePagination from "@/components/pagePagination";
import { Coins, AlertCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export default function DepositsPage() {
  // 1. Filters & Pagination State
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [chainFilter, setChainFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // 2. Data State
  const [stats, setStats] = useState(null);
  const [deposits, setDeposits] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState(null);

  // 3. Modal & Auto-Refresh State
  const [selectedDeposit, setSelectedDeposit] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);

  // 4. Debounce Search Input (300ms delay)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1); // Reset to page 1 on new search
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // 5. Fetch Deposits Table Data on Filter/Page Change
  const loadDeposits = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchDepositsList({
        page,
        limit,
        status: statusFilter,
        chain: chainFilter,
        search: debouncedSearch,
      });
      if (res?.success) {
        setDeposits(res.data?.items || []);
        setTotalRecords(res.data?.total || 0);
      } else if (res?.items) {
        setDeposits(res.items);
        setTotalRecords(res.total || 0);
      }
    } catch (err) {
      console.error("Failed to load deposits:", err);
      setError(err.message || "Failed to load deposits data");
      toast.error("Failed to fetch deposits data");
    } finally {
      setLoading(false);
    }
  }, [page, limit, statusFilter, chainFilter, debouncedSearch]);

  // 6. Fetch KPI Stats
  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await fetchDepositStats();
      if (res?.success) {
        setStats(res.data);
      } else if (res && typeof res.total_volume_usdt !== "undefined") {
        setStats(res);
      }
    } catch (err) {
      console.error("Failed to load stats:", err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadDeposits();
  }, [loadDeposits]);

  // 7. Live 30-Second Auto Refresh Timer
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      loadDeposits();
      loadStats();
    }, 30000);
    return () => clearInterval(interval);
  }, [autoRefresh, loadDeposits, loadStats]);

  // 8. Open Webhook Audit Modal handler
  const handleOpenAuditModal = async (depositId) => {
    try {
      const res = await fetchDepositDetail(depositId);
      if (res?.success) {
        setSelectedDeposit(res.data);
        setIsDetailModalOpen(true);
      } else if (res?.id) {
        setSelectedDeposit(res);
        setIsDetailModalOpen(true);
      }
    } catch (err) {
      console.error("Failed to load deposit detail:", err);
      toast.error("Failed to load deposit detail");
    }
  };

  const handleFilterChange = (key, val) => {
    if (key === "status") setStatusFilter(val);
    if (key === "chain") setChainFilter(val);
    if (key === "search") setSearchQuery(val);
    setPage(1);
  };

  const handleLimitChange = (newLimit) => {
    setLimit(Number(newLimit));
    setPage(1);
  };

  const handleToggleAutoRefresh = () => {
    setAutoRefresh((prev) => {
      const next = !prev;
      toast.info(next ? "Auto-refresh enabled (every 30s)" : "Auto-refresh disabled");
      return next;
    });
  };

  const handleManualRefresh = async () => {
    const toastId = toast.loading("Refreshing deposits data...");
    try {
      await Promise.all([loadStats(), loadDeposits()]);
      toast.success("Deposits updated", { id: toastId });
    } catch (err) {
      toast.error("Failed to refresh data", { id: toastId });
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalRecords / limit));

  return (
    <div className={styles.container}>
      {/* Top Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <span className={styles.titleIcon}>
              <Coins size={20} />
            </span>
            Crypto Deposits & Payments
          </h1>
          <p className={styles.pageSubtitle}>
            Monitor Cregis crypto deposits, user subscription payments, and multi-chain settlement statuses.
          </p>
        </div>
      </div>

      {/* Network Error Banner */}
      {error && (
        <div
          style={{
            background: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            borderRadius: 12,
            padding: "12px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            color: "#fca5a5",
            fontSize: 13.5,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <AlertCircle size={18} color="#ef4444" />
            <span>Unable to reach remote server: {error}. Displaying local database records.</span>
          </div>
          <button
            type="button"
            onClick={handleManualRefresh}
            style={{
              background: "#1c1c1c",
              border: "1px solid #333333",
              color: "#ffffff",
              borderRadius: 6,
              padding: "6px 12px",
              cursor: "pointer",
              fontSize: 12.5,
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <RefreshCw size={12} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* KPI Cards Row (4 Cols) */}
      <DepositKpiCards stats={stats} loading={statsLoading} />

      {/* Filter & Search Toolbar */}
      <DepositFilters
        filters={{
          status: statusFilter,
          chain: chainFilter,
          search: searchQuery,
          page,
          limit,
        }}
        onFilterChange={handleFilterChange}
        onLimitChange={handleLimitChange}
        onRefresh={handleManualRefresh}
        autoRefresh={autoRefresh}
        onToggleAutoRefresh={handleToggleAutoRefresh}
        loading={loading}
        totalCount={totalRecords}
      />

      {/* Data Table */}
      <DepositsTable
        deposits={deposits}
        loading={loading}
        onViewDetail={(item) => handleOpenAuditModal(item.id)}
      />

      {/* Pagination Controls */}
      {totalRecords > 0 && (
        <PagePagination
          currentPage={page}
          totalPages={totalPages}
          itemsPerPage={limit}
          totalItems={totalRecords}
          onPageChange={setPage}
        />
      )}

      {/* Step 4: Webhook Audit Modal */}
      {isDetailModalOpen && selectedDeposit && (
        <DepositAuditModal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          deposit={selectedDeposit}
        />
      )}
    </div>
  );
}
