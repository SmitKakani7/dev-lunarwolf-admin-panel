"use client";
import React, { useState, useEffect, useMemo } from "react";
import { Plus, Pencil, Trash2, AlertCircle, Check } from "lucide-react";
import { getTradingBots } from "@/api/tradingBots";
import {
  PLAN_OPTIONS,
  getDurationDaysForPlan,
  computeFinalPrice,
  formatPrice,
} from "@/utils/marketplaceHelpers";
import styles from "../marketplace.module.scss";

const EMPTY_PLAN_DRAFT = {
  plan_name: "6 Months",
  price: "",
  discount_percent: "0",
  bot_provider_company: "",
  bot_id: "",
  bot_name: "",
  is_active: true,
};

export default function StrategyStepPlans({
  plans = [],
  onPlansChange,
  disabled = false,
}) {
  const [draft, setDraft] = useState(EMPTY_PLAN_DRAFT);
  const [editingIndex, setEditingIndex] = useState(null);
  const [draftErrors, setDraftErrors] = useState({});
  const [botOptions, setBotOptions] = useState([]);

  // Attempt to load existing bots as optional dropdown options (fails silently)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getTradingBots({ page: 1, limit: 100 });
        const raw = res?.data?.data ?? res?.data;
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.items)
            ? raw.items
            : Array.isArray(raw?.bots)
              ? raw.bots
              : [];
        if (!cancelled && list.length > 0) {
          setBotOptions(list);
        }
      } catch {
        // Optional helper dropdown — fallback to manual input gracefully
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const providerOptions = useMemo(() => {
    const set = new Set();
    botOptions.forEach((b) => {
      const comp = b.provider_company || b.company || b.bot_provider_company || b.provider;
      if (comp) set.add(String(comp).trim());
    });
    return Array.from(set);
  }, [botOptions]);

  const liveFinalPrice = useMemo(
    () => computeFinalPrice(draft.price, draft.discount_percent),
    [draft.price, draft.discount_percent]
  );

  const resetDraft = () => {
    setDraft(EMPTY_PLAN_DRAFT);
    setEditingIndex(null);
    setDraftErrors({});
  };

  const handleSaveDraftPlan = () => {
    const errs = {};
    if (!String(draft.plan_name || "").trim()) {
      errs.plan_name = "Plan name is required.";
    }
    const priceNum = Number(draft.price);
    if (draft.price === "" || !Number.isFinite(priceNum) || priceNum < 0) {
      errs.price = "Enter a valid price (0 or greater).";
    }
    const discountNum = Number(draft.discount_percent === "" ? 0 : draft.discount_percent);
    if (!Number.isFinite(discountNum) || discountNum < 0 || discountNum > 100) {
      errs.discount_percent = "Discount must be between 0 and 100.";
    }

    if (Object.keys(errs).length > 0) {
      setDraftErrors(errs);
      return;
    }

    setDraftErrors({});
    const existingItem = editingIndex !== null ? plans[editingIndex] : null;

    const normalizedPlan = {
      ...(existingItem?.id ? { id: existingItem.id } : {}), // KEEP id on edit; OMIT for new
      plan_name: draft.plan_name.trim(),
      duration_days: getDurationDaysForPlan(draft.plan_name),
      price: priceNum,
      discount_percent: discountNum,
      bot_provider_company: draft.bot_provider_company.trim() || null,
      bot_id: draft.bot_id.trim() || null,
      bot_name: draft.bot_name.trim() || null,
      sort_order: editingIndex !== null ? editingIndex : plans.length,
      is_active: draft.is_active !== false,
    };

    if (editingIndex !== null) {
      const updated = plans.map((item, idx) =>
        idx === editingIndex ? normalizedPlan : item
      );
      onPlansChange(updated);
    } else {
      onPlansChange([...plans, normalizedPlan]);
    }

    resetDraft();
  };

  const handleEditPlan = (index) => {
    const item = plans[index];
    if (!item) return;
    setEditingIndex(index);
    setDraft({
      plan_name: item.plan_name || "6 Months",
      price: item.price !== undefined && item.price !== null ? String(item.price) : "",
      discount_percent:
        item.discount_percent !== undefined && item.discount_percent !== null
          ? String(item.discount_percent)
          : "0",
      bot_provider_company: item.bot_provider_company || "",
      bot_id: item.bot_id || "",
      bot_name: item.bot_name || "",
      is_active: item.is_active !== false,
    });
    setDraftErrors({});
  };

  const handleRemovePlan = (index) => {
    const updated = plans
      .filter((_, i) => i !== index)
      .map((p, idx) => ({ ...p, sort_order: idx }));
    onPlansChange(updated);
    if (editingIndex === index) {
      resetDraft();
    } else if (editingIndex !== null && index < editingIndex) {
      setEditingIndex(editingIndex - 1);
    }
  };

  const handleBotSelect = (selectedId) => {
    if (!selectedId) {
      setDraft((prev) => ({ ...prev, bot_id: "", bot_name: "" }));
      return;
    }
    const found = botOptions.find((b) => String(b.id) === String(selectedId));
    setDraft((prev) => ({
      ...prev,
      bot_id: String(found?.id || selectedId),
      bot_name: found?.name || found?.bot_name || found?.title || prev.bot_name,
      bot_provider_company:
        prev.bot_provider_company ||
        found?.provider_company ||
        found?.company ||
        found?.bot_provider_company ||
        "",
    }));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Plan Add / Edit Card */}
      <div className={styles.planFormCard}>
        <div className={styles.planFormHeader}>
          <h4>
            {editingIndex !== null
              ? `Edit Plan #${editingIndex + 1}`
              : "Add New Plan (Optional)"}
          </h4>
          <div className={styles.finalPreviewBox}>
            <span>Final Price:</span>
            <strong>{formatPrice(liveFinalPrice)}</strong>
          </div>
        </div>

        <div className={styles.formGrid2}>
          <div className={styles.formGroup}>
            <label htmlFor="mp-plan-name">Plan Duration</label>
            <select
              id="mp-plan-name"
              className={`${styles.select} ${draftErrors.plan_name ? styles.inputError : ""}`}
              value={draft.plan_name}
              onChange={(e) => {
                setDraft((prev) => ({ ...prev, plan_name: e.target.value }));
                if (draftErrors.plan_name) {
                  setDraftErrors((prev) => ({ ...prev, plan_name: null }));
                }
              }}
              disabled={disabled}
            >
              {PLAN_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.label}>
                  {opt.label}
                </option>
              ))}
              {draft.plan_name &&
                !PLAN_OPTIONS.some((opt) => opt.label === draft.plan_name) && (
                  <option value={draft.plan_name}>{draft.plan_name}</option>
                )}
            </select>
            {draftErrors.plan_name && (
              <span className={styles.fieldError}>
                <AlertCircle size={12} /> {draftErrors.plan_name}
              </span>
            )}
          </div>

          <div className={styles.formGrid2}>
            <div className={styles.formGroup}>
              <label htmlFor="mp-plan-price">Price (M.R.P. $)</label>
              <input
                id="mp-plan-price"
                type="number"
                min="0"
                step="0.01"
                placeholder="200"
                className={`${styles.input} ${draftErrors.price ? styles.inputError : ""}`}
                value={draft.price}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, price: e.target.value }));
                  if (draftErrors.price) {
                    setDraftErrors((prev) => ({ ...prev, price: null }));
                  }
                }}
                disabled={disabled}
              />
              {draftErrors.price && (
                <span className={styles.fieldError}>
                  <AlertCircle size={12} /> {draftErrors.price}
                </span>
              )}
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="mp-plan-discount">Discount (%)</label>
              <input
                id="mp-plan-discount"
                type="number"
                min="0"
                max="100"
                step="0.01"
                placeholder="0"
                className={`${styles.input} ${draftErrors.discount_percent ? styles.inputError : ""}`}
                value={draft.discount_percent}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, discount_percent: e.target.value }));
                  if (draftErrors.discount_percent) {
                    setDraftErrors((prev) => ({ ...prev, discount_percent: null }));
                  }
                }}
                disabled={disabled}
              />
              {draftErrors.discount_percent && (
                <span className={styles.fieldError}>
                  <AlertCircle size={12} /> {draftErrors.discount_percent}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Optional Bot Provider & Bot */}
        <div className={styles.formGrid2}>
          <div className={styles.formGroup}>
            <label htmlFor="mp-bot-provider">Bot Provider Company (Optional)</label>
            <input
              id="mp-bot-provider"
              list="mp-provider-suggestions"
              type="text"
              className={styles.input}
              placeholder="e.g. Company A"
              value={draft.bot_provider_company}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, bot_provider_company: e.target.value }))
              }
              disabled={disabled}
            />
            {providerOptions.length > 0 && (
              <datalist id="mp-provider-suggestions">
                {providerOptions.map((prov) => (
                  <option key={prov} value={prov} />
                ))}
              </datalist>
            )}
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="mp-bot-select">Bot (Optional)</label>
            {botOptions.length > 0 ? (
              <select
                id="mp-bot-select"
                className={styles.select}
                value={draft.bot_id}
                onChange={(e) => handleBotSelect(e.target.value)}
                disabled={disabled}
              >
                <option value="">-- Select Bot (Optional) --</option>
                {botOptions.map((b) => (
                  <option key={b.id} value={String(b.id)}>
                    {b.name || b.bot_name || b.title || b.id}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="mp-bot-select"
                type="text"
                className={styles.input}
                placeholder="e.g. Arbitrage Plus v2"
                value={draft.bot_name}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, bot_name: e.target.value }))
                }
                disabled={disabled}
              />
            )}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              fontSize: 12.5,
              color: "var(--text-secondary)",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={draft.is_active !== false}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, is_active: e.target.checked }))
              }
              disabled={disabled}
              style={{ accentColor: "var(--primary)", width: 15, height: 15 }}
            />
            Plan Active
          </label>

          <div className={styles.footerGroup}>
            {editingIndex !== null && (
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={resetDraft}
                disabled={disabled}
              >
                Cancel Edit
              </button>
            )}
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={handleSaveDraftPlan}
              disabled={disabled}
            >
              {editingIndex !== null ? <Check size={14} /> : <Plus size={14} />}
              {editingIndex !== null ? "Update Plan" : "Add Plan"}
            </button>
          </div>
        </div>
      </div>

      {/* Added Plans List */}
      <div className={styles.addedPlansSection}>
        <h4>Added Plans ({plans.length})</h4>

        {plans.length === 0 ? (
          <div className={styles.emptyPlansHint}>
            No plans added — plans are optional. You can click Done now or add pricing tiers above.
          </div>
        ) : (
          <div className={styles.addedPlansGrid}>
            {plans.map((plan, idx) => {
              const finalVal = computeFinalPrice(plan.price, plan.discount_percent);
              const hasDiscount = Number(plan.discount_percent) > 0;
              return (
                <div
                  key={plan.id || `new-${idx}`}
                  className={`${styles.addedPlanCard} ${
                    editingIndex === idx ? styles.addedPlanCardEditing : ""
                  }`}
                >
                  <div className={styles.addedPlanTop}>
                    <div>
                      <div className={styles.addedPlanName}>{plan.plan_name}</div>
                      <div className={styles.addedPlanPrice}>{formatPrice(finalVal)}</div>
                    </div>
                    <div className={styles.actionsRow}>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        title="Edit plan"
                        disabled={disabled}
                        onClick={() => handleEditPlan(idx)}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                        title="Remove plan"
                        disabled={disabled}
                        onClick={() => handleRemovePlan(idx)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className={styles.addedPlanDetails}>
                    <div>
                      M.R.P.:{" "}
                      <span className={hasDiscount ? styles.strikePrice : undefined}>
                        {formatPrice(plan.price)}
                      </span>
                      {hasDiscount && (
                        <span className={styles.discountTag} style={{ marginLeft: 6 }}>
                          -{Number(plan.discount_percent)}%
                        </span>
                      )}
                    </div>
                    {(plan.bot_provider_company || plan.bot_name) && (
                      <div>
                        {[plan.bot_provider_company, plan.bot_name]
                          .filter(Boolean)
                          .join(" • ")}
                      </div>
                    )}
                    <div>
                      Status: {plan.is_active !== false ? "Active" : "Hidden"}
                      {plan.id ? " • Saved" : " • New"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
