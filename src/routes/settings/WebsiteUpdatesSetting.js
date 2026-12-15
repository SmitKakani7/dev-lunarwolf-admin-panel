"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import styles from "./websiteUpdates.module.scss";
import viewStyles from "@/routes/history/components/websiteUpdateViewModal.module.scss";
import { getWebsiteUpdates } from "@/api/supabaseHistory";
import WebsiteUpdateViewModal, {
  getUpdateTypeConfig,
  getPriorityConfig,
} from "@/routes/history/components/WebsiteUpdateViewModal";
import BroadcastUpdateModal from "@/routes/history/components/BroadcastUpdateModal";
import PagePagination from "@/components/pagePagination";
import {
  Megaphone,
  Radio,
  Search,
  RefreshCw,
  ExternalLink,
  Tag,
  Eye,
  Sparkles,
  AlertTriangle,
  Layers,
} from "lucide-react";
import { toast } from "sonner";

const ITEMS_PER_PAGE = 10;

export default function WebsiteUpdatesSetting() {
  const [updates, setUpdates] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  // Filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  // Modals
  const [broadcastModalOpen, setBroadcastModalOpen] = useState(false);
  const [viewTarget, setViewTarget] = useState(null);

  // Fetch website updates
  const loadUpdates = useCallback(async (targetPage = 1) => {
    setLoading(true);
    try {
      const res = await getWebsiteUpdates(targetPage, ITEMS_PER_PAGE);
      const items = res.notifications || res.data || res.items || [];
      setUpdates(items);
      setTotal(res.total || items.length || 0);
    } catch (err) {
      console.error("loadUpdates error:", err);
      setUpdates([]);
      setTotal(0);
      toast.error(err.message || "Failed to load website updates");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUpdates(page);
  }, [page, loadUpdates]);

  const handleBroadcastSuccess = () => {
    setPage(1);
    loadUpdates(1);
  };

  // Client-side filtering across the current page items for search and filters
  const filteredUpdates = useMemo(() => {
    return updates.filter((item) => {
      const matchesSearch =
        !search.trim() ||
        (item.title || "").toLowerCase().includes(search.toLowerCase()) ||
        (item.message || "").toLowerCase().includes(search.toLowerCase());

      const itemType = item.event_type || item.update_type || "";
      const matchesType =
        typeFilter === "all" ||
        itemType.toLowerCase() === typeFilter.toLowerCase();

      const matchesPriority =
        priorityFilter === "all" ||
        (item.priority || "normal").toLowerCase() ===
          priorityFilter.toLowerCase();

      return matchesSearch && matchesType && matchesPriority;
    });
  }, [updates, search, typeFilter, priorityFilter]);

  // Statistics
  const featuresCount = useMemo(() => {
    return updates.filter((u) =>
      ["new_feature_added", "feature_updated", "new_tool_available"].includes(
        u.event_type || u.update_type
      )
    ).length;
  }, [updates]);

  const urgentCount = useMemo(() => {
    return updates.filter((u) =>
      ["high", "critical"].includes((u.priority || "").toLowerCase())
    ).length;
  }, [updates]);

  const truncate = (str, n = 70) =>
    str && str.length > n ? str.slice(0, n) + "…" : str || "—";

  const formatDateTime = (d) =>
    d
      ? new Date(d).toLocaleString("en-GB", {
          dateStyle: "short",
          timeStyle: "short",
        })
      : "—";

  return (
    <div className={styles.wrapper}>
      {/* ── Top Header Banner Card ── */}
      <div className={styles.headerCard}>
        <div className={styles.headerInfo}>
          <div className={styles.headerIcon}>
            <Megaphone size={24} />
          </div>
          <div className={styles.headerTexts}>
            <h3>Website Updates & Announcements</h3>
            <p>
              Broadcast live feature releases, tool launches, and platform announcements to all online users via WebSocket and user notifications.
            </p>
          </div>
        </div>

        <button
          type="button"
          className={styles.broadcastBtn}
          onClick={() => setBroadcastModalOpen(true)}
        >
          <Radio size={16} />
          + Broadcast Update
        </button>
      </div>

      {/* ── Summary Metrics ── */}
      <div className={styles.metricsGrid}>
        <div className={styles.metricCard}>
          <div>
            <span className={styles.metricLabel}>Total Announcements</span>
            <span className={styles.metricVal}>{total}</span>
          </div>
          <div className={styles.metricIcon} style={{ color: "var(--primary-hover)" }}>
            <Layers size={20} />
          </div>
        </div>

        <div className={styles.metricCard}>
          <div>
            <span className={styles.metricLabel}>Feature Releases</span>
            <span className={styles.metricVal}>{featuresCount}</span>
          </div>
          <div className={styles.metricIcon} style={{ color: "var(--primary-hover)" }}>
            <Sparkles size={20} />
          </div>
        </div>

        <div className={styles.metricCard}>
          <div>
            <span className={styles.metricLabel}>High Priority Alerts</span>
            <span className={styles.metricVal}>{urgentCount}</span>
          </div>
          <div className={styles.metricIcon} style={{ color: "#f87171" }}>
            <AlertTriangle size={20} />
          </div>
        </div>
      </div>

      {/* ── Main Table Card ── */}
      <div className={styles.tableCard}>
        {/* Search & Filter Toolbar */}
        <div className={styles.toolbar}>
          <div className={styles.searchWrap}>
            <Search size={16} color="#64748b" />
            <input
              type="text"
              placeholder="Search announcements by title or content..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className={styles.filterActions}>
            <select
              className={styles.filterSelect}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="all">All Update Types</option>
              <option value="new_feature_added">New Feature Added</option>
              <option value="feature_updated">Feature Updated</option>
              <option value="new_tool_available">New Tool Available</option>
              <option value="website_improvements">Website Improvements</option>
              <option value="important_announcements">Important Announcements</option>
            </select>

            <select
              className={styles.filterSelect}
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="all">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="normal">Normal</option>
              <option value="low">Low</option>
            </select>

            <button
              type="button"
              className={styles.refreshBtn}
              onClick={() => loadUpdates(page)}
              title="Refresh announcements list"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th style={{ width: 45 }}>#</th>
                <th>Type</th>
                <th>Title</th>
                <th>Message Content</th>
                <th>Version</th>
                <th>Link</th>
                <th>Priority</th>
                <th>Broadcast Date</th>
                <th style={{ textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={9} style={{ padding: "14px 16px" }}>
                      <div className={styles.skeletonRow} />
                    </td>
                  </tr>
                ))
              ) : filteredUpdates.length === 0 ? (
                <tr>
                  <td colSpan={9} className={styles.emptyCell}>
                    No website updates found matching your filter criteria. Click "+ Broadcast Update" to create one.
                  </td>
                </tr>
              ) : (
                filteredUpdates.map((item, idx) => {
                  const typeConfig = getUpdateTypeConfig(
                    item.event_type || item.update_type
                  );
                  const TypeIcon = typeConfig.icon;
                  const priorityConfig = getPriorityConfig(item.priority);
                  const ver = item.data?.version || item.version;
                  const lnk = item.data?.link || item.link;

                  return (
                    <tr key={item.id || idx}>
                      <td className={styles.srNo}>
                        {(page - 1) * ITEMS_PER_PAGE + idx + 1}
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <span
                          className={`${viewStyles.typeBadge} ${typeConfig.className}`}
                          style={{ whiteSpace: "nowrap" }}
                        >
                          <TypeIcon size={12} />
                          {typeConfig.label}
                        </span>
                      </td>
                      <td className={styles.titleCell} title={item.title}>
                        {item.title}
                      </td>
                      <td className={styles.messageCell} title={item.message}>
                        {truncate(item.message)}
                      </td>
                      <td>
                        {ver ? (
                          <span className={styles.versionBadge}>
                            <Tag size={10} />
                            {ver}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        {lnk ? (
                          <a
                            href={lnk}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.tableLink}
                            title={lnk}
                          >
                            <span>Open</span>
                            <ExternalLink size={12} />
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <span
                          className={`${viewStyles.priorityBadge} ${priorityConfig.className}`}
                        >
                          {priorityConfig.label.replace(" Priority", "")}
                        </span>
                      </td>
                      <td style={{ whiteSpace: "nowrap", fontSize: "0.82rem" }}>
                        {formatDateTime(item.created_at)}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          className={styles.viewBtn}
                          onClick={() => setViewTarget(item)}
                          title="View Announcement Details"
                        >
                          <Eye size={13} />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {total > ITEMS_PER_PAGE && (
          <div style={{ marginTop: "12px" }}>
            <PagePagination
              currentPage={page}
              totalPages={Math.ceil(total / ITEMS_PER_PAGE)}
              itemsPerPage={ITEMS_PER_PAGE}
              totalItems={total}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      {/* ── Broadcast Update Modal ── */}
      {broadcastModalOpen && (
        <BroadcastUpdateModal
          onClose={() => setBroadcastModalOpen(false)}
          onSuccess={handleBroadcastSuccess}
        />
      )}

      {/* ── Detail View Modal ── */}
      {viewTarget && (
        <WebsiteUpdateViewModal
          data={viewTarget}
          onClose={() => setViewTarget(null)}
        />
      )}
    </div>
  );
}
