"use client";
import React, { useRef } from "react";
import styles from "../brokerCredits.module.scss";
import { ChevronDown, RefreshCw, X, FileSpreadsheet, FileText } from "lucide-react";
import { toast } from "sonner";

const STATUS_TABS = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All Requests" },
];

const REQUEST_TYPES = [
  { value: "all", label: "All Types" },
  { value: "welcome", label: "Welcome" },
  { value: "link", label: "Link Account" },
  { value: "deposit", label: "Deposit" },
  { value: "lot", label: "Lot Credits" },
];

const getTodayDateString = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export default function CreditRequestFilters({
  status,
  brokerName,
  requestType,
  startDate = "",
  endDate = "",
  brokerOptions = [],
  total = 0,
  loading = false,
  exportingType = null,
  onStatusChange,
  onBrokerChange,
  onTypeChange,
  onStartDateChange,
  onEndDateChange,
  onReset,
  onRefresh,
  onExportExcel,
  onExportPdf,
}) {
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

  const hasPartialDate =
    (Boolean(startDate) && !endDate) || (!startDate && Boolean(endDate));

  const hasActiveFilters =
    status !== "pending" ||
    Boolean(brokerName) ||
    requestType !== "all" ||
    Boolean(startDate) ||
    Boolean(endDate);

  const handleStartChange = (e) => {
    const val = e.target.value;
    if (val && val > todayStr) {
      toast.error("Future dates cannot be selected.");
      onStartDateChange(todayStr);
      return;
    }
    onStartDateChange(val);
  };

  const handleEndChange = (e) => {
    const val = e.target.value;
    if (val && val > todayStr) {
      toast.error("Future dates cannot be selected.");
      onEndDateChange(todayStr);
      return;
    }
    if (startDate && val && val < startDate) {
      toast.error("To Date cannot be earlier than From Date.");
      return;
    }
    onEndDateChange(val);
  };

  return (
    <>
      {/* Status Tabs */}
      <div className={styles.statusTabs} role="tablist" aria-label="Request Status">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={status === tab.key}
            className={`${styles.statusTabBtn} ${
              status === tab.key ? styles.active : ""
            }`}
            onClick={() => onStatusChange(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className={styles.toolbarCard}>
        <div className={styles.toolbarRow}>
          <div className={styles.filterGroup}>
            <div className={styles.filterField}>
              <label htmlFor="broker-credit-broker-filter">Broker</label>
              <div className={styles.selectWrapper}>
                <select
                  id="broker-credit-broker-filter"
                  value={brokerName}
                  onChange={(e) => onBrokerChange(e.target.value)}
                >
                  <option value="">All Brokers</option>
                  {brokerOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} className={styles.selectChevron} />
              </div>
            </div>

            <div className={styles.filterField}>
              <label htmlFor="broker-credit-type-filter">Request Type</label>
              <div className={styles.selectWrapper}>
                <select
                  id="broker-credit-type-filter"
                  value={requestType}
                  onChange={(e) => onTypeChange(e.target.value)}
                >
                  {REQUEST_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} className={styles.selectChevron} />
              </div>
            </div>

            <div
              className={styles.filterField}
              style={{ minWidth: 148, cursor: "pointer" }}
              onClick={() => openDatePicker(fromDateRef)}
            >
              <label htmlFor="broker-credit-from-date" style={{ cursor: "pointer" }}>
                From Date
              </label>
              <input
                ref={fromDateRef}
                id="broker-credit-from-date"
                type="date"
                className={`${styles.dateInput} ${!startDate && endDate ? styles.dateInputPending : ""}`}
                value={startDate}
                max={endDate && endDate < todayStr ? endDate : todayStr}
                onChange={handleStartChange}
              />
            </div>

            <div
              className={styles.filterField}
              style={{ minWidth: 148, cursor: "pointer" }}
              onClick={() => openDatePicker(toDateRef)}
            >
              <label htmlFor="broker-credit-to-date" style={{ cursor: "pointer" }}>
                To Date
              </label>
              <input
                ref={toDateRef}
                id="broker-credit-to-date"
                type="date"
                className={`${styles.dateInput} ${startDate && !endDate ? styles.dateInputPending : ""}`}
                value={endDate}
                min={startDate || undefined}
                max={todayStr}
                onChange={handleEndChange}
              />
            </div>

            {hasPartialDate && (
              <span className={styles.dateValidationNote}>
                {startDate && !endDate
                  ? "Select To Date to apply filter"
                  : "Select From Date to apply filter"}
              </span>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                className={styles.btnSecondary}
                style={{ height: 40 }}
                onClick={onReset}
                title="Reset filters"
              >
                <X size={14} />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className={styles.toolbarRight}>
            <button
              type="button"
              className={styles.exportExcelBtn}
              onClick={onExportExcel}
              disabled={loading || exportingType !== null}
              title="Export filtered requests to Excel"
            >
              <FileSpreadsheet size={15} />
              <span>{exportingType === "excel" ? "Exporting..." : "Export Excel"}</span>
            </button>

            <button
              type="button"
              className={styles.exportPdfBtn}
              onClick={onExportPdf}
              disabled={loading || exportingType !== null}
              title="Export filtered requests to PDF"
            >
              <FileText size={15} />
              <span>{exportingType === "pdf" ? "Exporting..." : "Export PDF"}</span>
            </button>

            <div className={styles.resultsCount}>
              <span>Total</span>
              <span className={styles.countBadge}>{total}</span>
            </div>

            <button
              type="button"
              className={styles.refreshBtn}
              onClick={onRefresh}
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? styles.spin : ""} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
