"use client";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Search, RefreshCw, Eye, Mail } from "lucide-react";
import { toast } from "sonner";
import CommonTable from "@/components/commonTable";
import PagePagination from "@/components/pagePagination";
import {
  getAdminRequests,
  getAdminStrategies,
  updateAdminRequestStatus,
} from "@/api/marketplace";
import {
  REQUEST_STATUS_OPTIONS,
  getRequestStatusLabel,
  formatMarketplaceDate,
  extractPaginatedData,
} from "@/utils/marketplaceHelpers";
import RequestDetailDrawer from "./RequestDetailDrawer";
import styles from "../marketplace.module.scss";

const ITEMS_PER_PAGE = 15;

function getStatusSelectClass(status) {
  switch (String(status || "").toLowerCase()) {
    case "in_review":
      return styles.reqStatusSelectInReview;
    case "approved":
      return styles.reqStatusSelectApproved;
    case "rejected":
      return styles.reqStatusSelectRejected;
    default:
      return styles.reqStatusSelectPending;
  }
}

export default function RequestsTab() {
  const [requests, setRequests] = useState([]);
  const [strategies, setStrategies] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [debouncedEmail, setDebouncedEmail] = useState("");
  const [strategyFilter, setStrategyFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedRequest, setSelectedRequest] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedEmail(emailInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [emailInput]);

  const loadStrategiesDropdown = useCallback(async () => {
    try {
      const res = await getAdminStrategies({ page: 1, limit: 100 });
      const data = extractPaginatedData(res);
      setStrategies(data.items);
    } catch {
      // Non-blocking dropdown load
    }
  }, []);

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: ITEMS_PER_PAGE };
      if (debouncedSearch) params.search = debouncedSearch;
      if (debouncedEmail) params.email = debouncedEmail;
      if (strategyFilter !== "ALL") params.strategy_id = strategyFilter;
      if (statusFilter !== "ALL") params.status = statusFilter;

      const res = await getAdminRequests(params);
      const data = extractPaginatedData(res);
      setRequests(data.items);
      setTotal(data.total);
    } catch (err) {
      if (err?.status === 403) {
        toast.error("Access denied: You don't have marketplace permission.");
      } else {
        toast.error(err?.message || "Failed to load marketplace requests.");
      }
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, debouncedEmail, strategyFilter, statusFilter]);

  useEffect(() => {
    loadStrategiesDropdown();
  }, [loadStrategiesDropdown]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleStatusChange = useCallback(
    async (req, nextStatus) => {
      if (!req?.id || updatingId || nextStatus === (req.status || "pending")) return;
      setUpdatingId(req.id);
      try {
        const res = await updateAdminRequestStatus(req.id, nextStatus);
        const updated = res?.data;
        const resolvedStatus = updated?.status || nextStatus;

        if (statusFilter !== "ALL" && resolvedStatus !== statusFilter) {
          await loadRequests();
        } else {
          setRequests((prev) =>
            prev.map((item) =>
              item.id === req.id
                ? {
                    ...item,
                    ...(updated || {}),
                    status: resolvedStatus,
                    updated_at: updated?.updated_at || new Date().toISOString(),
                  }
                : item
            )
          );
        }
        toast.success(
          `Request ${req.request_number || ""} updated to ${getRequestStatusLabel(resolvedStatus)}.`
        );
      } catch (err) {
        toast.error(err?.message || "Failed to update request status.");
      } finally {
        setUpdatingId(null);
      }
    },
    [updatingId, statusFilter, loadRequests]
  );

  const handleDrawerStatusUpdated = useCallback(
    (updated) => {
      if (!updated?.id) return;
      if (statusFilter !== "ALL" && updated.status !== statusFilter) {
        loadRequests();
        return;
      }
      setRequests((prev) =>
        prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item))
      );
      setSelectedRequest((prev) =>
        prev && prev.id === updated.id ? { ...prev, ...updated } : prev
      );
    },
    [statusFilter, loadRequests]
  );

  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));

  const tableRows = useMemo(
    () =>
      requests.map((req) => {
        const buyerName = req.user
          ? `${req.user.first_name || ""} ${req.user.last_name || ""}`.trim() || "—"
          : "—";
        const displayEmail = req.user_email || req.user?.email || "—";
        const rowStatus = req.status || "pending";

        return [
          <span key="num" className={styles.monoBadge}>
            {req.request_number || "—"}
          </span>,
          <div key="buyer">
            <div className={styles.cellPrimary}>{buyerName}</div>
            <div className={styles.cellSub}>{displayEmail}</div>
          </div>,
          <span key="strategy" className={styles.cellPrimary}>
            {req.strategy_name_snapshot || req.strategy?.strategy_name || "—"}
          </span>,
          <select
            key="status"
            className={`${styles.reqStatusSelect} ${getStatusSelectClass(rowStatus)}`}
            aria-label={`Status for ${req.request_number || "request"}`}
            value={rowStatus}
            disabled={updatingId === req.id}
            onChange={(e) => handleStatusChange(req, e.target.value)}
          >
            {REQUEST_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>,
          <span key="date" className={styles.dateCell}>
            {formatMarketplaceDate(req.created_at)}
          </span>,
          <button
            key="view"
            type="button"
            className={styles.iconBtn}
            title="View request details"
            onClick={() => setSelectedRequest(req)}
          >
            <Eye size={14} />
          </button>,
        ];
      }),
    [requests, updatingId, handleStatusChange]
  );

  return (
    <div className={styles.contentWrap}>
      {/* Filter Card */}
      <div className={styles.filterCard}>
        <div className={styles.filterRow}>
          <div className={`${styles.filterGroup} ${styles.filterGrow}`}>
            <label htmlFor="mp-req-search">Search Requests</label>
            <div className={styles.searchWrap}>
              <Search size={15} />
              <input
                id="mp-req-search"
                type="text"
                className={styles.input}
                placeholder="Search by request #, strategy, buyer name or email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.filterGroup} style={{ minWidth: 200 }}>
            <label htmlFor="mp-req-email">Exact Email</label>
            <div className={styles.searchWrap}>
              <Mail size={14} />
              <input
                id="mp-req-email"
                type="email"
                className={styles.input}
                placeholder="buyer@example.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.filterGroup} style={{ minWidth: 190 }}>
            <label htmlFor="mp-req-strategy">Strategy</label>
            <select
              id="mp-req-strategy"
              className={styles.select}
              value={strategyFilter}
              onChange={(e) => {
                setStrategyFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All Strategies</option>
              {strategies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.strategy_name}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.filterGroup} style={{ minWidth: 150 }}>
            <label htmlFor="mp-req-status">Status</label>
            <select
              id="mp-req-status"
              className={styles.select}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All Status</option>
              {REQUEST_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.filterActions}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={loadRequests}
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? styles.spin : ""} /> Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Requests Table */}
      <CommonTable
        columns={["Request #", "Buyer", "Strategy", "Status", "Submitted At", "View"]}
        rows={tableRows}
        loading={loading}
        emptyMessage="No buyer requests found"
        emptyDescription="Marketplace strategy requests submitted by users will appear here."
      />

      {/* Pagination */}
      {total > 0 && (
        <PagePagination
          currentPage={page}
          totalPages={totalPages}
          itemsPerPage={ITEMS_PER_PAGE}
          totalItems={total}
          onPageChange={setPage}
          disabled={loading}
        />
      )}

      {/* Request Detail Drawer */}
      {selectedRequest && (
        <RequestDetailDrawer
          requestId={selectedRequest.id}
          initialData={selectedRequest}
          onClose={() => setSelectedRequest(null)}
          onStatusUpdated={handleDrawerStatusUpdated}
        />
      )}
    </div>
  );
}
