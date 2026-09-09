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
    <div className={styles.modalOverlay || styles.modalBackdrop} onClick={onClose}>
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
              background: "#141414",
              border: plan.is_featured || plan.is_best_value
                ? "1.5px solid #18C98B"
                : "1px solid #262626",
              borderRadius: 16,
              padding: 24,
              boxShadow: plan.is_featured || plan.is_best_value
                ? "0 10px 30px rgba(24, 201, 139, 0.25), 0 0 15px rgba(24, 201, 139, 0.15)"
                : "0 10px 25px rgba(0, 0, 0, 0.8)",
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
              <span style={{ fontSize: 11, fontWeight: 700, color: plan.is_active ? "#34d399" : "#A1A1AA" }}>
                ● {plan.is_active ? "Active Tier" : "Inactive"}
              </span>
            </div>

            {/* Plan Name & Price */}
            <div>
              <h3 style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 800, color: "#FFFFFF" }}>
                {langContent.name}
              </h3>
              {langContent.description && (
                <p style={{ margin: "0 0 14px", fontSize: 13, color: "#A1A1AA", lineHeight: 1.5 }}>
                  {langContent.description}
                </p>
              )}
              <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <span style={{ fontSize: 32, fontWeight: 900, color: "#18C98B", textShadow: "0 0 15px rgba(24, 201, 139, 0.3)" }}>
                  {plan.currency || "$"}{plan.price}
                </span>
                {langContent.validity && (
                  <span style={{ fontSize: 13, color: "#A1A1AA", fontWeight: 500 }}>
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
                background: "rgba(24, 201, 139, 0.14)",
                border: "1px solid rgba(24, 201, 139, 0.3)",
                borderRadius: 10,
                color: "#18C98B",
                fontWeight: 700,
                fontSize: 14,
                width: "fit-content",
              }}
            >
              <Zap size={16} fill="#18C98B" color="#18C98B" /> {plan.credits} Usage Credits
            </div>

            <hr style={{ border: "none", borderTop: "1px solid #262626", margin: "4px 0" }} />

            {/* Feature Bullets */}
            {langContent.features.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <h4 style={{ margin: 0, fontSize: 12, fontWeight: 700, textTransform: "uppercase", color: "#A1A1AA", letterSpacing: "0.05em" }}>
                  {previewLangTab === "ar" ? "الميزات المضمنة" : previewLangTab === "ph" ? "KASAMANG TAMPOK" : "INCLUDED FEATURES"}
                </h4>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
                  {langContent.features.map((feat, idx) => (
                    <li key={idx} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#D4D4D8" }}>
                      <div style={{ width: 18, height: 18, borderRadius: "50%", background: "rgba(16, 185, 129, 0.18)", display: "flex", alignItems: "center", justifyContent: "center", color: "#34d399", flexShrink: 0 }}>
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
                height: 44,
                fontSize: 14,
                marginTop: 4,
                background: "linear-gradient(135deg, #20DF9A 0%, #18C98B 50%, #129A6A 100%)",
                color: "#000000",
                fontWeight: 800,
                border: "1px solid #20DF9A",
                boxShadow: "0 4px 14px rgba(24, 201, 139, 0.4)",
              }}
            >
              {previewLangTab === "ar" ? "اختر الخطة" : previewLangTab === "ph" ? "Pumili ng Plan" : "Choose Plan"}
              <ArrowRight size={16} style={langContent.isRtl ? { transform: "rotate(180deg)" } : {}} />
            </button>

            {/* Card Footer Metadata */}
            <div style={{ fontSize: 11, color: "#A1A1AA", display: "flex", justifyContent: "space-between", paddingTop: 4 }}>
              <span>Order #{plan.display_order}</span>
              <span>ID: <code style={{ background: "#1c1c1c", color: "#18C98B", padding: "1px 6px", borderRadius: 4, border: "1px solid #262626" }}>{plan.id}</code></span>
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
