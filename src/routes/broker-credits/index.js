"use client";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useSelector } from "react-redux";
import styles from "./brokerCredits.module.scss";
import { useBrokerCredits } from "@/hooks/useBrokerCredits";
import { fetchAllBrokerRequestsForExport } from "@/services/brokerCreditService";
import { fetchBrokers } from "@/api/supabaseBrokers";
import { getSettings } from "@/api/settings";
import {
  exportBrokerCreditsToExcel,
  exportBrokerCreditsToPDF,
} from "./utils/exportBrokerCredits";
import { toast } from "sonner";
import PagePagination from "@/components/pagePagination";
import CreditRequestFilters from "./components/CreditRequestFilters";
import CreditRequestsTable from "./components/CreditRequestsTable";
import RequestDetailDrawer from "./components/RequestDetailDrawer";
import ApproveModal from "./components/ApproveModal";
import RejectModal from "./components/RejectModal";
import { ShieldCheck, AlertCircle, RefreshCw } from "lucide-react";

export default function BrokerCreditsPage() {
  // ── Permissions (aligned with Brokers module) ───────────────────────────
  const authState = useSelector((state) => state.auth);
  const reduxPermissions = authState?.permissions;

  const permissions = useMemo(() => {
    if (reduxPermissions) return reduxPermissions;
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("permissions") || "[]");
    } catch {
      return [];
    }
  }, [reduxPermissions]);

  const userRole = (
    authState?.user?.roles?.name ||
    authState?.allRoles?.[authState?.user?.role_id] ||
    ""
  )
    .toLowerCase()
    .trim();
  const hasNoRestrictions = userRole === "admin";
  const canViewBrokerCredits =
    hasNoRestrictions ||
    permissions.includes("brokers") ||
    permissions.includes("broker_credits");
  const canManageBrokerCredits = canViewBrokerCredits;

  // ── Data Hook ───────────────────────────────────────────────────────────
  const {
    requests,
    total,
    totalPages,
    loading,
    error,
    approving,
    rejecting,
    loadRequests,
    refreshList,
    approve,
    reject,
  } = useBrokerCredits();

  // ── Filter & Pagination State ───────────────────────────────────────────
  const [status, setStatus] = useState("pending");
  const [brokerName, setBrokerName] = useState("");
  const [requestType, setRequestType] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [exportingType, setExportingType] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // ── Broker Filter Options ───────────────────────────────────────────────
  const [catalogBrokers, setCatalogBrokers] = useState([]);

  useEffect(() => {
    if (!canViewBrokerCredits) return;
    let cancelled = false;
    fetchBrokers({ page: 1, limit: 100 })
      .then((res) => {
        if (cancelled) return;
        const names = (res?.data || [])
          .map((b) => (b.name || "").trim())
          .filter(Boolean);
        setCatalogBrokers(names);
      })
      .catch(() => {
        // Non-blocking: fall back to broker names seen in requests
      });
    return () => {
      cancelled = true;
    };
  }, [canViewBrokerCredits]);

  const brokerOptions = useMemo(() => {
    const set = new Set(catalogBrokers);
    requests.forEach((r) => {
      if (r?.broker_name) set.add(r.broker_name.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [catalogBrokers, requests]);

  // ── System Settings (dynamic deposit threshold from GET /admin/settings) ──
  const [depositThreshold, setDepositThreshold] = useState(null);

  const loadDepositThreshold = useCallback(async () => {
    try {
      const res = await getSettings();
      const data = res?.data?.data || res?.data || {};
      const raw = data?.credits_deposit_threshold;
      if (raw !== undefined && raw !== null && !Number.isNaN(Number(raw))) {
        setDepositThreshold(Number(raw));
      }
    } catch {
      // Non-blocking: backend still enforces configured threshold on submit
    }
  }, []);

  useEffect(() => {
    if (!canViewBrokerCredits) return;
    loadDepositThreshold();
  }, [canViewBrokerCredits, loadDepositThreshold]);

  // ── Modal & Drawer State ────────────────────────────────────────────────
  const [drawerRequest, setDrawerRequest] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);

  // ── Fetch Requests ──────────────────────────────────────────────────────
  const fetchCurrent = useCallback(() => {
    if (!canViewBrokerCredits) return;
    // Wait until both From Date and To Date are selected before calling API
    if ((startDate && !endDate) || (!startDate && endDate)) {
      return;
    }

    const hasBothDates = Boolean(startDate && endDate);
    loadRequests({
      status,
      broker_name: brokerName,
      request_type: requestType === "all" ? "" : requestType,
      start_date: hasBothDates ? startDate : "",
      end_date: hasBothDates ? endDate : "",
      page,
      page_size: pageSize,
    });
  }, [
    canViewBrokerCredits,
    loadRequests,
    status,
    brokerName,
    requestType,
    startDate,
    endDate,
    page,
    pageSize,
  ]);

  useEffect(() => {
    fetchCurrent();
  }, [fetchCurrent]);

  // ── Filter Handlers ─────────────────────────────────────────────────────
  const handleStatusChange = (nextStatus) => {
    setStatus(nextStatus);
    setPage(1);
  };

  const handleBrokerChange = (nextBroker) => {
    setBrokerName(nextBroker);
    setPage(1);
  };

  const handleTypeChange = (nextType) => {
    setRequestType(nextType);
    setPage(1);
  };

  const handleStartDateChange = (nextStart) => {
    setStartDate(nextStart);
    if (endDate && nextStart && nextStart > endDate) {
      setEndDate(nextStart);
    }
    setPage(1);
  };

  const handleEndDateChange = (nextEnd) => {
    setEndDate(nextEnd);
    setPage(1);
  };

  const handleResetFilters = () => {
    setStatus("pending");
    setBrokerName("");
    setRequestType("all");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const handleExport = async (type) => {
    const isExcel = type === "excel";
    const toastId = toast.loading(
      isExcel ? "Preparing Excel export..." : "Preparing PDF export..."
    );
    setExportingType(type);
    const hasBothDates = Boolean(startDate && endDate);
    try {
      const items = await fetchAllBrokerRequestsForExport({
        status,
        broker_name: brokerName || undefined,
        request_type: requestType === "all" ? undefined : requestType,
        start_date: hasBothDates ? startDate : "",
        end_date: hasBothDates ? endDate : "",
      });

      if (!items || items.length === 0) {
        toast.error("No broker credit requests found to export.", { id: toastId });
        return;
      }

      const activeFilters = {
        status,
        brokerName,
        requestType,
        startDate: hasBothDates ? startDate : "",
        endDate: hasBothDates ? endDate : "",
      };

      if (isExcel) {
        exportBrokerCreditsToExcel(items, activeFilters);
        toast.success(`Exported ${items.length} requests to Excel.`, { id: toastId });
      } else {
        await exportBrokerCreditsToPDF(items, activeFilters);
        toast.success(`Exported ${items.length} requests to PDF.`, { id: toastId });
      }
    } catch (err) {
      console.error(`Failed to export broker credits (${type}):`, err);
      toast.error(
        isExcel ? "Failed to export Excel." : "Failed to export PDF.",
        { id: toastId }
      );
    } finally {
      setExportingType(null);
    }
  };

  const handlePageSizeChange = (nextSize) => {
    setPageSize(Number(nextSize));
    setPage(1);
  };

  // ── Action Handlers ─────────────────────────────────────────────────────
  const handleOpenApprove = (req) => {
    setApproveTarget(req);
    if ((req?.request_type || "").toLowerCase() === "deposit") {
      loadDepositThreshold();
    }
  };

  const handleOpenReject = (req) => {
    setRejectTarget(req);
  };

  const handleApproveSubmit = async (id, payload) => {
    const result = await approve(id, payload);
    if (result?.success || result?.shouldClose) {
      if (drawerRequest?.id === id) {
        setDrawerRequest(null);
      }
    }
    return result;
  };

  const handleRejectSubmit = async (id, reason) => {
    const result = await reject(id, reason);
    if (result?.success || result?.shouldClose) {
      if (drawerRequest?.id === id) {
        setDrawerRequest(null);
      }
    }
    return result;
  };

  const handleSwitchApproveToReject = (req) => {
    setApproveTarget(null);
    setRejectTarget(req);
  };

  if (!canViewBrokerCredits) {
    return (
      <div className={styles.container}>
        <div className={styles.noAccess}>
          <h3>Access Denied</h3>
          <p>
            You do not have permission to view or review Broker Credit Requests.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <span className={styles.titleIcon}>
              <ShieldCheck size={20} />
            </span>
            Broker Credit Requests
          </h1>
          <p className={styles.pageSubtitle}>
            Review, verify, approve, or reject manual broker account links,
            welcome credits, deposit credits, and closed-lot credit requests.
          </p>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className={styles.errorBanner} role="alert">
          <div className={styles.errorBannerLeft}>
            <AlertCircle size={18} color="#ef4444" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            className={styles.btnSecondary}
            style={{ height: 32, padding: "0 12px", fontSize: 12.5 }}
            onClick={refreshList}
          >
            <RefreshCw size={12} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Status Tabs & Filter Toolbar */}
      <CreditRequestFilters
        status={status}
        brokerName={brokerName}
        requestType={requestType}
        startDate={startDate}
        endDate={endDate}
        brokerOptions={brokerOptions}
        total={total}
        loading={loading}
        exportingType={exportingType}
        onStatusChange={handleStatusChange}
        onBrokerChange={handleBrokerChange}
        onTypeChange={handleTypeChange}
        onStartDateChange={handleStartDateChange}
        onEndDateChange={handleEndDateChange}
        onReset={handleResetFilters}
        onRefresh={refreshList}
        onExportExcel={() => handleExport("excel")}
        onExportPdf={() => handleExport("pdf")}
      />

      {/* Requests Table */}
      <CreditRequestsTable
        requests={requests}
        loading={loading}
        canManage={canManageBrokerCredits}
        onView={setDrawerRequest}
        onApprove={handleOpenApprove}
        onReject={handleOpenReject}
      />

      {/* Pagination */}
      {total > 0 && (
        <PagePagination
          currentPage={page}
          totalPages={totalPages}
          itemsPerPage={pageSize}
          totalItems={total}
          onPageChange={setPage}
          onItemsPerPageChange={handlePageSizeChange}
          disabled={loading}
        />
      )}

      {/* Detail Slide-Over Drawer */}
      <RequestDetailDrawer
        isOpen={Boolean(drawerRequest)}
        request={drawerRequest}
        canManage={canManageBrokerCredits}
        onClose={() => setDrawerRequest(null)}
        onApprove={(req) => handleOpenApprove(req)}
        onReject={(req) => handleOpenReject(req)}
      />

      {/* Approve Modal */}
      <ApproveModal
        isOpen={Boolean(approveTarget)}
        request={approveTarget}
        depositThreshold={depositThreshold}
        submitting={approving}
        onClose={() => setApproveTarget(null)}
        onSubmit={handleApproveSubmit}
        onSwitchToReject={handleSwitchApproveToReject}
      />

      {/* Reject Modal */}
      <RejectModal
        isOpen={Boolean(rejectTarget)}
        request={rejectTarget}
        submitting={rejecting}
        onClose={() => setRejectTarget(null)}
        onSubmit={handleRejectSubmit}
      />
    </div>
  );
}
