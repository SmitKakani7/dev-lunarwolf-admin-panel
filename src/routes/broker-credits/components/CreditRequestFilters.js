"use client";
import React from "react";
import styles from "../brokerCredits.module.scss";
import { ChevronDown, RefreshCw, X } from "lucide-react";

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

export default function CreditRequestFilters({
  status,
  brokerName,
  requestType,
  brokerOptions = [],
  total = 0,
  loading = false,
  onStatusChange,
  onBrokerChange,
  onTypeChange,
  onReset,
  onRefresh,
}) {
  const hasActiveFilters =
    status !== "pending" || Boolean(brokerName) || requestType !== "all";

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

          {hasActiveFilters && (
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={onReset}
              title="Reset filters"
            >
              <X size={14} />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className={styles.toolbarRight}>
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
    </>
  );
}
