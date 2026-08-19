"use client";
import React, { useState } from "react";
import LanguageTabNav from "@/components/languageTabNav";
import { X, Zap, Check, ArrowRight } from "lucide-react";
import styles from "../subscriptionPlans.module.scss";

export default function SubscriptionPlanPreviewModal({ plan, onClose }) {
  const [previewLangTab, setPreviewLangTab] = useState("en");

  if (!plan) return null;

  // Extract dynamic language content with fallbacks
  const getLangData = () => {
    if (previewLangTab === "ar") {
      return {
        name: plan.name_ar || plan.name || plan.id,
        badge: plan.badge_ar || plan.badge || "",
        validity: plan.validity_ar || plan.validity || "",
        description: plan.description_ar || plan.description || "",
        features: Array.isArray(plan.features_ar) && plan.features_ar.length > 0
          ? plan.features_ar
          : Array.isArray(plan.features) ? plan.features : [],
        isRtl: true,
      };
    }

    if (previewLangTab === "ph") {
      return {
        name: plan.name_ph || plan.name || plan.id,
        badge: plan.badge_ph || plan.badge || "",
        validity: plan.validity_ph || plan.validity || "",
        description: plan.description_ph || plan.description || "",
        features: Array.isArray(plan.features_ph) && plan.features_ph.length > 0
          ? plan.features_ph
          : Array.isArray(plan.features) ? plan.features : [],
        isRtl: false,
      };
    }

    // Default English
    return {
      name: plan.name || plan.id,
      badge: plan.badge || "",
      validity: plan.validity || "",
      description: plan.description || "",
      features: Array.isArray(plan.features) ? plan.features : [],
      isRtl: false,
    };
  };

  const langContent = getLangData();

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div
        className={styles.modalCard}
        style={{ maxWidth: 520, width: "100%" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div>
            <h3>Subscription Plan Web Preview</h3>
            <p className={styles.pageSubtitle} style={{ marginTop: 2 }}>
              Preview how this plan card displays on the live web app in each language
            </p>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className={styles.modalBody} style={{ gap: 16 }}>
          {/* Shared 3-Language Tab Bar */}
          <LanguageTabNav activeTab={previewLangTab} onChangeTab={setPreviewLangTab} />

          {/* Rendered Live Web App Plan Card View */}
          <div
            style={{
              background: plan.is_featured || plan.is_best_value
                ? "linear-gradient(145deg, #ffffff 0%, #f0f7ff 100%)"
                : "#ffffff",
              border: plan.is_featured || plan.is_best_value
                ? "2px solid #3b82f6"
                : "1px solid #e2e8f0",
              borderRadius: 16,
              padding: 24,
              boxShadow: "0 10px 25px -5px rgba(59, 130, 246, 0.1)",
              position: "relative",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
            dir={langContent.isRtl ? "rtl" : "ltr"}
          >
            {/* Top Badge & Status */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              {langContent.badge ? (
                <span
                  className={`${styles.badgePill} ${plan.is_best_value ? styles.gold : styles.purple}`}
                  style={{ fontSize: 11, padding: "4px 12px" }}
                >
                  {langContent.badge}
                </span>
              ) : (
                <span />
              )}
              <span style={{ fontSize: 11, fontWeight: 600, color: plan.is_active ? "#16a34a" : "#94a3b8" }}>
                ● {plan.is_active ? "Active Tier" : "Inactive"}
              </span>
            </div>

            {/* Plan Name & Price */}
            <div>
              <h3 style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 800, color: "#0f172a" }}>
                {langContent.name}
              </h3>
              {langContent.description && (
                <p style={{ margin: "0 0 14px", fontSize: 13, color: "#64748b", lineHeight: 1.5 }}>
                  {langContent.description}
                </p>
              )}
              <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <span style={{ fontSize: 32, fontWeight: 800, color: "#0f172a" }}>
                  {plan.currency || "$"}{plan.price}
                </span>
                {langContent.validity && (
                  <span style={{ fontSize: 13, color: "#64748b", fontWeight: 500 }}>
                    / {langContent.validity}
                  </span>
                )}
              </div>
            </div>

            {/* Credits Allocation Badge */}
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "8px 14px",
                background: "rgba(59, 130, 246, 0.08)",
                border: "1px solid rgba(59, 130, 246, 0.2)",
                borderRadius: 10,
                color: "#2563eb",
                fontWeight: 700,
                fontSize: 14,
                width: "fit-content",
              }}
            >
              <Zap size={16} fill="#2563eb" /> {plan.credits} Usage Credits
            </div>

            <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "4px 0" }} />

            {/* Feature Bullets */}
            {langContent.features.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <h4 style={{ margin: 0, fontSize: 12, fontWeight: 700, textTransform: "uppercase", color: "#94a3b8", letterSpacing: "0.05em" }}>
                  {previewLangTab === "ar" ? "الميزات المضمنة" : previewLangTab === "ph" ? "KASAMANG TAMPOK" : "INCLUDED FEATURES"}
                </h4>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
                  {langContent.features.map((feat, idx) => (
                    <li key={idx} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#334155" }}>
                      <div style={{ width: 18, height: 18, borderRadius: "50%", background: "#dcfce7", display: "flex", alignItems: "center", justifyContent: "center", color: "#16a34a", flexShrink: 0 }}>
                        <Check size={12} strokeWidth={3} />
                      </div>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* CTA Button */}
            <button
              type="button"
              className={styles.primaryBtn}
              style={{
                width: "100%",
                justifyContent: "center",
                height: 42,
                fontSize: 14,
                marginTop: 4,
                background: plan.is_best_value ? "#2563eb" : "#0f172a",
              }}
            >
              {previewLangTab === "ar" ? "اختر الخطة" : previewLangTab === "ph" ? "Pumili ng Plan" : "Choose Plan"}
              <ArrowRight size={16} style={langContent.isRtl ? { transform: "rotate(180deg)" } : {}} />
            </button>

            {/* Card Footer Metadata */}
            <div style={{ fontSize: 11, color: "#94a3b8", display: "flex", justifyContent: "space-between", paddingTop: 4 }}>
              <span>Order #{plan.display_order}</span>
              <span>ID: <code style={{ background: "#f1f5f9", padding: "1px 4px", borderRadius: 4 }}>{plan.id}</code></span>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className={styles.modalFooter}>
          <button type="button" className={styles.secondaryBtn} onClick={onClose}>
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
}
