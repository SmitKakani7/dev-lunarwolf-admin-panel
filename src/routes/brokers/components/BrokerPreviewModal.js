"use client";
import React, { useState } from "react";
import LanguageTabNav from "@/components/languageTabNav";
import { X, Building2, Server, Shield, Link as LinkIcon, ExternalLink } from "lucide-react";
import styles from "../brokers.module.scss";

export default function BrokerPreviewModal({ broker, onClose }) {
  const [previewLangTab, setPreviewLangTab] = useState("en");
  const [logoErr, setLogoErr] = useState(false);

  if (!broker) return null;

  const isValidImgSrc = (src) => {
    if (!src || typeof src !== "string") return false;
    const clean = src.trim().toLowerCase();
    return clean.startsWith("http://") || clean.startsWith("https://") || clean.startsWith("data:image/") || clean.startsWith("/");
  };

  const renderHighlightIcon = (type) => {
    switch (type) {
      case "server":
        return <Server size={14} style={{ color: "#0b56db" }} />;
      case "shield":
        return <Shield size={14} style={{ color: "#16a34a" }} />;
      default:
        return <LinkIcon size={14} style={{ color: "#6366f1" }} />;
    }
  };

  // Get active language dynamic content with fallbacks
  const getLangData = () => {
    if (previewLangTab === "ar") {
      return {
        name: broker.name_ar || broker.name || broker.id,
        subtitle: broker.subtitle_ar || broker.subtitle || "",
        description: broker.description_ar || broker.description || "",
        features: Array.isArray(broker.features_ar) && broker.features_ar.length > 0
          ? broker.features_ar
          : Array.isArray(broker.features) ? broker.features : [],
        highlights: (Array.isArray(broker.highlights) ? broker.highlights : []).map((h) => ({
          ...h,
          title: h.title_ar || h.title,
          sub: h.sub_ar || h.sub,
        })),
        isRtl: true,
      };
    }

    if (previewLangTab === "ph") {
      return {
        name: broker.name_ph || broker.name || broker.id,
        subtitle: broker.subtitle_ph || broker.subtitle || "",
        description: broker.description_ph || broker.description || "",
        features: Array.isArray(broker.features_ph) && broker.features_ph.length > 0
          ? broker.features_ph
          : Array.isArray(broker.features) ? broker.features : [],
        highlights: (Array.isArray(broker.highlights) ? broker.highlights : []).map((h) => ({
          ...h,
          title: h.title_ph || h.title,
          sub: h.sub_ph || h.sub,
        })),
        isRtl: false,
      };
    }

    // Default English
    return {
      name: broker.name || broker.id,
      subtitle: broker.subtitle || "",
      description: broker.description || "",
      features: Array.isArray(broker.features) ? broker.features : [],
      highlights: Array.isArray(broker.highlights) ? broker.highlights : [],
      isRtl: false,
    };
  };

  const langContent = getLangData();

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div
        className={styles.modalCard}
        style={{ maxWidth: 560, width: "100%" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div>
            <h2 className={styles.modalTitle}>Broker Web Preview</h2>
            <p className={styles.modalSubtitle}>
              Preview how this broker card displays on the live web app in each language
            </p>
          </div>
          <button type="button" className={styles.btnClose} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className={styles.modalBody} style={{ gap: 16 }}>
          {/* Shared 3-Language Tab Bar */}
          <LanguageTabNav activeTab={previewLangTab} onChangeTab={setPreviewLangTab} />

          {/* Rendered Web Card View */}
          <div
            className={styles.brokerCard}
            style={{
              boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
              border: "1px solid #e2e8f0",
              margin: 0,
            }}
            dir={langContent.isRtl ? "rtl" : "ltr"}
          >
            <div>
              {/* Header */}
              <div className={styles.cardHeader}>
                <div className={styles.logoWrapper}>
                  {isValidImgSrc(broker.logo) && !logoErr ? (
                    <img
                      src={broker.logo}
                      alt={langContent.name}
                      onError={() => setLogoErr(true)}
                    />
                  ) : (
                    <Building2 size={24} style={{ color: "#94a3b8" }} />
                  )}
                </div>

                <div className={styles.titleArea}>
                  <h3 className={styles.brokerName}>{langContent.name}</h3>
                  {langContent.subtitle && (
                    <p className={styles.brokerSubtitle}>{langContent.subtitle}</p>
                  )}
                </div>
              </div>

              {/* Description */}
              {langContent.description && (
                <p className={styles.cardDescription}>{langContent.description}</p>
              )}

              {/* Key Features */}
              {langContent.features.length > 0 && (
                <div className={styles.sectionBlock}>
                  <h4>{previewLangTab === "ar" ? "الميزات الرئيسية" : previewLangTab === "ph" ? "MGA TAMPOK" : "KEY FEATURES"}</h4>
                  <ul className={styles.featuresList}>
                    {langContent.features.map((feat, idx) => (
                      <li key={idx} style={previewLangTab === "ar" ? { color: "#0b56db" } : {}}>
                        {feat}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Highlights */}
              {langContent.highlights.length > 0 && (
                <div className={styles.sectionBlock}>
                  <h4>{previewLangTab === "ar" ? "أبرز النقاط" : previewLangTab === "ph" ? "MGA HIGHLIGHT" : "HIGHLIGHTS"}</h4>
                  <div className={styles.highlightsGrid}>
                    {langContent.highlights.map((hl, idx) => (
                      <div key={hl.id || idx} className={styles.highlightItem}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                          {renderHighlightIcon(hl.type)}
                          <span className={styles.hlTitle}>{hl.title || "Highlight"}</span>
                        </div>
                        {hl.sub && <span className={styles.hlSub}>{hl.sub}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className={styles.cardFooter}>
              <div style={{ fontSize: 11, color: "#64748b" }}>
                {broker.category || "Brokers"} • ID: <code style={{ background: "#f1f5f9", padding: "1px 4px" }}>{broker.id}</code>
              </div>

              {broker.website_url && (
                <a
                  href={broker.website_url}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.btnSecondary}
                  style={{ height: 26, fontSize: 11, padding: "0 8px" }}
                >
                  <ExternalLink size={12} /> Visit Site
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className={styles.modalFooter}>
          <button type="button" className={styles.btnSecondary} onClick={onClose}>
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
}
