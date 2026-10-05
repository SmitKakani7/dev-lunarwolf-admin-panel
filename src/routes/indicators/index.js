"use client";
import React, { useState, useMemo } from "react";
import { useIndicators } from "@/hooks/useIndicators";
import DeleteModal from "@/components/deleteModal";
import IndicatorDrawer from "./components/IndicatorDrawer";
import IndicatorsTable from "./components/IndicatorsTable";
import {
  Activity,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Layers,
  Sparkles,
  Sliders,
  TrendingUp,
} from "lucide-react";
import styles from "./indicators.module.scss";

const CATEGORIES = ["ALL", "Trend", "Momentum", "Volatility", "Volume"];

export default function IndicatorsPage() {
  const {
    indicators,
    loading,
    saving,
    togglingId,
    toggleStatus,
    addIndicator,
    editIndicator,
    deleteIndicator,
    moveOrder,
  } = useIndicators();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL"); // 'ALL' | 'active' | 'inactive'

  // Modal / Drawer state
  const [showDrawer, setShowDrawer] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleOpenCreateDrawer = () => {
    setEditTarget(null);
    setShowDrawer(true);
  };

  const handleOpenEditDrawer = (indicator) => {
    setEditTarget(indicator);
    setShowDrawer(true);
  };

  const handleSaveIndicator = async (payload) => {
    try {
      if (editTarget) {
        await editIndicator(editTarget.id, payload);
      } else {
        await addIndicator(payload);
      }
      setShowDrawer(false);
    } catch (err) {
      // Handled in hook
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      await deleteIndicator(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      // Handled in hook
    } finally {
      setIsDeleting(false);
    }
  };

  // Filtered indicators based on search, category, and status
  const filteredIndicators = useMemo(() => {
    return indicators.filter((item) => {
      // Category filter
      if (selectedCategory !== "ALL" && item.category !== selectedCategory) {
        return false;
      }

      // Status filter
      if (selectedStatus === "active" && !item.is_active) return false;
      if (selectedStatus === "inactive" && item.is_active) return false;

      // Search filter (id, name, description, conditions)
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const matchesId = item.id?.toLowerCase().includes(q);
        const matchesName = item.name?.toLowerCase().includes(q);
        const matchesDesc = item.description?.toLowerCase().includes(q);
        const matchesCond = Array.isArray(item.conditions) && item.conditions.some((c) => c.toLowerCase().includes(q));

        if (!matchesId && !matchesName && !matchesDesc && !matchesCond) {
          return false;
        }
      }

      return true;
    });
  }, [indicators, searchTerm, selectedCategory, selectedStatus]);

  // Metrics summary
  const metrics = useMemo(() => {
    const total = indicators.length;
    const active = indicators.filter((i) => i.is_active).length;
    const inactive = total - active;
    const totalSignals = indicators.reduce(
      (acc, i) => acc + (Array.isArray(i.conditions) ? i.conditions.length : 0),
      0
    );

    return { total, active, inactive, totalSignals };
  }, [indicators]);

  return (
    <div className={styles.container}>
      {/* Header Bar */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <Activity size={24} /> Bot Indicators & Conditions
          </h1>
          <p className={styles.pageSubtitle}>
            Configure technical indicators, condition signals, and dynamic parameter input schemas
            for the Custom Bot Builder.
          </p>
        </div>

        <div className={styles.headerRight}>
          <div className={styles.searchBox}>
            <Search size={16} />
            <input
              type="text"
              placeholder="Search indicators, signals..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className={styles.primaryBtn} onClick={handleOpenCreateDrawer}>
            <Plus size={18} /> + Add New Indicator
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className={styles.metricsGrid}>
        <div className={styles.metricCard}>
          <div className={styles.metricInfo}>
            <span className={styles.metricTitle}>Total Indicators</span>
            <span className={styles.metricValue}>{metrics.total}</span>
          </div>
          <div className={`${styles.metricIcon} ${styles.blueIcon}`}>
            <Sliders size={22} />
          </div>
        </div>

        <div className={styles.metricCard}>
          <div className={styles.metricInfo}>
            <span className={styles.metricTitle}>Active In App</span>
            <span className={styles.metricValue}>{metrics.active}</span>
          </div>
          <div className={`${styles.metricIcon} ${styles.greenIcon}`}>
            <CheckCircle2 size={22} />
          </div>
        </div>

        <div className={styles.metricCard}>
          <div className={styles.metricInfo}>
            <span className={styles.metricTitle}>Disabled / Hidden</span>
            <span className={styles.metricValue}>{metrics.inactive}</span>
          </div>
          <div className={`${styles.metricIcon} ${styles.amberIcon}`}>
            <XCircle size={22} />
          </div>
        </div>

        <div className={styles.metricCard}>
          <div className={styles.metricInfo}>
            <span className={styles.metricTitle}>Total Signal Triggers</span>
            <span className={styles.metricValue}>{metrics.totalSignals}</span>
          </div>
          <div className={`${styles.metricIcon} ${styles.purpleIcon}`}>
            <Layers size={22} />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className={styles.filterBar}>
        <div className={styles.categoryFilters}>
          <span style={{ fontSize: "12px", color: "#71717a", fontWeight: 600, marginRight: 4 }}>
            Category:
          </span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`${styles.categoryBtn} ${
                selectedCategory === cat ? styles.activeCategory : ""
              }`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat === "ALL" ? "All Categories" : cat}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: "12px", color: "#71717a", fontWeight: 600 }}>Status:</span>
          <select
            className={styles.statusFilterSelect}
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="ALL">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Table Container */}
      <div className={styles.tableContainer}>
        <IndicatorsTable
          loading={loading}
          indicators={filteredIndicators}
          togglingId={togglingId}
          onToggleStatus={toggleStatus}
          onEdit={handleOpenEditDrawer}
          onDelete={setDeleteTarget}
          onMoveOrder={moveOrder}
          onOpenCreate={handleOpenCreateDrawer}
          searchTerm={searchTerm}
          categoryFilter={selectedCategory}
        />
      </div>

      {/* Create / Edit Drawer */}
      {showDrawer && (
        <IndicatorDrawer
          editTarget={editTarget}
          existingIndicators={indicators}
          saving={saving}
          onClose={() => setShowDrawer(false)}
          onSubmit={handleSaveIndicator}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <DeleteModal
          title="Delete Indicator"
          description={`Are you sure you want to permanently delete the indicator "${deleteTarget.name}"? This will also remove all associated signals and parameter schemas.`}
          onClose={() => setDeleteTarget(null)}
          onDelete={handleDeleteConfirm}
          isLoading={isDeleting}
        />
      )}
    </div>
  );
}
