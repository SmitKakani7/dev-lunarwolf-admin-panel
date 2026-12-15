"use client";

import React, { useState, useMemo, Suspense } from "react";
import styles from "./referralPlanAddons.module.scss";
import { useReferralPlanAddons } from "@/hooks/useReferralPlanAddons";
import { useSubscriptionPlans } from "@/hooks/useSubscriptionPlans";
import ReferralPlanAddonFormModal, { getMappedTiers } from "./components/ReferralPlanAddonFormModal";
import DeleteConfirmModal from "./components/DeleteConfirmModal";
import TableSkeleton from "@/components/tableSkeleton";
import NoDataFound from "@/components/noDataFound";
import PagePagination from "@/components/pagePagination";
import {
  Gift,
  Plus,
  RefreshCw,
  Search,
  Edit2,
  Trash2,
  Copy,
  Check,
  CheckCircle,
  XCircle,
  Users,
  Coins,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

export default function ReferralPlanAddonsPage() {
  return (
    <Suspense
      fallback={
        <div className={styles.pageContainer}>
          <div style={{ color: "#a1a1aa", padding: "32px" }}>
            Loading Referral Plan Addons...
          </div>
        </div>
      }
    >
      <ReferralPlanAddonsContent />
    </Suspense>
  );
}

function ReferralPlanAddonsContent() {
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  // Modal states
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Hook for API operations
  const {
    items,
    total,
    page,
    setPage,
    limit,
    setLimit,
    isActiveFilter,
    setIsActiveFilter,
    loading,
    error,
    userMap,
    refetch,
    toggleActive,
    deleteItem,
    createOrUpdateItem,
    updateItem,
  } = useReferralPlanAddons(1, 20, "ALL");

  // Fetch real subscription plans from subscription_plans table
  const { plans: subscriptionPlans, loading: plansLoading } = useSubscriptionPlans();
  const tiers = useMemo(() => getMappedTiers(subscriptionPlans), [subscriptionPlans]);

  // Client-side search filtering (by user name, email, or user_id)
  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const query = searchQuery.trim().toLowerCase();

    return items.filter((item) => {
      const user = userMap[item.user_id] || {};
      const fullName = `${user.first_name || ""} ${user.last_name || ""}`.toLowerCase();
      const email = (user.email || "").toLowerCase();
      const userId = (item.user_id || "").toLowerCase();

      return (
        fullName.includes(query) ||
        email.includes(query) ||
        userId.includes(query)
      );
    });
  }, [items, searchQuery, userMap]);

  // Aggregate KPI summary
  const summaryStats = useMemo(() => {
    let activeCount = 0;
    let inactiveCount = 0;
    let totalAssignedCredits = 0;

    items.forEach((item) => {
      if (item.is_active) activeCount += 1;
      else inactiveCount += 1;

      const addons = item.plan_addons || {};
      tiers.forEach((t) => {
        const c =
          addons[t.key] ??
          (t.id ? addons[t.id] : undefined) ??
          (t.rawName ? addons[t.rawName.toLowerCase()] : undefined);
        totalAssignedCredits += Number(c || 0);
      });
    });

    return {
      totalRecords: total || items.length,
      activeCount,
      inactiveCount,
      totalAssignedCredits,
    };
  }, [items, total, tiers]);

  // Copy User ID helper
  const handleCopyUserId = (userId, e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(userId);
    setCopiedId(userId);
    toast.success("User ID copied to clipboard");
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditItem(null);
    setFormModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (item) => {
    setEditItem(item);
    setFormModalOpen(true);
  };

  // Open Delete Dialog
  const handleOpenDelete = (item) => {
    setDeleteTarget(item);
    setDeleteModalOpen(true);
  };

  // Confirm Delete
  const handleConfirmDelete = async (userId) => {
    setDeleteLoading(true);
    try {
      const ok = await deleteItem(userId);
      if (ok) {
        setDeleteModalOpen(false);
        setDeleteTarget(null);
      }
    } finally {
      setDeleteLoading(false);
    }
  };

  // Handle Form Submit (Create / Update)
  const handleFormSubmit = async (payload) => {
    if (editItem) {
      return await updateItem(editItem.user_id, {
        plan_addons: payload.plan_addons,
        is_active: payload.is_active,
      });
    } else {
      return await createOrUpdateItem(payload);
    }
  };

  // Format date helper
  const formatDate = (dateStr) => {
    if (!dateStr) return { date: "—", time: "" };
    try {
      const d = new Date(dateStr);
      return {
        date: d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        time: d.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
    } catch {
      return { date: dateStr, time: "" };
    }
  };

  const totalColumns = 5 + tiers.length;

  return (
    <div className={styles.pageContainer}>
      {/* Header Section */}
      <div className={styles.headerSection}>
        <div className={styles.headerTitleWrap}>
          <div className={styles.headerIcon}>
            <Gift size={22} />
          </div>
          <div>
            <h2>Referral Plan Add-on Credits</h2>
            <p>
              Manage custom bonus credits credited to referrers when their referees subscribe to specific plan tiers.
            </p>
          </div>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={handleOpenCreate}
          >
            <Plus size={16} />
            <span>Add Plan Addon</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Summary Cards */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div
            className={styles.statIconWrap}
            style={{
              background: "rgba(96, 165, 250, 0.12)",
              color: "#60a5fa",
            }}
          >
            <Users size={20} />
          </div>
          <div className={styles.statDetails}>
            <span className={styles.statLabel}>Total Configured Users</span>
            <span className={styles.statValue}>{summaryStats.totalRecords}</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div
            className={styles.statIconWrap}
            style={{
              background: "rgba(var(--primary-rgb), 0.12)",
              color: "var(--primary)",
            }}
          >
            <CheckCircle size={20} />
          </div>
          <div className={styles.statDetails}>
            <span className={styles.statLabel}>Active Configurations</span>
            <span className={styles.statValue}>{summaryStats.activeCount}</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div
            className={styles.statIconWrap}
            style={{
              background: "rgba(248, 113, 113, 0.12)",
              color: "#f87171",
            }}
          >
            <XCircle size={20} />
          </div>
          <div className={styles.statDetails}>
            <span className={styles.statLabel}>Inactive Configurations</span>
            <span className={styles.statValue}>{summaryStats.inactiveCount}</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div
            className={styles.statIconWrap}
            style={{
              background: "rgba(251, 191, 36, 0.12)",
              color: "#fbbf24",
            }}
          >
            <Coins size={20} />
          </div>
          <div className={styles.statDetails}>
            <span className={styles.statLabel}>Total Bonus Credit Pool</span>
            <span className={styles.statValue}>
              {summaryStats.totalAssignedCredits.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className={styles.filterBar}>
        <div className={styles.leftFilters}>
          {/* Search Input */}
          <div className={styles.searchWrap}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search by name, email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Active / Inactive Tabs */}
          <div className={styles.statusTabs}>
            <button
              type="button"
              className={`${styles.statusTabBtn} ${
                isActiveFilter === "ALL" ? styles.activeTab : ""
              }`}
              onClick={() => {
                setIsActiveFilter("ALL");
                setPage(1);
              }}
            >
              All Records
            </button>
            <button
              type="button"
              className={`${styles.statusTabBtn} ${
                isActiveFilter === "active" || isActiveFilter === true
                  ? styles.activeTab
                  : ""
              }`}
              onClick={() => {
                setIsActiveFilter("active");
                setPage(1);
              }}
            >
              Active
            </button>
            <button
              type="button"
              className={`${styles.statusTabBtn} ${
                isActiveFilter === "inactive" || isActiveFilter === false
                  ? styles.activeTab
                  : ""
              }`}
              onClick={() => {
                setIsActiveFilter("inactive");
                setPage(1);
              }}
            >
              Inactive
            </button>
          </div>
        </div>

        <div className={styles.rightControls}>
          <button
            type="button"
            className={styles.btnRefresh}
            onClick={() => refetch()}
            disabled={loading}
            title="Refresh list"
          >
            <RefreshCw size={14} className={loading ? styles.spin : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Data Table */}
      <div className={styles.tableCard}>
        <div className={styles.tableResponsive}>
          <table className={styles.customTable}>
            <thead>
              <tr>
                <th style={{ width: "60px" }}>Sr No.</th>
                <th style={{ minWidth: "260px" }}>User</th>
                {/* Dynamically render subscription plan header names */}
                {tiers.map((tier) => (
                  <th key={tier.key} style={{ minWidth: "140px" }}>
                    {tier.headerLabel}
                  </th>
                ))}
                <th style={{ minWidth: "150px" }}>Status</th>
                <th style={{ minWidth: "150px" }}>Last Updated</th>
                <th style={{ width: "100px", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={totalColumns} style={{ padding: "12px 18px" }}>
                    <TableSkeleton rows={6} columns={totalColumns} />
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={totalColumns}
                    style={{ textAlign: "center", padding: "50px 16px" }}
                  >
                    <NoDataFound
                      message="No referral plan add-ons found"
                      description={
                        searchQuery
                          ? "No records match your search criteria. Try modifying your search term."
                          : "No referral plan add-on credit records exist yet. Click '+ Add Plan Addon' to create one."
                      }
                    />
                  </td>
                </tr>
              ) : (
                filteredItems.map((row, index) => {
                  const user = userMap[row.user_id] || {};
                  const userName =
                    `${user.first_name || ""} ${user.last_name || ""}`.trim() ||
                    "User";
                  const userEmail = user.email || "";
                  const addons = row.plan_addons || {};
                  const { date, time } = formatDate(row.updated_at || row.created_at);

                  return (
                    <tr key={row.user_id || index}>
                      {/* Sr No */}
                      <td>
                        <span className={styles.srNumber}>
                          #{(page - 1) * limit + index + 1}
                        </span>
                      </td>

                      {/* User Cell */}
                      <td>
                        <div className={styles.userCell}>
                          <div className={styles.avatar}>
                            {(userName[0] || row.user_id[0] || "U").toUpperCase()}
                          </div>
                          <div className={styles.userInfo}>
                            <span className={styles.userName}>{userName}</span>
                            {userEmail && (
                              <span className={styles.userEmail}>{userEmail}</span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Dynamic Subscription Plan Tier Columns */}
                      {tiers.map((tier) => {
                        const credits =
                          addons[tier.key] ??
                          (tier.id ? addons[tier.id] : undefined) ??
                          (tier.rawName ? addons[tier.rawName.toLowerCase()] : undefined);

                        const numCredits = Number(credits || 0);

                        const pillClass =
                          tier.key === "basic"
                            ? styles.basicPill
                            : tier.key === "standard"
                            ? styles.standardPill
                            : tier.key === "premium"
                            ? styles.premiumPill
                            : "";

                        return (
                          <td key={tier.key}>
                            {numCredits > 0 ? (
                              <span
                                className={`${styles.creditBadge} ${pillClass}`}
                                style={!pillClass ? { color: tier.color } : undefined}
                              >
                                <Sparkles size={12} />
                                <span className={styles.creditAmount}>
                                  +{numCredits.toLocaleString()}
                                </span>
                                <span className={styles.creditUnit}>credits</span>
                              </span>
                            ) : (
                              <span
                                className={`${styles.creditBadge} ${styles.emptyPill}`}
                              >
                                —
                              </span>
                            )}
                          </td>
                        );
                      })}

                      {/* Quick-Toggle Active Status */}
                      <td>
                        <div className={styles.statusCell}>
                          <label
                            className={styles.toggleSwitch}
                            title={
                              row.is_active
                                ? "Click to deactivate"
                                : "Click to activate"
                            }
                          >
                            <input
                              type="checkbox"
                              checked={!!row.is_active}
                              onChange={() =>
                                toggleActive(row.user_id, row.is_active)
                              }
                            />
                            <span className={styles.slider} />
                          </label>
                          <span
                            className={`${styles.statusLabel} ${
                              row.is_active
                                ? styles.statusActive
                                : styles.statusInactive
                            }`}
                          >
                            {row.is_active ? "Active" : "Inactive"}
                          </span>
                        </div>
                      </td>

                      {/* Date & Time */}
                      <td>
                        <div className={styles.dateCell}>
                          <span className={styles.dateText}>{date}</span>
                          {time && <span className={styles.timeText}>{time}</span>}
                        </div>
                      </td>

                      {/* Actions */}
                      <td>
                        <div className={styles.rowActions}>
                          <button
                            type="button"
                            className={`${styles.actionBtn} ${styles.editAction}`}
                            onClick={() => handleOpenEdit(row)}
                            title="Edit plan credits"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            type="button"
                            className={`${styles.actionBtn} ${styles.deleteAction}`}
                            onClick={() => handleOpenDelete(row)}
                            title="Delete record"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && total > 0 && (
          <div className={styles.paginationRow}>
            <PagePagination
              currentPage={page}
              totalPages={Math.ceil(total / limit) || 1}
              itemsPerPage={limit}
              totalItems={total}
              onPageChange={(newPage) => setPage(newPage)}
              onItemsPerPageChange={(newLimit) => {
                setLimit(newLimit);
                setPage(1);
              }}
              itemsPerPageOptions={[10, 20, 50]}
              disabled={loading}
            />
          </div>
        )}
      </div>

      {/* Create / Edit Modal Form */}
      {formModalOpen && (
        <ReferralPlanAddonFormModal
          isOpen={formModalOpen}
          onClose={() => {
            setFormModalOpen(false);
            setEditItem(null);
          }}
          initialData={editItem}
          isEdit={!!editItem}
          onSubmit={handleFormSubmit}
          userMap={userMap}
          plans={subscriptionPlans}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {deleteModalOpen && deleteTarget && (
        <DeleteConfirmModal
          isOpen={deleteModalOpen}
          onClose={() => {
            setDeleteModalOpen(false);
            setDeleteTarget(null);
          }}
          targetItem={deleteTarget}
          targetUser={userMap[deleteTarget.user_id]}
          onConfirm={handleConfirmDelete}
          isLoading={deleteLoading}
          tiers={tiers}
        />
      )}
    </div>
  );
}
