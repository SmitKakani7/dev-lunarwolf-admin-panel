"use client";
import React from "react";
import { Edit2, Trash2, Zap, Loader2, CreditCard, Eye } from "lucide-react";
import styles from "../subscriptionPlans.module.scss";

export default function SubscriptionPlansTable({
  loading,
  plans,
  togglingId,
  onToggleActive,
  onToggleBestValue,
  onEdit,
  onDelete,
  onPreview,
  onOpenCreate,
  searchTerm,
}) {
  if (loading) {
    return (
      <div className={styles.loadingState}>
        <Loader2 size={32} className={styles.spinner} />
        <span>Fetching subscription plans...</span>
      </div>
    );
  }

  if (plans.length === 0) {
    return (
      <div className={styles.emptyState}>
        <CreditCard size={40} />
        <h4>No Subscription Plans Found</h4>
        <p>{searchTerm ? "No subscription plans match your search." : "No plans in database yet."}</p>
        {!searchTerm && (
          <button className={styles.primaryBtn} onClick={onOpenCreate}>
            Create First Plan
          </button>
        )}
      </div>
    );
  }

  return (
    <table className={styles.responsiveTable}>
      <thead>
        <tr>
          <th>Order</th>
          <th>Plan Name (EN / AR / PH)</th>
          <th>Price</th>
          <th>Credits</th>
          <th>Validity</th>
          <th>Badge</th>
          <th>Best Value</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {plans.map((plan) => (
          <tr key={plan.id}>
            <td><strong>#{plan.display_order}</strong></td>
            <td>
              <div className={styles.planNameCell}>
                <span className={styles.planEnName}>{plan.name}</span>
                {plan.name_ar && <span className={styles.planArName}>{plan.name_ar}</span>}
                {plan.name_ph && <span style={{ fontSize: "11px", color: "#E5B80B" }}>{plan.name_ph}</span>}
                <span className={styles.planSlug}>ID: {plan.id}</span>
              </div>
            </td>
            <td><span className={styles.priceTag}>{plan.currency || "$"}{plan.price}</span></td>
            <td><span className={styles.creditTag}><Zap size={13} /> {plan.credits} Credits</span></td>
            <td>
              <div style={{ fontSize: "13px" }}>
                <div>{plan.validity}</div>
                {plan.validity_ar && <div style={{ color: "#64748b", fontSize: "12px", direction: "rtl" }}>{plan.validity_ar}</div>}
              </div>
            </td>
            <td>
              {plan.badge ? (
                <span className={`${styles.badgePill} ${plan.is_best_value ? styles.gold : styles.purple}`}>{plan.badge}</span>
              ) : (
                <span style={{ color: "#94a3b8", fontSize: "12px" }}>—</span>
              )}
            </td>
            <td>
              <label className={`${styles.switchLabel} ${styles.amberSwitch}`}>
                <input type="checkbox" checked={Boolean(plan.is_best_value)} disabled={togglingId === plan.id} onChange={() => onToggleBestValue(plan.id, plan.is_best_value)} />
                <span className={styles.slider} />
              </label>
            </td>
            <td>
              <label className={styles.switchLabel}>
                <input type="checkbox" checked={Boolean(plan.is_active)} disabled={togglingId === plan.id} onChange={() => onToggleActive(plan.id, plan.is_active)} />
                <span className={styles.slider} />
              </label>
            </td>
            <td>
              <div className={styles.actionBtns}>
                <button className={`${styles.iconBtn} ${styles.editBtn}`} onClick={() => onPreview && onPreview(plan)} title="Preview Multilingual Web View"><Eye size={16} /></button>
                <button className={`${styles.iconBtn} ${styles.editBtn}`} onClick={() => onEdit(plan)} title="Edit Plan"><Edit2 size={16} /></button>
                <button className={`${styles.iconBtn} ${styles.deleteBtn}`} onClick={() => onDelete(plan)} title="Delete Plan"><Trash2 size={16} /></button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
