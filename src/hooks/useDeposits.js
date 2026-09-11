"use client";
import { useState, useCallback, useEffect, useRef } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { toast } from "sonner";
import {
  fetchDepositStats,
  fetchDeposits,
  fetchDepositById,
} from "@/api/deposits";

export function useDeposits() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  // Read initial filter values from URL query parameters (Phase 3)
  const urlPage = parseInt(searchParams?.get("page") || "1", 10) || 1;
  const urlLimit = parseInt(searchParams?.get("limit") || "20", 10) || 20;
  const urlStatus = searchParams?.get("status") || "ALL";
  const urlChain = searchParams?.get("chain") || "ALL";
  const urlSearch = searchParams?.get("search") || "";

  // KPI Stats state
  const [stats, setStats] = useState({
    total_volume_usdt: 0,
    completed_orders: 0,
    pending_orders: 0,
    failed_orders: 0,
    total_orders: 0,
    success_rate_percent: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  // Deposits table state
  const [deposits, setDeposits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    page: urlPage,
    limit: urlLimit,
    total: 0,
    totalPages: 1,
  });

  // Filter state initialized from URL
  const [filters, setFilters] = useState({
    status: urlStatus,
    chain: urlChain,
    search: urlSearch,
    page: urlPage,
    limit: urlLimit,
  });

  // Auto-refresh state (Phase 6: 30s auto-refresh toggle)
  const [autoRefresh, setAutoRefresh] = useState(false);

  // Drawer & Single deposit state
  const [selectedDeposit, setSelectedDeposit] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const isRefreshingRef = useRef(false);

  // URL Synchronization helper
  const syncUrlParams = useCallback((newFilters) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();

    if (newFilters.page && newFilters.page > 1) params.set("page", String(newFilters.page));
    if (newFilters.limit && newFilters.limit !== 20) params.set("limit", String(newFilters.limit));
    if (newFilters.status && newFilters.status !== "ALL") params.set("status", newFilters.status);
    if (newFilters.chain && newFilters.chain !== "ALL") params.set("chain", newFilters.chain);
    if (newFilters.search && newFilters.search.trim()) params.set("search", newFilters.search.trim());

    const queryString = params.toString();
    const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;
    router.replace(targetUrl, { scroll: false });
  }, [pathname, router]);

  // Fetch KPI Stats
  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const data = await fetchDepositStats();
      if (data) {
        setStats(data);
      }
    } catch (err) {
      console.error("Failed to load deposit stats:", err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // Fetch Paginated Deposits
  const loadDeposits = useCallback(async (customFilters) => {
    setLoading(true);
    setError(null);
    const activeFilters = customFilters || filtersRef.current;
    try {
      const result = await fetchDeposits(activeFilters);
      if (result) {
        setDeposits(result.items || []);
        const total = result.total || 0;
        const limit = result.limit || activeFilters.limit || 20;
        const page = result.page || activeFilters.page || 1;
        setPagination({
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        });
      }
    } catch (err) {
      console.error("Failed to load deposits list:", err);
      setError(err.message || "Failed to load deposits data");
      toast.error(err.message || "Failed to load deposits data");
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadDeposits();
  }, [filters.page, filters.limit, filters.status, filters.chain, filters.search, loadDeposits]);

  // Auto-refresh interval (30s)
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      loadStats();
      loadDeposits();
    }, 30000);
    return () => clearInterval(interval);
  }, [autoRefresh, loadStats, loadDeposits]);

  // Filter setters
  const setFilter = useCallback((key, value) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key !== "page") {
        next.page = 1;
      }
      syncUrlParams(next);
      return next;
    });
  }, [syncUrlParams]);

  const setPage = useCallback((newPage) => {
    setFilters((prev) => {
      const next = { ...prev, page: newPage };
      syncUrlParams(next);
      return next;
    });
  }, [syncUrlParams]);

  const setLimit = useCallback((newLimit) => {
    setFilters((prev) => {
      const next = { ...prev, limit: newLimit, page: 1 };
      syncUrlParams(next);
      return next;
    });
  }, [syncUrlParams]);

  const toggleAutoRefresh = useCallback(() => {
    setAutoRefresh((prev) => {
      const next = !prev;
      toast.info(next ? "Auto-refresh enabled (every 30s)" : "Auto-refresh disabled");
      return next;
    });
  }, []);

  // Manual refresh button handler
  const refresh = useCallback(async () => {
    if (isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    const toastId = toast.loading("Refreshing crypto deposits...");
    try {
      await Promise.all([loadStats(), loadDeposits()]);
      toast.success("Deposits updated", { id: toastId });
    } catch (err) {
      toast.error("Failed to refresh data", { id: toastId });
    } finally {
      isRefreshingRef.current = false;
    }
  }, [loadStats, loadDeposits]);

  // Open transaction detail drawer
  const openDrawer = useCallback(async (depositOrId) => {
    setIsDrawerOpen(true);
    const depositId = typeof depositOrId === "object" ? depositOrId.id : depositOrId;

    if (typeof depositOrId === "object" && depositOrId) {
      setSelectedDeposit(depositOrId);
    }

    setDetailLoading(true);
    try {
      const fullDetail = await fetchDepositById(depositId);
      if (fullDetail) {
        setSelectedDeposit(fullDetail);
      }
    } catch (err) {
      console.error("Failed to fetch deposit details:", err);
      toast.error("Could not load full transaction details");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
    setTimeout(() => {
      setSelectedDeposit(null);
    }, 250);
  }, []);

  return {
    stats,
    statsLoading,
    deposits,
    loading,
    error,
    pagination,
    filters,
    setFilter,
    setPage,
    setLimit,
    autoRefresh,
    toggleAutoRefresh,
    refresh,
    selectedDeposit,
    detailLoading,
    isDrawerOpen,
    openDrawer,
    closeDrawer,
  };
}
