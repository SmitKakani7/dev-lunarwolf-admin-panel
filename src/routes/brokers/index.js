"use client";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useSelector } from "react-redux";
import { useBrokers } from "@/hooks/useBrokers";
import DeleteModal from "@/components/deleteModal";
import PagePagination from "@/components/pagePagination";
import BrokerModal from "./components/BrokerModal";
import BrokerPreviewModal from "./components/BrokerPreviewModal";
import BrokersTable from "./components/BrokersTable";
import { Plus, RefreshCw } from "lucide-react";
import styles from "./brokers.module.scss";

export default function BrokersPage() {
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
  ).toLowerCase().trim();
  const hasNoRestrictions = userRole === "admin";

  const canViewBrokers = hasNoRestrictions || permissions.includes("brokers");
  const canManageBrokers = hasNoRestrictions || permissions.includes("brokers");

  const {
    brokers,
    categories,
    total,
    totalPages,
    loading,
    saving,
    togglingId,
    getCategories,
    getBrokers,
    upsertBroker,
    removeBroker,
    toggleBrokerStatus,
  } = useBrokers();

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const limit = 4;

  const [showFormModal, setShowFormModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewTarget, setPreviewTarget] = useState(null);

  useEffect(() => {
    if (canViewBrokers) getCategories();
  }, [canViewBrokers, getCategories]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const loadData = useCallback(() => {
    if (canViewBrokers) {
      getBrokers({
        page,
        limit,
        search: debouncedSearch,
        category: categoryFilter,
        status: statusFilter !== "All" ? statusFilter : "",
      });
    }
  }, [canViewBrokers, getBrokers, page, limit, debouncedSearch, categoryFilter, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenCreateModal = () => {
    setEditTarget(null);
    setShowFormModal(true);
  };

  const handleOpenEditModal = (broker) => {
    setEditTarget(broker);
    setShowFormModal(true);
  };

  const handleSaveBroker = async (brokerData, logoFile) => {
    const success = await upsertBroker(brokerData, logoFile);
    if (success) {
      setShowFormModal(false);
      setEditTarget(null);
      getCategories();
      // Immediately re-fetch brokers list directly from Supabase
      getBrokers({
        page: 1,
        limit,
        search: debouncedSearch,
        category: categoryFilter,
        status: statusFilter !== "All" ? statusFilter : "",
      });
    }
  };

  const handleDeleteBroker = async () => {
    if (!deleteTarget) return;
    const success = await removeBroker(deleteTarget.id);
    if (success) {
      setDeleteTarget(null);
      getCategories();
      // Immediately re-fetch brokers list directly from Supabase
      getBrokers({
        page,
        limit,
        search: debouncedSearch,
        category: categoryFilter,
        status: statusFilter !== "All" ? statusFilter : "",
      });
    }
  };

  // Calculate metrics counts
  const totalBrokersCount = total || brokers.length;
  const standardBrokersCount = useMemo(
    () => brokers.filter((b) => !b.category || b.category === "Brokers" || b.category === "Standard").length,
    [brokers]
  );
  const algoBrokersCount = useMemo(
    () => brokers.filter((b) => b.category === "Algo / Quant" || b.category === "Crypto Brokers" || b.category === "Prop Firms").length,
    [brokers]
  );

  if (!canViewBrokers) {
    return (
      <div className={styles.container}>
        <div className={styles.noAccess}>
          <h3>Access Denied</h3>
          <p>You do not have permission to view Brokers management.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Brokers Management</h1>
          <p className={styles.pageSubtitle}>
            Manage partner brokerages, active/inactive availability, bilingual content (EN/AR), liquidity features, and highlights
          </p>
        </div>
        {canManageBrokers && (
          <button type="button" className={styles.btnPrimary} onClick={handleOpenCreateModal}>
            <Plus size={16} /> Add Broker
          </button>
        )}
      </div>

      <div className={styles.contentWrap}>
        {/* Filter Card */}
        <div className={styles.filterCard}>
          <div className={styles.filterRow}>
            <div className={styles.filterGroup}>
              <label>SEARCH BROKER</label>
              <input
                type="text"
                className={styles.input}
                placeholder="Search name, ID, category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ width: 220 }}
              />
            </div>

            <div className={styles.filterGroup}>
              <label>CATEGORY</label>
              <select
                className={styles.select}
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                style={{ width: 160 }}
              >
                <option value="All">All Categories</option>
                {categories.map((catName) => (
                  <option key={catName} value={catName}>
                    {catName}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.filterGroup}>
              <label>STATUS</label>
              <select
                className={styles.select}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                style={{ width: 130 }}
              >
                <option value="All">All Status</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
            </div>

            <div className={styles.mlAuto}>
              <button type="button" className={styles.btnSecondary} onClick={loadData}>
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Cards Grid */}
        <BrokersTable
          loading={loading}
          brokers={brokers}
          canManageBrokers={canManageBrokers}
          onEdit={handleOpenEditModal}
          onDelete={setDeleteTarget}
          onPreview={setPreviewTarget}
          onOpenCreate={handleOpenCreateModal}
          searchTerm={searchTerm}
          onToggleActive={toggleBrokerStatus}
          togglingId={togglingId}
        />

        {/* Common Pagination Footer */}
        <PagePagination
          currentPage={page}
          totalPages={totalPages || 1}
          itemsPerPage={limit}
          totalItems={totalBrokersCount}
          onPageChange={setPage}
        />
      </div>

      {/* Add / Edit Modal */}
      {showFormModal && (
        <BrokerModal
          editTarget={editTarget}
          categories={categories}
          saving={saving}
          onClose={() => setShowFormModal(false)}
          onSubmit={handleSaveBroker}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <DeleteModal
          title="Delete Broker"
          description={`Are you sure you want to delete "${deleteTarget.name || deleteTarget.id}"? This action cannot be undone.`}
          onClose={() => setDeleteTarget(null)}
          onDelete={handleDeleteBroker}
        />
      )}

      {/* Web Preview Modal */}
      {previewTarget && (
        <BrokerPreviewModal
          broker={previewTarget}
          onClose={() => setPreviewTarget(null)}
        />
      )}
    </div>
  );
}
