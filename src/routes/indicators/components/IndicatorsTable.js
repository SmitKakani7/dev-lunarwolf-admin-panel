"use client";
import React, { useState } from "react";
import {
  Edit2,
  Trash2,
  ChevronUp,
  ChevronDown,
  Loader2,
  Layers,
  Sliders,
  HelpCircle,
  Activity,
  Plus,
} from "lucide-react";
import styles from "../indicators.module.scss";

export default function IndicatorsTable({
  loading,
  indicators,
  togglingId,
  onToggleStatus,
  onEdit,
  onDelete,
  onMoveOrder,
  onOpenCreate,
  searchTerm,
  categoryFilter,
}) {
  const [hoveredConditionId, setHoveredConditionId] = useState(null);

  if (loading) {
    return (
      <div className={styles.loadingState}>
        <Loader2 size={36} className={styles.spinner} />
        <h4>Loading Bot Indicators...</h4>
        <p>Fetching technical indicators schema from database.</p>
      </div>
    );
  }

  if (indicators.length === 0) {
    return (
      <div className={styles.emptyState}>
        <Activity size={44} />
        <h4>No Indicators Found</h4>
        <p>
          {searchTerm || categoryFilter !== "ALL"
            ? "No technical indicators matched your search or category filters."
            : "No indicators have been configured yet for the Custom Bot Builder."}
        </p>
        {!searchTerm && categoryFilter === "ALL" && (
          <button className={styles.primaryBtn} onClick={onOpenCreate}>
            <Plus size={16} /> Add First Indicator
          </button>
        )}
      </div>
    );
  }

  return (
    <table className={styles.responsiveTable}>
      <thead>
        <tr>
          <th style={{ width: "90px" }}>Order</th>
          <th>Indicator Name</th>
          <th>Category</th>
          <th>Condition Signals</th>
          <th>Dynamic Parameters</th>
          <th>Status</th>
          <th style={{ textAlign: "right", width: "110px" }}>Actions</th>
        </tr>
      </thead>
      <tbody>
        {indicators.map((indicator, index) => {
          const categoryClass = (indicator.category || "trend").toLowerCase();
          const conditionsList = Array.isArray(indicator.conditions)
            ? indicator.conditions
            : [];
          const paramFields =
            indicator.parameters_schema?.fields || [];
          const isPopoverOpen = hoveredConditionId === indicator.id;
          const isLastRows = index >= indicators.length - 2 && indicators.length > 2;

          return (
            <tr
              key={indicator.id}
              className={isPopoverOpen ? styles.hasOpenPopover : ""}
            >
              {/* Order / Sequence */}
              <td>
                <div className={styles.orderCell}>
                  <span className={styles.orderBadge}>#{indicator.sort_order ?? index + 1}</span>
                  <div className={styles.orderButtons}>
                    <button
                      type="button"
                      className={styles.orderArrowBtn}
                      disabled={index === 0}
                      onClick={() => onMoveOrder(index, "up")}
                      title="Move Up"
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      type="button"
                      className={styles.orderArrowBtn}
                      disabled={index === indicators.length - 1}
                      onClick={() => onMoveOrder(index, "down")}
                      title="Move Down"
                    >
                      <ChevronDown size={14} />
                    </button>
                  </div>
                </div>
              </td>

              {/* Indicator Name */}
              <td>
                <div className={styles.nameCell}>
                  <span className={styles.indicatorName}>{indicator.name}</span>
                  {indicator.description && (
                    <span className={styles.descSnippet} title={indicator.description}>
                      {indicator.description}
                    </span>
                  )}
                </div>
              </td>

              {/* Category Badge */}
              <td>
                <span
                  className={`${styles.categoryBadge} ${
                    styles[categoryClass] || styles.trend
                  }`}
                >
                  {indicator.category || "General"}
                </span>
              </td>

              {/* Active Conditions Count & Popover Preview */}
              <td>
                <div
                  className={`${styles.conditionsTrigger} ${
                    isPopoverOpen ? styles.activeTrigger : ""
                  }`}
                  onMouseEnter={() => setHoveredConditionId(indicator.id)}
                  onMouseLeave={() => setHoveredConditionId(null)}
                  onClick={() =>
                    setHoveredConditionId(isPopoverOpen ? null : indicator.id)
                  }
                >
                  <Layers size={14} style={{ color: "var(--primary-hover)" }} />
                  <span>{conditionsList.length} Signals</span>

                  {isPopoverOpen && conditionsList.length > 0 && (
                    <div
                      className={`${styles.conditionsPopover} ${
                        isLastRows ? styles.popoverTop : ""
                      }`}
                    >
                      <h5>
                        <Layers size={13} /> Configured Trigger Signals ({conditionsList.length})
                      </h5>
                      <ul>
                        {conditionsList.map((cond, i) => (
                          <li key={i}>
                            <span className={styles.bullet} />
                            <span>{cond}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </td>

              {/* Dynamic Parameters */}
              <td>
                <div className={styles.paramCountPill}>
                  <Sliders size={13} style={{ color: "#38bdf8" }} />
                  <span>
                    {paramFields.length} {paramFields.length === 1 ? "Field" : "Fields"}{" "}
                    {paramFields.length > 0 && (
                      <span style={{ color: "#64748b", fontSize: "11px" }}>
                        ({paramFields.map((f) => f.key).slice(0, 2).join(", ")}
                        {paramFields.length > 2 ? "..." : ""})
                      </span>
                    )}
                  </span>
                </div>
              </td>

              {/* Status Switch Toggle */}
              <td>
                <label className={styles.switchLabel} title="Toggle active in custom bot builder">
                  <input
                    type="checkbox"
                    checked={Boolean(indicator.is_active)}
                    disabled={togglingId === indicator.id}
                    onChange={() =>
                      onToggleStatus(indicator.id, indicator.is_active)
                    }
                  />
                  <span className={styles.slider} />
                </label>
              </td>

              {/* Actions: Edit & Delete */}
              <td style={{ textAlign: "right" }}>
                <div className={styles.actionBtns} style={{ justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    className={`${styles.iconBtn} ${styles.editBtn}`}
                    onClick={() => onEdit(indicator)}
                    title="Edit Indicator & Parameters"
                  >
                    <Edit2 size={15} />
                  </button>
                  <button
                    type="button"
                    className={`${styles.iconBtn} ${styles.deleteBtn}`}
                    onClick={() => onDelete(indicator)}
                    title="Delete Indicator"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
