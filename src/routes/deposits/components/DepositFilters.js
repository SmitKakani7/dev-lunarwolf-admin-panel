"use client";
import React, { useState, useEffect, useRef } from "react";
import styles from "../deposits.module.scss";
import { Search, X, ChevronDown, RefreshCw, FileSpreadsheet, FileText } from "lucide-react";
import debounce from "@/utils/debounce";
import { toast } from "sonner";

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "COMPLETED", label: "Completed / Paid" },
  { value: "WAITING_PAYMENT", label: "Waiting Payment" },
  { value: "CREATED", label: "Created" },
  { value: "FAILED", label: "Failed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const NETWORK_OPTIONS = [
  { value: "ALL", label: "All Networks" },
  { value: "TRON", label: "Tron (TRC20)" },
  { value: "SOLANA", label: "Solana" },
  { value: "ETHEREUM", label: "Ethereum (ERC20)" },
  { value: "POLYGON", label: "Polygon" },
];

const PAGE_SIZE_OPTIONS = [10, 20, 50];

const getTodayDateString = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export default function DepositFilters({
  filters,
  onFilterChange,
  onLimitChange,
  onRefresh,
  onExportExcel,
  onExportPdf,
  exportingType = null,
  autoRefresh = false,
  onToggleAutoRefresh,
  loading = false,
  totalCount = 0,
}) {
  const [localSearch, setLocalSearch] = useState(filters.search || "");
  const fromDateRef = useRef(null);
  const toDateRef = useRef(null);
  const todayStr = getTodayDateString();

  const openDatePicker = (inputRef) => {
    const input = inputRef?.current;
    if (!input) return;
    try {
      input.focus();
      if (typeof input.showPicker === "function") {
        input.showPicker();
      }
    } catch {
      // Ignore browsers where showPicker is unsupported or restricted
    }
  };

  // Debounced search callback (300ms)
  const debouncedSearch = useRef(
    debounce((value) => {
      onFilterChange("search", value);
    }, 300)
  ).current;

  // Keep local search synced with external filters prop
  useEffect(() => {
    setLocalSearch(filters.search || "");
  }, [filters.search]);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setLocalSearch(val);
    debouncedSearch(val);
  };

  const handleClearSearch = () => {
    setLocalSearch("");
    onFilterChange("search", "");
  };

  const handleStartDateChange = (e) => {
    const val = e.target.value;
    if (val && val > todayStr) {
      toast.error("Future dates cannot be selected.");
      onFilterChange("startDate", todayStr);
      return;
    }
    onFilterChange("startDate", val);
  };

  const handleEndDateChange = (e) => {
    const val = e.target.value;
    if (val && val > todayStr) {
      toast.error("Future dates cannot be selected.");
      onFilterChange("endDate", todayStr);
      return;
    }
    if (filters.startDate && val && val < filters.startDate) {
      toast.error("To Date cannot be earlier than From Date.");
      return;
    }
    onFilterChange("endDate", val);
  };

  const hasPartialDate =
    (Boolean(filters.startDate) && !filters.endDate) ||
    (!filters.startDate && Boolean(filters.endDate));

  const hasActiveFilters =
    (filters.status && filters.status !== "ALL") ||
    (filters.chain && filters.chain !== "ALL") ||
    Boolean(localSearch) ||
    Boolean(filters.startDate) ||
    Boolean(filters.endDate);

  return (
    <div className={styles.toolbarCard}>
      <div className={styles.toolbarRow}>
        <div className={styles.filterGroup}>
          {/* Search Input (Debounced 300ms) */}
          <div className={styles.searchBox}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search Order ID, Tx Hash, Wallet..."
              value={localSearch}
              onChange={handleSearchChange}
            />
            {localSearch && (
              <button
                type="button"
                className={styles.clearBtn}
                onClick={handleClearSearch}
                title="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div className={styles.selectWrapper}>
            <select
              value={filters.status || "ALL"}
              onChange={(e) => onFilterChange("status", e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown size={14} className={styles.selectChevron} />
          </div>

          {/* Network / Chain Filter */}
          <div className={styles.selectWrapper}>
            <select
              value={filters.chain || "ALL"}
              onChange={(e) => onFilterChange("chain", e.target.value)}
            >
              {NETWORK_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown size={14} className={styles.selectChevron} />
          </div>

          {/* Page Size Selector */}
          {onLimitChange && (
            <div className={styles.selectWrapper} style={{ minWidth: 120 }}>
              <select
                value={filters.limit || 20}
                onChange={(e) => onLimitChange(Number(e.target.value))}
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size} per page
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className={styles.selectChevron} />
            </div>
          )}
        </div>

        {/* Right Controls: Records Count & Manual Refresh */}
        <div className={styles.toolbarRight}>
          <div className={styles.resultsCount}>
            <span>Records:</span>
            <span className={styles.countBadge}>{totalCount.toLocaleString()}</span>
          </div>

          <button
            type="button"
            className={styles.refreshBtn}
            onClick={onRefresh}
            disabled={loading}
            title="Refresh deposits data"
          >
            <RefreshCw size={14} className={loading ? styles.spin : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Secondary Row: Date Range Filter & Export Actions */}
      <div className={styles.toolbarSecondaryRow}>
        <div className={styles.dateFiltersGroup}>
          <label
            className={styles.dateFieldLabel}
            onClick={() => openDatePicker(fromDateRef)}
          >
            <span>From Date</span>
            <input
              ref={fromDateRef}
              type="date"
              className={`${styles.dateInput} ${!filters.startDate && filters.endDate ? styles.dateInputPending : ""}`}
              value={filters.startDate || ""}
              max={filters.endDate && filters.endDate < todayStr ? filters.endDate : todayStr}
              onChange={handleStartDateChange}
            />
          </label>

          <label
            className={styles.dateFieldLabel}
            onClick={() => openDatePicker(toDateRef)}
          >
            <span>To Date</span>
            <input
              ref={toDateRef}
              type="date"
              className={`${styles.dateInput} ${filters.startDate && !filters.endDate ? styles.dateInputPending : ""}`}
              value={filters.endDate || ""}
              min={filters.startDate || undefined}
              max={todayStr}
              onChange={handleEndDateChange}
            />
          </label>


          {hasActiveFilters && (
            <button
              type="button"
              className={styles.clearFiltersBtn}
              onClick={() => {
                setLocalSearch("");
                onFilterChange("clearFilters");
              }}
            >
              <X size={13} />
              <span>Clear Filters</span>
            </button>
          )}
        </div>

        <div className={styles.exportActionsGroup}>
          <button
            type="button"
            className={styles.exportExcelBtn}
            onClick={onExportExcel}
            disabled={loading || exportingType !== null}
            title="Export filtered deposits to Excel"
          >
            <FileSpreadsheet size={15} />
            <span>{exportingType === "excel" ? "Exporting..." : "Export Excel"}</span>
          </button>

          <button
            type="button"
            className={styles.exportPdfBtn}
            onClick={onExportPdf}
            disabled={loading || exportingType !== null}
            title="Export filtered deposits to PDF"
          >
            <FileText size={15} />
            <span>{exportingType === "pdf" ? "Exporting..." : "Export PDF"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
