"use client";
import React, { useState, useEffect } from "react";
import styles from "../emails.module.scss";
import { Search, CheckCircle2, AlertTriangle, XCircle, Eye, X } from "lucide-react";
import CommonTable from "@/components/commonTable";
import PagePagination from "@/components/pagePagination";
import DirectEmailsModal from "./DirectEmailsModal";

const LOG_TABLE_COLS = [
  "Sr No.",
  "Dispatched At",
  "Mode",
  "Target / Filter",
  "Template",
  "Sender Credential",
  "Subject",
  "Matched",
  "Sent",
  "Mode Type",
  "Status"
];

export default function EmailLogsTab({
  logs = [],
  totalLogs = 0,
  loading = false,
  onFetchLogs
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);
  const [selectedLogModal, setSelectedLogModal] = useState(null);

  useEffect(() => {
    onFetchLogs({ search: searchTerm, status: statusFilter, date: dateFilter, page, limit: 10 });
  }, [searchTerm, statusFilter, dateFilter, page, onFetchLogs]);

  // Reset page when filters change
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setPage(1);
  };

  const handleStatusChange = (e) => {
    setStatusFilter(e.target.value);
    setPage(1);
  };

  const handleDateChange = (e) => {
    setDateFilter(e.target.value);
    setPage(1);
  };

  return (
    <div className={styles.templatesTabWrapper}>
      {/* Header & Filter Controls */}
      <div className={styles.templatesHeaderBar}>
        <div className={styles.headerTitleGroup}>
          <h1 className={styles.pageMainTitle}>Email Audit & Delivery Logs</h1>
          <p className={styles.pageMainSubtitle}>
            View history of all dispatched email campaigns, dry-run simulations, and error diagnostics.
          </p>
        </div>

        <div className={styles.headerRightActions}>
          {/* Date Filter */}
          <div style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
            <input
              type="date"
              value={dateFilter}
              onChange={handleDateChange}
              className={styles.selectField}
              style={{
                width: "auto",
                height: "40px",
                paddingLeft: "12px",
                paddingRight: dateFilter ? "28px" : "12px",
                cursor: "pointer",
                fontSize: "13px",
                background: "#141414",
                borderColor: "#262626",
                color: dateFilter ? "#FFFFFF" : "#9CA3AF",
                colorScheme: "dark"
              }}
              title="Filter by date"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => {
                  setDateFilter("");
                  setPage(1);
                }}
                style={{
                  position: "absolute",
                  right: "6px",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "#9CA3AF",
                  padding: "2px",
                  display: "flex",
                  alignItems: "center"
                }}
                title="Clear date filter"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={handleStatusChange}
            className={styles.selectField}
            style={{ width: "auto", height: "40px", background: "#141414", borderColor: "#262626", color: "#FFFFFF" }}
          >
            <option value="all">All Statuses</option>
            <option value="success">Success</option>
            <option value="partial">Partial</option>
            <option value="failed">Failed</option>
          </select>

          {/* Search Box */}
          <div className={styles.searchBoxWrapper}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search subject, filter..."
              value={searchTerm}
              onChange={handleSearchChange}
              className={styles.searchInput}
            />
          </div>
        </div>
      </div>

      {/* Table Area */}
      <div className={styles.tableArea}>
        <CommonTable
          columns={LOG_TABLE_COLS}
          loading={loading}
          emptyMessage="No email logs found"
          emptyDescription="Dispatched emails and audit logs will appear here."
          rows={logs.map((log, idx) => {
            const formattedDate = log.created_at
              ? new Date(log.created_at).toLocaleString("en-GB")
              : "—";

            const isDirect = log.send_mode === "direct" || (log.to_emails && log.to_emails.length > 0);

            const recipientInfo = isDirect
              ? `${log.to_emails?.length || 0} direct email(s)`
              : log.filter_used || "—";

            return [
              (page - 1) * 10 + idx + 1,
              <span key={`t-${log.id}`} style={{ fontSize: "12px", whiteSpace: "nowrap", color: "#9CA3AF" }}>
                {formattedDate}
              </span>,
              <span key={`m-${log.id}`} style={{ textTransform: "capitalize", fontWeight: 600, color: "#FFFFFF" }}>
                {log.send_mode || "filter"}
              </span>,
              <span key={`r-${log.id}`} style={{ fontSize: "12px", color: "#D1D5DB", display: "inline-flex", alignItems: "center", gap: "8px" }}>
                <span>{recipientInfo}</span>
                {isDirect && (
                  <button
                    type="button"
                    onClick={() => setSelectedLogModal(log)}
                    style={{
                      background: "rgba(24, 201, 139, 0.12)",
                      border: "1px solid rgba(24, 201, 139, 0.35)",
                      borderRadius: "5px",
                      padding: "3px 6px",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      color: "#18C98B",
                      transition: "all 0.2s ease"
                    }}
                    title="View recipient email addresses"
                  >
                    <Eye size={13} />
                  </button>
                )}
              </span>,
              <span key={`tpl-${log.id}`} style={{ fontSize: "12px", fontWeight: 500, color: "#FFFFFF" }}>
                {log.template_name || "Custom"}
              </span>,
              <span key={`c-${log.id}`} style={{ fontSize: "12px", color: "#9CA3AF" }}>
                {log.credential_name || "Default System SMTP"}
              </span>,
              <span key={`s-${log.id}`} style={{ fontSize: "12px", fontWeight: 600, color: "#FFFFFF", maxWidth: "220px", display: "inline-block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {log.subject || "—"}
              </span>,
              <span key={`mc-${log.id}`} style={{ fontWeight: 700, color: "#FFFFFF" }}>
                {log.matched_count ?? "—"}
              </span>,
              <span key={`sc-${log.id}`} style={{ fontWeight: 700, color: "#18C98B" }}>
                {log.sent_count ?? "—"}
              </span>,
              <span
                key={`dr-${log.id}`}
                style={{
                  display: "inline-block",
                  padding: "3px 9px",
                  borderRadius: "12px",
                  fontSize: "11px",
                  fontWeight: 600,
                  background: log.dry_run ? "rgba(245, 158, 11, 0.15)" : "rgba(24, 201, 139, 0.15)",
                  color: log.dry_run ? "#fbbf24" : "#18C98B",
                  border: log.dry_run ? "1px solid rgba(245, 158, 11, 0.3)" : "1px solid rgba(24, 201, 139, 0.3)"
                }}
              >
                {log.dry_run ? "Dry Run" : "Live Send"}
              </span>,
              <span
                key={`st-${log.id}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "3px 10px",
                  borderRadius: "12px",
                  fontSize: "11px",
                  fontWeight: 600,
                  background:
                    log.status === "success"
                      ? "rgba(24, 201, 139, 0.15)"
                      : log.status === "partial"
                      ? "rgba(245, 158, 11, 0.15)"
                      : "rgba(239, 68, 68, 0.15)",
                  color:
                    log.status === "success"
                      ? "#18C98B"
                      : log.status === "partial"
                      ? "#fbbf24"
                      : "#f87171",
                  border:
                    log.status === "success"
                      ? "1px solid rgba(24, 201, 139, 0.3)"
                      : log.status === "partial"
                      ? "1px solid rgba(245, 158, 11, 0.3)"
                      : "1px solid rgba(239, 68, 68, 0.3)"
                }}
              >
                {log.status === "success" ? (
                  <CheckCircle2 size={12} />
                ) : log.status === "partial" ? (
                  <AlertTriangle size={12} />
                ) : (
                  <XCircle size={12} />
                )}
                <span style={{ textTransform: "capitalize" }}>{log.status || "Completed"}</span>
              </span>
            ];
          })}
        />
      </div>

      {/* Pagination */}
      {!loading && totalLogs > 10 && (
        <div style={{ marginTop: "16px" }}>
          <PagePagination
            currentPage={page}
            totalPages={Math.ceil(totalLogs / 10)}
            itemsPerPage={10}
            totalItems={totalLogs}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Recipient Emails Modal for Direct Send Logs */}
      {selectedLogModal && (
        <DirectEmailsModal
          log={selectedLogModal}
          onClose={() => setSelectedLogModal(null)}
        />
      )}
    </div>
  );
}
