"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Download, RefreshCw, AlertCircle, CheckCircle2, XCircle, Eye, X } from "lucide-react";
import { toast } from "sonner";
import CommonSearch from "@/components/commonSearch";
import CommonTable from "@/components/commonTable";
import PagePagination from "@/components/pagePagination";
import { listUsers, exportUsersCsv } from "@/services/telegramAdminApi";
import { formatDateTime } from "../utils";
import styles from "../telegramControl.module.scss";

const STATUS_OPTIONS = [
  { key: "all", label: "All" },
  { key: "linked", label: "Linked" },
  { key: "unlinked", label: "Unlinked" },
];

export default function UsersTab({ initialStatus = "all", overviewStats, onForbidden }) {
  const normalizedInitial =
    initialStatus === "linked" || initialStatus === "unlinked" ? initialStatus : "all";

  const [status, setStatus] = useState(normalizedInitial);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    page_size: 20,
    total: 0,
    total_pages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    if (!selectedUser) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSelectedUser(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedUser]);

  useEffect(() => {
    const next =
      initialStatus === "linked" || initialStatus === "unlinked" ? initialStatus : "all";
    setStatus(next);
    setPage(1);
  }, [initialStatus]);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await listUsers({ status, search, page, pageSize });
      const list = Array.isArray(data?.items) ? data.items : [];
      setItems(list);
      setPagination({
        page: Number(data?.page ?? page),
        page_size: Number(data?.page_size ?? pageSize),
        total: Number(data?.total ?? list.length),
        total_pages: Math.max(1, Number(data?.total_pages ?? 1)),
      });
    } catch (err) {
      if (err?.status === 403) {
        onForbidden?.(err.message);
        return;
      }
      setError(err?.message || "Failed to load Telegram users.");
    } finally {
      setLoading(false);
    }
  }, [status, search, page, pageSize, onForbidden]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleStatusChange = (nextStatus) => {
    setStatus(nextStatus);
    setPage(1);
  };

  const handleSearchChange = (e) => {
    setSearch(e?.target?.value || "");
    setPage(1);
  };

  const handlePageSizeChange = (nextSize) => {
    setPageSize(nextSize);
    setPage(1);
  };

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const filename = await exportUsersCsv({ status, search });
      toast.success(`Exported ${filename}`);
    } catch (err) {
      if (err?.status === 403) {
        onForbidden?.(err.message);
        return;
      }
      toast.error(err?.message || "Failed to export CSV.");
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    "User",
    "Status",
    "Telegram Username",
    "Telegram ID",
    "Channels",
    "Method",
    "Linked At",
  ];

  const rows = items.map((row) => {
    const displayName = row.full_name?.trim() || "Unnamed User";
    const tgUsername = row.telegram_username ? `@${row.telegram_username}` : "—";
    const tgId = row.telegram_chat_id != null ? String(row.telegram_chat_id) : "—";
    const channels = Array.isArray(row.channels) ? row.channels : [];
    const joinedCount = channels.filter((ch) => ch.joined === true).length;

    return [
      <div key={`${row.user_id}-user`}>
        <div className={styles.userPrimary}>{displayName}</div>
        <div className={styles.userSecondary}>{row.email || "—"}</div>
      </div>,
      <span
        key={`${row.user_id}-status`}
        className={`${styles.badge} ${row.is_telegram_linked ? styles.badgeSuccess : styles.badgeNeutral}`}
      >
        {row.is_telegram_linked ? "Linked" : "Not linked"}
      </span>,
      <span key={`${row.user_id}-tg-username`} className={row.telegram_username ? styles.userPrimary : styles.userSecondary}>
        {tgUsername}
      </span>,
      <span key={`${row.user_id}-tg-id`} className={row.telegram_chat_id != null ? styles.mono : styles.userSecondary}>
        {tgId}
      </span>,
      !row.is_telegram_linked || channels.length === 0 ? (
        <span key={`${row.user_id}-channels`} className={styles.userSecondary}>
          —
        </span>
      ) : (
        <button
          key={`${row.user_id}-channels`}
          type="button"
          className={`${styles.channelTrigger} ${
            joinedCount === channels.length
              ? styles.channelTriggerAll
              : joinedCount > 0
                ? styles.channelTriggerPartial
                : styles.channelTriggerNone
          }`}
          onClick={() => setSelectedUser(row)}
          title="View channel membership"
        >
          <span>
            {joinedCount} / {channels.length} joined
          </span>
          <Eye size={13} />
        </button>
      ),
      <span key={`${row.user_id}-method`} className={styles.mono}>
        {row.auth_method || "—"}
      </span>,
      <span key={`${row.user_id}-linked`} className={styles.userSecondary}>
        {formatDateTime(row.linked_at)}
      </span>,
    ];
  });

  const totalUsers = Number(overviewStats?.total_users ?? 0);
  const linkedUsers = Number(overviewStats?.linked_users ?? 0);
  const unlinkedUsers = Number(overviewStats?.unlinked_users ?? 0);

  return (
    <div className={styles.contentWrap}>
      {/* Summary Strip (from Overview stats) */}
      <div className={styles.summaryStrip}>
        <div className={styles.summaryStat}>
          <span className={styles.summaryLabel}>Total Users</span>
          <span className={styles.summaryValue}>{totalUsers}</span>
        </div>
        <div className={styles.summaryStat}>
          <span className={styles.summaryLabel}>Linked</span>
          <span className={styles.summaryValue} style={{ color: "var(--success)" }}>
            {linkedUsers}
          </span>
        </div>
        <div className={styles.summaryStat}>
          <span className={styles.summaryLabel}>Unlinked</span>
          <span className={styles.summaryValue} style={{ color: "var(--warning)" }}>
            {unlinkedUsers}
          </span>
        </div>
      </div>

      {/* Toolbar & Table */}
      <div className={styles.panel}>
        <div className={styles.toolbar} style={{ marginBottom: 16 }}>
          <div className={styles.toolbarGroup}>
            <div className={styles.segmented} role="tablist" aria-label="Link status filter">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  role="tab"
                  aria-selected={status === opt.key}
                  className={`${styles.segBtn} ${status === opt.key ? styles.segBtnActive : ""}`}
                  onClick={() => handleStatusChange(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className={styles.searchWrap}>
              <CommonSearch
                placeholder="Search name, email, @username, or TG ID..."
                value={search}
                onChange={handleSearchChange}
                widthfull
              />
            </div>
          </div>

          <div className={styles.actionsCell}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={loadUsers}
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? styles.spin : ""} />
              Refresh
            </button>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={handleExportCsv}
              disabled={exporting}
            >
              <Download size={14} />
              {exporting ? "Exporting..." : "Export CSV"}
            </button>
          </div>
        </div>

        {error && (
          <div className={styles.errorBanner}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <CommonTable
          columns={columns}
          rows={rows}
          loading={loading}
          emptyMessage="No users found"
          emptyDescription="Try changing the link status filter or search query."
        />

        {pagination.total > 0 && (
          <div style={{ marginTop: 14 }}>
            <PagePagination
              currentPage={pagination.page}
              totalPages={pagination.total_pages}
              itemsPerPage={pageSize}
              totalItems={pagination.total}
              onPageChange={setPage}
              itemsPerPageOptions={[20, 50, 100]}
              onItemsPerPageChange={handlePageSizeChange}
              disabled={loading}
            />
          </div>
        )}
      </div>

      {/* Channels Membership Popup */}
      {selectedUser && (() => {
        const rawChannels = Array.isArray(selectedUser.channels) ? selectedUser.channels : [];
        const channels = [...rawChannels].sort((a, b) => Number(b.joined === true) - Number(a.joined === true));
        const joinedCount = channels.filter((ch) => ch.joined === true).length;
        const displayName = selectedUser.full_name?.trim() || "Unnamed User";

        return (
          <div className={styles.modalOverlay} onClick={() => setSelectedUser(null)}>
            <div
              className={styles.channelModal}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Channel Membership"
            >
              <div className={styles.channelModalHead}>
                <div style={{ minWidth: 0 }}>
                  <h3 className={styles.channelModalTitle}>{displayName}</h3>
                  <div className={styles.channelModalSub}>
                    {selectedUser.email || "—"}
                  </div>
                </div>

                <div className={styles.actionsCell} style={{ flexShrink: 0 }}>
                  <span
                    className={
                      joinedCount === channels.length && channels.length > 0
                        ? styles.channelBadgeJoined
                        : joinedCount > 0
                          ? `${styles.badge} ${styles.badgePrimary}`
                          : styles.channelBadgeMissing
                    }
                  >
                    {joinedCount} / {channels.length}
                  </span>
                  <button
                    type="button"
                    className={styles.channelModalClose}
                    onClick={() => setSelectedUser(null)}
                    aria-label="Close"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div className={styles.channelModalList}>
                {channels.map((ch) => {
                  const isJoined = ch.joined === true;
                  return (
                    <div
                      key={ch.slug}
                      className={`${styles.channelPopupRow} ${
                        isJoined ? styles.channelPopupRowJoined : ""
                      }`}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className={styles.channelPopupName}>{ch.channel_name || ch.slug}</div>
                        <div className={styles.channelPopupSlug}>{ch.slug}</div>
                      </div>

                      <div className={styles.actionsCell} style={{ flexShrink: 0 }}>
                        {ch.member_status && (
                          <span className={styles.channelStatusTag}>
                            {String(ch.member_status).replace(/_/g, " ")}
                          </span>
                        )}
                        <span
                          className={
                            isJoined ? styles.channelBadgeJoined : styles.channelBadgeMissing
                          }
                        >
                          {isJoined ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                          {isJoined ? "Joined" : "Not joined"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
