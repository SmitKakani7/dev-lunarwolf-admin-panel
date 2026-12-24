"use client";
import React, { useState, useEffect, useMemo } from "react";
import styles from "../emails.module.scss";
import { Search, CheckCircle2, AlertTriangle, XCircle, Eye, X, Copy, Check, Mail } from "lucide-react";
import CommonTable from "@/components/commonTable";
import PagePagination from "@/components/pagePagination";
import DirectEmailsModal from "./DirectEmailsModal";
import { toast } from "sonner";

/**
 * Safely parse and sanitize to_emails string/array into clean email list
 */
function parseToEmails(toEmails) {
  if (!toEmails) return [];
  if (Array.isArray(toEmails)) {
    return toEmails
      .flatMap((e) => (typeof e === "string" ? e.split(",") : [e]))
      .map((e) => String(e).replace(/[\[\]"']/g, "").trim())
      .filter((e) => Boolean(e) && e.includes("@"));
  }
  if (typeof toEmails === "string") {
    return toEmails
      .replace(/[\[\]"']/g, "")
      .split(",")
      .map((e) => e.trim())
      .filter((e) => Boolean(e) && e.includes("@"));
  }
  return [];
}

const LOG_TABLE_COLS = [
  "Sr No.",
  "Dispatched At",
  "Mode",
  "Recipient Email / Target",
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
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [selectedLogModal, setSelectedLogModal] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  // Fetch all logs matching status and date filters (up to 1000)
  useEffect(() => {
    onFetchLogs({ search: "", status: statusFilter, date: dateFilter, page: 1, limit: 1000 });
  }, [statusFilter, dateFilter, onFetchLogs]);

  // Reset page when search or filters change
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

  const handleCopyEmail = (email, key) => {
    navigator.clipboard.writeText(email);
    setCopiedKey(key);
    toast.success(`Copied: ${email}`);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  // Always expand rows so each recipient email is displayed on its own row
  const processedLogs = useMemo(() => {
    const result = [];
    logs.forEach((log) => {
      const emailList = parseToEmails(log.to_emails);
      if (emailList.length > 0) {
        emailList.forEach((email, idx) => {
          result.push({
            ...log,
            expanded_id: `${log.id}-${idx}`,
            single_email: email,
            batch_index: idx + 1,
            batch_total: emailList.length,
            is_direct_split: true
          });
        });
      } else {
        result.push({
          ...log,
          expanded_id: log.id,
          single_email: null,
          is_direct_split: false
        });
      }
    });
    return result;
  }, [logs]);

  // Client-side search across subject, recipient email, template, credential, filter used
  const filteredLogs = useMemo(() => {
    if (!searchTerm.trim()) return processedLogs;
    const term = searchTerm.trim().toLowerCase();
    return processedLogs.filter((log) => {
      const email = (log.single_email || "").toLowerCase();
      const subject = (log.subject || "").toLowerCase();
      const template = (log.template_name || "").toLowerCase();
      const credential = (log.credential_name || "").toLowerCase();
      const mode = (log.send_mode || "").toLowerCase();
      const filterUsed = (log.filter_used || "").toLowerCase();
      return (
        email.includes(term) ||
        subject.includes(term) ||
        template.includes(term) ||
        credential.includes(term) ||
        mode.includes(term) ||
        filterUsed.includes(term)
      );
    });
  }, [processedLogs, searchTerm]);

  // Pagination calculation
  const totalItems = filteredLogs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  useEffect(() => {
    if (page > totalPages) {
      setPage(1);
    }
  }, [totalPages, page]);

  // Current slice of items for the active page
  const pagedLogs = useMemo(() => {
    const startIndex = (page - 1) * itemsPerPage;
    return filteredLogs.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredLogs, page, itemsPerPage]);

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
              placeholder="Search email, subject, filter..."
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
          rows={pagedLogs.map((item, idx) => {
            const formattedDate = item.created_at
              ? new Date(item.created_at).toLocaleString("en-GB")
              : "—";

            const rawEmailsList = parseToEmails(item.to_emails);
            const isDirect = item.send_mode === "direct" || rawEmailsList.length > 0;

            // Recipient display
            let recipientCell;
            if (item.single_email) {
              const copyKey = `cell-${item.expanded_id || idx}`;
              recipientCell = (
                <span
                  key={`r-${item.expanded_id || idx}`}
                  style={{
                    fontSize: "12.5px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px"
                  }}
                >
                  <Mail size={13} color="var(--success)" style={{ flexShrink: 0 }} />
                  <span
                    style={{
                      color: "#FFFFFF",
                      fontWeight: 600,
                      maxWidth: "200px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap"
                    }}
                    title={item.single_email}
                  >
                    {item.single_email}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyEmail(item.single_email, copyKey)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: "2px 4px",
                      color: copiedKey === copyKey ? "var(--success)" : "#71717A",
                      display: "inline-flex",
                      alignItems: "center"
                    }}
                    title="Copy email address"
                  >
                    {copiedKey === copyKey ? <Check size={12} /> : <Copy size={12} />}
                  </button>
                  {item.batch_total > 1 && (
                    <span
                      style={{
                        fontSize: "10.5px",
                        color: "#9CA3AF",
                        background: "rgba(255, 255, 255, 0.05)",
                        padding: "1px 5px",
                        borderRadius: "4px"
                      }}
                      title={`Batch recipient #${item.batch_index} of ${item.batch_total}`}
                    >
                      {item.batch_index}/{item.batch_total}
                    </span>
                  )}
                </span>
              );
            } else if (isDirect) {
              recipientCell = (
                <span
                  key={`r-${item.id}`}
                  style={{ fontSize: "12px", color: "#D1D5DB", display: "inline-flex", alignItems: "center", gap: "8px" }}
                >
                  <span>{rawEmailsList.length} direct email(s)</span>
                  <button
                    type="button"
                    onClick={() => setSelectedLogModal(item)}
                    style={{
                      background: "var(--primary-light)",
                      border: "1px solid var(--primary-border)",
                      borderRadius: "5px",
                      padding: "3px 6px",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      color: "var(--primary)",
                      transition: "all 0.2s ease"
                    }}
                    title="View recipient email addresses list"
                  >
                    <Eye size={13} />
                  </button>
                </span>
              );
            } else {
              recipientCell = (
                <span key={`r-${item.id}`} style={{ fontSize: "12px", color: "#D1D5DB" }}>
                  {item.filter_used || "—"}
                </span>
              );
            }

            const srNo = (page - 1) * itemsPerPage + idx + 1;

            return [
              srNo,
              <span key={`t-${item.expanded_id || item.id}`} style={{ fontSize: "12px", whiteSpace: "nowrap", color: "#9CA3AF" }}>
                {formattedDate}
              </span>,
              <span key={`m-${item.expanded_id || item.id}`} style={{ textTransform: "capitalize", fontWeight: 600, color: "#FFFFFF" }}>
                {item.send_mode || "direct"}
              </span>,
              recipientCell,
              <span key={`tpl-${item.expanded_id || item.id}`} style={{ fontSize: "12px", fontWeight: 500, color: "#FFFFFF" }}>
                {item.template_name || "Custom"}
              </span>,
              <span key={`c-${item.expanded_id || item.id}`} style={{ fontSize: "12px", color: "#9CA3AF" }}>
                {item.credential_name || "Default System Mailer"}
              </span>,
              <span key={`s-${item.expanded_id || item.id}`} style={{ fontSize: "12px", fontWeight: 600, color: "#FFFFFF", maxWidth: "200px", display: "inline-block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {item.subject || "—"}
              </span>,
              <span key={`mc-${item.expanded_id || item.id}`} style={{ fontWeight: 700, color: "#FFFFFF" }}>
                {item.is_direct_split ? 1 : (item.matched_count ?? "—")}
              </span>,
              <span key={`sc-${item.expanded_id || item.id}`} style={{ fontWeight: 700, color: "var(--success)" }}>
                {item.is_direct_split ? 1 : (item.sent_count ?? "—")}
              </span>,
              <span
                key={`dr-${item.expanded_id || item.id}`}
                style={{
                  display: "inline-block",
                  padding: "3px 9px",
                  borderRadius: "12px",
                  fontSize: "11px",
                  fontWeight: 600,
                  background: item.dry_run ? "rgba(245, 158, 11, 0.15)" : "rgba(var(--success-rgb), 0.15)",
                  color: item.dry_run ? "#fbbf24" : "var(--success)",
                  border: item.dry_run ? "1px solid rgba(245, 158, 11, 0.3)" : "1px solid rgba(var(--success-rgb), 0.3)"
                }}
              >
                {item.dry_run ? "Dry Run" : "Live Send"}
              </span>,
              <span
                key={`st-${item.expanded_id || item.id}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "3px 10px",
                  borderRadius: "12px",
                  fontSize: "11px",
                  fontWeight: 600,
                  background:
                    item.status === "success"
                      ? "rgba(var(--success-rgb), 0.15)"
                      : item.status === "partial"
                      ? "rgba(245, 158, 11, 0.15)"
                      : "rgba(239, 68, 68, 0.15)",
                  color:
                    item.status === "success"
                      ? "var(--success)"
                      : item.status === "partial"
                      ? "#fbbf24"
                      : "#f87171",
                  border:
                    item.status === "success"
                      ? "1px solid rgba(var(--success-rgb), 0.3)"
                      : item.status === "partial"
                      ? "1px solid rgba(245, 158, 11, 0.3)"
                      : "1px solid rgba(239, 68, 68, 0.3)"
                }}
              >
                {item.status === "success" ? (
                  <CheckCircle2 size={12} />
                ) : item.status === "partial" ? (
                  <AlertTriangle size={12} />
                ) : (
                  <XCircle size={12} />
                )}
                <span style={{ textTransform: "capitalize" }}>{item.status || "Completed"}</span>
              </span>
            ];
          })}
        />
      </div>

      {/* Pagination */}
      {!loading && totalItems > 0 && (
        <div style={{ marginTop: "16px" }}>
          <PagePagination
            currentPage={page}
            totalPages={totalPages}
            itemsPerPage={itemsPerPage}
            totalItems={totalItems}
            onPageChange={setPage}
            itemsPerPageOptions={[10, 20, 50, 100]}
            onItemsPerPageChange={(newLimit) => {
              setItemsPerPage(newLimit);
              setPage(1);
            }}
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
