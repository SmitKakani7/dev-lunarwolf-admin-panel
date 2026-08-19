"use client";
import React, { useState, useMemo } from "react";
import { useSubscriptionPlans } from "@/hooks/useSubscriptionPlans";
import DeleteModal from "@/components/deleteModal";
import SubscriptionPlanModal from "./components/SubscriptionPlanModal";
import SubscriptionPlanPreviewModal from "./components/SubscriptionPlanPreviewModal";
import SubscriptionPlansTable from "./components/SubscriptionPlansTable";
import { Plus, Search, CheckCircle2, CreditCard, Star, Award } from "lucide-react";
import styles from "./subscriptionPlans.module.scss";

export default function SubscriptionPlansPage() {
  const { plans, loading, saving, togglingId, addPlan, editPlan, toggleActive, toggleBestValue, removePlan } =
    useSubscriptionPlans();

  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewTarget, setPreviewTarget] = useState(null);

  const handleOpenCreateModal = () => {
    setEditTarget(null);
    setShowModal(true);
  };

  const handleOpenEditModal = (plan) => {
    setEditTarget(plan);
    setShowModal(true);
  };

  const handleSavePlan = async (payload) => {
    if (editTarget) {
      await editPlan(editTarget.id, payload);
    } else {
      await addPlan(payload);
    }
    setShowModal(false);
  };

  const filteredPlans = useMemo(() => {
    if (!searchTerm.trim()) return plans;
    const q = searchTerm.toLowerCase().trim();
    return plans.filter(
      (p) =>
        p.id?.toLowerCase().includes(q) ||
        p.name?.toLowerCase().includes(q) ||
        p.name_ar?.includes(q) ||
        p.name_ph?.toLowerCase().includes(q)
    );
  }, [plans, searchTerm]);

  const metrics = useMemo(
    () => ({
      total: plans.length,
      active: plans.filter((p) => p.is_active).length,
      featured: plans.filter((p) => p.is_featured).length,
      bestValue: plans.filter((p) => p.is_best_value).length,
    }),
    [plans]
  );

  return (
    <div className={styles.container}>
      {/* Header Bar */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <CreditCard size={24} color="#3b82f6" /> Subscription Plans Management
          </h1>
          <p className={styles.pageSubtitle}>Configure pricing tiers, credit allocations, and multi-language features.</p>
        </div>
        <div className={styles.headerRight}>
          <div className={styles.searchBox}>
            <Search size={16} />
            <input
              type="text"
              placeholder="Search plans by name, slug..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className={styles.primaryBtn} onClick={handleOpenCreateModal}>
            <Plus size={18} /> Add New Plan
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className={styles.metricsGrid}>
        {[
          { label: "Total Tiers", val: metrics.total, icon: <CreditCard size={20} /> },
          { label: "Active Plans", val: metrics.active, icon: <CheckCircle2 size={20} />, style: styles.activeIcon },
          { label: "Featured Tiers", val: metrics.featured, icon: <Star size={20} />, style: styles.featuredIcon },
          { label: "Best Value", val: metrics.bestValue, icon: <Award size={20} />, style: styles.bestIcon },
        ].map((m, i) => (
          <div key={i} className={styles.metricCard}>
            <div className={styles.metricInfo}>
              <span className={styles.metricTitle}>{m.label}</span>
              <span className={styles.metricValue}>{m.val}</span>
            </div>
            <div className={`${styles.metricIcon} ${m.style || ""}`}>{m.icon}</div>
          </div>
        ))}
      </div>

      {/* Plans Table */}
      <div className={styles.tableContainer}>
        <SubscriptionPlansTable
          loading={loading}
          plans={filteredPlans}
          togglingId={togglingId}
          onToggleActive={toggleActive}
          onToggleBestValue={toggleBestValue}
          onEdit={handleOpenEditModal}
          onDelete={setDeleteTarget}
          onPreview={setPreviewTarget}
          onOpenCreate={handleOpenCreateModal}
          searchTerm={searchTerm}
        />
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <SubscriptionPlanModal
          editTarget={editTarget}
          plansCount={plans.length}
          existingPlans={plans}
          saving={saving}
          onClose={() => setShowModal(false)}
          onSubmit={handleSavePlan}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <DeleteModal
          title="Delete Subscription Plan"
          description={`Are you sure you want to delete the plan "${deleteTarget.name}" (${deleteTarget.id})?`}
          onClose={() => setDeleteTarget(null)}
          onDelete={async () => {
            try {
              await removePlan(deleteTarget.id);
              setDeleteTarget(null);
            } catch (err) {}
          }}
        />
      )}

      {/* Web Preview Modal */}
      {previewTarget && (
        <SubscriptionPlanPreviewModal
          plan={previewTarget}
          onClose={() => setPreviewTarget(null)}
        />
      )}
    </div>
  );
}
