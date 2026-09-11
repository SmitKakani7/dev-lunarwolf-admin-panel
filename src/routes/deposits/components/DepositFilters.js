"use client";
import React, { useState, useEffect, useRef } from "react";
import styles from "../deposits.module.scss";
import { Search, X, ChevronDown, RefreshCw, Radio } from "lucide-react";
import debounce from "@/utils/debounce";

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

export default function DepositFilters({
  filters,
  onFilterChange,
  onLimitChange,
  onRefresh,
  autoRefresh = false,
  onToggleAutoRefresh,
  loading = false,
  totalCount = 0,
}) {
  const [localSearch, setLocalSearch] = useState(filters.search || "");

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

  return (
    <div className={styles.toolbarCard}>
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

      {/* Right Controls: Auto-refresh Toggle & Manual Refresh */}
      <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        {/* Auto-refresh 30s toggle */}
        {onToggleAutoRefresh && (
          <button
            type="button"
            className={styles.autoRefreshBtn}
            onClick={onToggleAutoRefresh}
            title={autoRefresh ? "Disable 30s auto-refresh" : "Enable 30s auto-refresh"}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 12px",
              borderRadius: 9,
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
              border: autoRefresh ? "1px solid rgba(24, 201, 139, 0.4)" : "1px solid #262626",
              background: autoRefresh ? "rgba(24, 201, 139, 0.1)" : "#111111",
              color: autoRefresh ? "#18C98B" : "#9CA3AF",
              transition: "all 0.2s ease",
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: autoRefresh ? "#18C98B" : "#6B7280",
                boxShadow: autoRefresh ? "0 0 8px #18C98B" : "none",
              }}
            />
            <span>Live 30s</span>
          </button>
        )}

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
  );
}
