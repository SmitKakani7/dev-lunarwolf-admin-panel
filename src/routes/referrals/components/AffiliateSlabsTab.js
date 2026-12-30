"use client";

import actionStyles from "@/components/button/actions.module.scss";

import React, { useState, useEffect } from "react";
import {
  fetchAdminSlabs,
  updateAdminSlabs,
  updateAdminMinReferrals,
  validateSlabs,
} from "@/services/adminAffiliateService";
import { toast } from "sonner";
import { Plus, Trash2, AlertTriangle, Save, RefreshCw } from "lucide-react";
import styles from "../referrals.module.scss";

export default function AffiliateSlabsTab() {
  const [loading, setLoading] = useState(true);
  const [savingSlabs, setSavingSlabs] = useState(false);
  const [savingMin, setSavingMin] = useState(false);

  const [minReferrals, setMinReferrals] = useState("");
  const [slabs, setSlabs] = useState([]);
  const [validationError, setValidationError] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setValidationError("");
      const res = await fetchAdminSlabs();
      setMinReferrals(res.min_referrals_for_commission ?? "");
      setSlabs(Array.isArray(res.slabs) ? res.slabs : []);
    } catch (err) {
      toast.error(err?.message || "Failed to load affiliate slabs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRowChange = (index, field, value) => {
    setValidationError("");
    setSlabs((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleAddRow = () => {
    setValidationError("");
    setSlabs((prev) => {
      const last = prev[prev.length - 1];
      const prevMax = last && last.max_referrals !== "" && last.max_referrals !== null
        ? Number(last.max_referrals)
        : (last ? Number(last.min_referrals) + 30 : 0);
      const newMin = last ? prevMax + 1 : 0;
      const newRate = last ? Math.min(100, Number(last.rate) + 5) : 10;

      return [...prev, { min_referrals: newMin, max_referrals: "", rate: newRate }];
    });
  };

  const handleRemoveRow = (index) => {
    if (slabs.length <= 1) {
      toast.error("At least one commission slab is required.");
      return;
    }
    setValidationError("");
    setSlabs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveSlabs = async () => {
    const check = validateSlabs(slabs);
    if (!check.valid) {
      setValidationError(check.error);
      toast.error(check.error);
      return;
    }

    try {
      setSavingSlabs(true);
      await updateAdminSlabs(slabs);
      toast.success("Affiliate commission slabs updated successfully!");
      setValidationError("");
      loadData();
    } catch (err) {
      const msg = err?.message || "Failed to save commission slabs.";
      setValidationError(msg);
      toast.error(msg);
    } finally {
      setSavingSlabs(false);
    }
  };

  const handleSaveMinReferrals = async () => {
    try {
      setSavingMin(true);
      await updateAdminMinReferrals(minReferrals);
      toast.success("Minimum referrals requirement updated successfully!");
    } catch (err) {
      toast.error(err?.message || "Failed to update minimum referrals setting.");
    } finally {
      setSavingMin(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", paddingBottom: "40px", minHeight: "min-content" }}>
      {/* 1. Minimum Referrals Eligibility Card */}
      <div
        style={{
          background: "var(--bg-surface)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: "14px",
          padding: "20px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <h3 style={{ margin: "0 0 6px 0", color: "var(--text-main)", fontSize: "16px", fontWeight: "700" }}>
            Minimum Referrals For Commission Eligibility
          </h3>
          <p style={{ margin: 0, color: "rgba(255, 255, 255, 0.6)", fontSize: "13px" }}>
            Commissions remain on HOLD until an affiliate reaches this number of paying referrals.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <label style={{ color: "rgba(255, 255, 255, 0.7)", fontSize: "13px", fontWeight: "600" }}>
              Min Referrals:
            </label>
            <input
              type="number"
              min="0"
              value={minReferrals}
              onChange={(e) => setMinReferrals(e.target.value)}
              style={{
                width: "90px",
                background: "var(--bg-surface)",
                border: "1px solid rgba(255, 255, 255, 0.15)",
                color: "var(--primary)",
                fontWeight: "700",
                fontSize: "15px",
                padding: "8px 12px",
                borderRadius: "8px",
                textAlign: "center",
              }}
            />
          </div>
          <button
            type="button"
            onClick={handleSaveMinReferrals}
            disabled={savingMin}
            className={actionStyles.primary}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 16px",
              fontSize: "13px",
            }}
          >
            <Save size={15} />
            <span>{savingMin ? "Saving..." : "Save Setting"}</span>
          </button>
        </div>
      </div>

      {/* 2. Warning Note Alert */}
      <div
        style={{
          background: "rgba(245, 158, 11, 0.08)",
          border: "1px solid rgba(245, 158, 11, 0.3)",
          borderRadius: "12px",
          padding: "14px 18px",
          display: "flex",
          alignItems: "center",
          gap: "12px",
        }}
      >
        <AlertTriangle size={20} color="#F59E0B" style={{ flexShrink: 0 }} />
        <span style={{ color: "#FBBF24", fontSize: "13px", lineHeight: "1.4" }}>
          <strong>Notice:</strong> Saving replaces all slabs and affects only new commissions and held ones that haven&apos;t been paid yet.
          Ensure ranges do not overlap.
        </span>
      </div>

      {validationError && (
        <div
          style={{
            background: "rgba(248, 113, 113, 0.12)",
            border: "1px solid rgba(248, 113, 113, 0.35)",
            borderRadius: "10px",
            padding: "10px 16px",
            color: "#F87171",
            fontSize: "13px",
            fontWeight: "600",
          }}
        >
          {validationError}
        </div>
      )}

      {/* 3. Slabs Table Editor */}
      <div
        style={{
          background: "var(--bg-surface)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: "14px",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "18px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h3 style={{ margin: "0 0 4px 0", color: "var(--text-main)", fontSize: "17px", fontWeight: "700" }}>
              Affiliate Commission Slabs Table
            </h3>
            <p style={{ margin: 0, color: "rgba(255, 255, 255, 0.55)", fontSize: "12.5px" }}>
              Define the referral milestones and corresponding commission percentages.
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              title="Reload from server"
              style={{
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                color: "var(--text-main)",
                borderRadius: "8px",
                padding: "8px 12px",
                cursor: "pointer",
              }}
            >
              <RefreshCw size={15} />
            </button>
            <button
              type="button"
              onClick={handleAddRow}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "rgba(var(--primary-rgb), 0.15)",
                border: "1px solid rgba(var(--primary-rgb), 0.35)",
                color: "var(--primary)",
                borderRadius: "8px",
                padding: "8px 16px",
                fontSize: "13px",
                fontWeight: "700",
                cursor: "pointer",
              }}
            >
              <Plus size={15} />
              <span>Add Row</span>
            </button>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "550px" }}>
            <thead>
              <tr style={{ background: "rgba(255, 255, 255, 0.03)", borderBottom: "1px solid rgba(255, 255, 255, 0.08)" }}>
                <th style={{ padding: "12px 14px", color: "rgba(255, 255, 255, 0.6)", fontSize: "12px", textAlign: "left" }}>#</th>
                <th style={{ padding: "12px 14px", color: "rgba(255, 255, 255, 0.6)", fontSize: "12px", textAlign: "left" }}>Min Referrals</th>
                <th style={{ padding: "12px 14px", color: "rgba(255, 255, 255, 0.6)", fontSize: "12px", textAlign: "left" }}>Max Referrals (Blank for ∞)</th>
                <th style={{ padding: "12px 14px", color: "rgba(255, 255, 255, 0.6)", fontSize: "12px", textAlign: "left" }}>Rate (%)</th>
                <th style={{ padding: "12px 14px", color: "rgba(255, 255, 255, 0.6)", fontSize: "12px", textAlign: "center" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {slabs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    style={{
                      padding: "28px 14px",
                      textAlign: "center",
                      color: "rgba(255, 255, 255, 0.5)",
                      fontSize: "13px",
                    }}
                  >
                    {loading
                      ? "Loading commission slabs..."
                      : "No commission slabs configured. Click Add Row to create one."}
                  </td>
                </tr>
              ) : (
                slabs.map((slab, idx) => {
                  const isLast = idx === slabs.length - 1;
                  return (
                    <tr
                      key={`slab-row-${idx}`}
                      style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.04)" }}
                    >
                      <td style={{ padding: "12px 14px", color: "rgba(255, 255, 255, 0.4)", fontSize: "13px" }}>
                        {idx + 1}
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        <input
                          type="number"
                          min="0"
                          value={slab.min_referrals}
                          onChange={(e) => handleRowChange(idx, "min_referrals", e.target.value)}
                          style={{
                            width: "110px",
                            background: "var(--bg-surface)",
                            border: "1px solid rgba(255, 255, 255, 0.12)",
                            color: "var(--text-main)",
                            padding: "8px 10px",
                            borderRadius: "6px",
                            fontSize: "13px",
                          }}
                        />
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        <input
                          type="number"
                          min="0"
                          placeholder={isLast ? "No limit (+)" : "Required"}
                          value={slab.max_referrals ?? ""}
                          onChange={(e) => handleRowChange(idx, "max_referrals", e.target.value)}
                          style={{
                            width: "140px",
                            background: "var(--bg-surface)",
                            border: "1px solid rgba(255, 255, 255, 0.12)",
                            color: "var(--text-main)",
                            padding: "8px 10px",
                            borderRadius: "6px",
                            fontSize: "13px",
                          }}
                        />
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            max="100"
                            value={slab.rate}
                            onChange={(e) => handleRowChange(idx, "rate", e.target.value)}
                            style={{
                              width: "90px",
                              background: "var(--bg-surface)",
                              border: "1px solid rgba(255, 255, 255, 0.12)",
                              color: "var(--primary)",
                              fontWeight: "700",
                              padding: "8px 10px",
                              borderRadius: "6px",
                              fontSize: "13px",
                            }}
                          />
                          <span style={{ color: "rgba(255, 255, 255, 0.5)", fontSize: "13px" }}>%</span>
                        </div>
                      </td>
                      <td style={{ padding: "10px 14px", textAlign: "center" }}>
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(idx)}
                          disabled={slabs.length <= 1}
                          title="Remove Row"
                          style={{
                            background: "transparent",
                            border: "none",
                            color: slabs.length <= 1 ? "rgba(255, 255, 255, 0.2)" : "#F87171",
                            cursor: slabs.length <= 1 ? "not-allowed" : "pointer",
                            padding: "6px",
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "12px" }}>
          <button
            type="button"
            onClick={handleSaveSlabs}
            disabled={savingSlabs}
            className={actionStyles.primary}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 24px",
              fontSize: "14px",
            }}
          >
            <Save size={16} />
            <span>{savingSlabs ? "Saving Slabs..." : "Save Slabs Configuration"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

