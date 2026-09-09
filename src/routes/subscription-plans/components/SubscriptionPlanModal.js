"use client";
import React, { useState } from "react";
import { Loader2, X, PlusCircle, MinusCircle, AlertCircle, Eye, CreditCard, Globe, ShieldCheck, Zap, Check, ArrowRight, Sparkles } from "lucide-react";
import LanguageTabNav from "@/components/languageTabNav";
import SubscriptionPlanPreviewModal from "./SubscriptionPlanPreviewModal";
import styles from "../subscriptionPlans.module.scss";

const DEFAULT_FORM_STATE = {
  id: "",
  name: "",
  name_ar: "",
  name_ph: "",
  description: "",
  description_ar: "",
  description_ph: "",
  price: "",
  currency: "$",
  credits: "",
  validity: "Valid 1 Month",
  validity_ar: "صالح لمدة شهر واحد",
  validity_ph: "May Bisa ng 1 Buwan",
  display_order: 1,
  badge: "",
  badge_ar: "",
  badge_ph: "",
  is_best_value: false,
  is_featured: false,
  is_active: true,
  features: { en: [""], ar: [""], ph: [""] },
};

export default function SubscriptionPlanModal({
  editTarget,
  plansCount,
  existingPlans = [],
  saving,
  onClose,
  onSubmit,
}) {
  const [activeLangTab, setActiveLangTab] = useState("en");
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const [formData, setFormData] = useState(() => {
    if (!editTarget) {
      return { ...DEFAULT_FORM_STATE, display_order: plansCount + 1 };
    }
    return {
      id: editTarget.id || "",
      name: editTarget.name || "",
      name_ar: editTarget.name_ar || "",
      name_ph: editTarget.name_ph || "",
      description: editTarget.description || "",
      description_ar: editTarget.description_ar || "",
      description_ph: editTarget.description_ph || "",
      price: editTarget.price !== undefined ? editTarget.price : "",
      currency: editTarget.currency || "$",
      credits: editTarget.credits !== undefined ? editTarget.credits : "",
      validity: editTarget.validity || "",
      validity_ar: editTarget.validity_ar || "",
      validity_ph: editTarget.validity_ph || "",
      display_order: editTarget.display_order || 1,
      badge: editTarget.badge || "",
      badge_ar: editTarget.badge_ar || "",
      badge_ph: editTarget.badge_ph || "",
      is_best_value: Boolean(editTarget.is_best_value),
      is_featured: Boolean(editTarget.is_featured),
      is_active: editTarget.is_active !== undefined ? Boolean(editTarget.is_active) : true,
      features: {
        en: Array.isArray(editTarget.features) && editTarget.features.length ? editTarget.features : [""],
        ar: Array.isArray(editTarget.features_ar) && editTarget.features_ar.length ? editTarget.features_ar : [""],
        ph: Array.isArray(editTarget.features_ph) && editTarget.features_ph.length ? editTarget.features_ph : [""],
      },
    };
  });

  const generateSlug = (text) =>
    (text || "").toString().toLowerCase().trim().replace(/\s+/g, "_").replace(/[^a-z0-9_-]/g, "");

  const updateField = (key, val) => {
    setFormData((prev) => ({ ...prev, [key]: val }));
    if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: null }));
  };

  const handleNameChange = (langKey, val) => {
    setFormData((prev) => ({
      ...prev,
      [langKey]: val,
      ...(!editTarget && langKey === "name" && { id: generateSlug(val) }),
    }));
    if (fieldErrors[langKey]) setFieldErrors((prev) => ({ ...prev, [langKey]: null }));
  };

  const handleFeatureAction = (lang, action, index, value) => {
    setFormData((prev) => {
      const list = [...(prev.features[lang] || [])];
      if (action === "add") {
        if (list.length >= 3) {
          toast.error("Maximum 3 feature bullet points allowed");
          return prev;
        }
        list.push("");
      }
      else if (action === "remove") list.splice(index, 1);
      else if (action === "change") list[index] = value;
      return { ...prev, features: { ...prev.features, [lang]: list } };
    });
  };

  const safeTrim = (val) => String(val || "").trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {};

    // Display order uniqueness check
    const requestedOrder = Number(formData.display_order);
    if (isNaN(requestedOrder) || requestedOrder < 1) {
      errors.display_order = "Display Order must be a positive integer.";
    } else if (
      existingPlans.some(
        (p) => Number(p.display_order) === requestedOrder && p.id !== (editTarget ? editTarget.id : null)
      )
    ) {
      errors.display_order = `Order #${requestedOrder} is already taken by another plan. Each plan must have a unique order.`;
    }

    if (formData.price === "" || isNaN(Number(formData.price)) || Number(formData.price) < 0) {
      errors.price = "Valid price is required (e.g. 99).";
    }

    if (!safeTrim(formData.currency)) {
      errors.currency = "Currency symbol is required (e.g. $).";
    } else if (safeTrim(formData.currency).length > 10) {
      errors.currency = "Currency symbol must not exceed 10 characters.";
    }

    if (formData.credits === "" || isNaN(Number(formData.credits)) || Number(formData.credits) < 0) {
      errors.credits = "Valid credits allocation is required (e.g. 300).";
    }

    // Multilingual English
    if (!safeTrim(formData.name)) errors.name = "English Plan Name is required.";
    else if (safeTrim(formData.name).length > 60) errors.name = "English Plan Name must not exceed 60 characters.";

    if (!safeTrim(formData.validity)) errors.validity = "English Validity is required.";
    else if (safeTrim(formData.validity).length > 40) errors.validity = "English Validity must not exceed 40 characters.";

    if (!safeTrim(formData.badge)) errors.badge = "English Badge label is required.";
    else if (safeTrim(formData.badge).length > 30) errors.badge = "English Badge label must not exceed 30 characters.";

    if (!safeTrim(formData.description)) errors.description = "English Description is required.";
    else if (safeTrim(formData.description).length > 250) errors.description = "English Description must not exceed 250 characters (max 4 lines).";

    if (!formData.features?.en?.some((f) => safeTrim(f))) errors.features_en = "At least one feature bullet point is required in English.";
    else if (formData.features.en.some((f) => safeTrim(f).length > 70)) errors.features_en = "Each feature bullet point must not exceed 70 characters.";

    // Multilingual Arabic
    if (!safeTrim(formData.name_ar)) errors.name_ar = "Arabic Plan Name is required.";
    else if (safeTrim(formData.name_ar).length > 60) errors.name_ar = "Arabic Plan Name must not exceed 60 characters.";

    if (!safeTrim(formData.validity_ar)) errors.validity_ar = "Arabic Validity is required.";
    else if (safeTrim(formData.validity_ar).length > 40) errors.validity_ar = "Arabic Validity must not exceed 40 characters.";

    if (!safeTrim(formData.badge_ar)) errors.badge_ar = "Arabic Badge label is required.";
    else if (safeTrim(formData.badge_ar).length > 30) errors.badge_ar = "Arabic Badge label must not exceed 30 characters.";

    if (!safeTrim(formData.description_ar)) errors.description_ar = "Arabic Description is required.";
    else if (safeTrim(formData.description_ar).length > 250) errors.description_ar = "Arabic Description must not exceed 250 characters (max 4 lines).";

    if (!formData.features?.ar?.some((f) => safeTrim(f))) errors.features_ar = "At least one feature bullet point is required in Arabic.";
    else if (formData.features.ar.some((f) => safeTrim(f).length > 70)) errors.features_ar = "Each feature bullet point must not exceed 70 characters.";

    // Multilingual Filipino
    if (!safeTrim(formData.name_ph)) errors.name_ph = "Filipino Plan Name is required.";
    else if (safeTrim(formData.name_ph).length > 60) errors.name_ph = "Filipino Plan Name must not exceed 60 characters.";

    if (!safeTrim(formData.validity_ph)) errors.validity_ph = "Filipino Validity is required.";
    else if (safeTrim(formData.validity_ph).length > 40) errors.validity_ph = "Filipino Validity must not exceed 40 characters.";

    if (!safeTrim(formData.badge_ph)) errors.badge_ph = "Filipino Badge label is required.";
    else if (safeTrim(formData.badge_ph).length > 30) errors.badge_ph = "Filipino Badge label must not exceed 30 characters.";

    if (!safeTrim(formData.description_ph)) errors.description_ph = "Filipino Description is required.";
    else if (safeTrim(formData.description_ph).length > 250) errors.description_ph = "Filipino Description must not exceed 250 characters (max 4 lines).";

    if (!formData.features?.ph?.some((f) => safeTrim(f))) errors.features_ph = "At least one feature bullet point is required in Filipino.";
    else if (formData.features.ph.some((f) => safeTrim(f).length > 70)) errors.features_ph = "Each feature bullet point must not exceed 70 characters.";

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      if (errors.name || errors.validity || errors.badge || errors.description || errors.features_en) {
        setActiveLangTab("en");
      } else if (errors.name_ar || errors.validity_ar || errors.badge_ar || errors.description_ar || errors.features_ar) {
        setActiveLangTab("ar");
      } else if (errors.name_ph || errors.validity_ph || errors.badge_ph || errors.description_ph || errors.features_ph) {
        setActiveLangTab("ph");
      }
      return;
    }

    const payload = {
      ...formData,
      id: editTarget ? editTarget.id : safeTrim(formData.id) || generateSlug(formData.name) || `plan_${Date.now()}`,
      name: safeTrim(formData.name),
      price: Number(formData.price),
      credits: Number(formData.credits),
      display_order: Number(formData.display_order) || 1,
      features: formData.features.en.map((f) => safeTrim(f)).filter(Boolean),
      features_ar: formData.features.ar.map((f) => safeTrim(f)).filter(Boolean),
      features_ph: formData.features.ph.map((f) => safeTrim(f)).filter(Boolean),
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      const msg = err.message || "";
      if (msg.toLowerCase().includes("character varying(10)") || msg.toLowerCase().includes("currency")) {
        setFieldErrors((prev) => ({
          ...prev,
          currency: "Value is too long. Currency symbol must not exceed 10 characters (e.g. $, USD).",
        }));
      } else if (msg.toLowerCase().includes("already exists")) {
        setFieldErrors({ name: "Plan ID already exists. Please choose another name." });
        setActiveLangTab("en");
      } else if (msg.toLowerCase().includes("row-level security policy")) {
        toast.error("Database Permission Error: RLS policy blocks saving subscription plans. Run SQL query to enable write permissions.");
      } else {
        toast.error(msg);
      }
    }
  };

  const langConfig = {
    en: {
      nameKey: "name", validityKey: "validity", descKey: "description", badgeKey: "badge", featureErrKey: "features_en",
      nameLabel: "English Name", validityLabel: "English Validity", descLabel: "English Description", badgeLabel: "Badge Label (English)",
      namePh: "e.g. BASIC", validityPh: "e.g. Valid 1 Month", descPh: "For beginners starting AI trading...", badgePh: "e.g. BEST VALUE, MOST POPULAR",
      featureHeading: "English Feature Bullet Points", addBtnLabel: "Add English Bullet", required: true,
    },
    ar: {
      nameKey: "name_ar", validityKey: "validity_ar", descKey: "description_ar", badgeKey: "badge_ar", featureErrKey: "features_ar",
      nameLabel: "Arabic Name (الاسم بالعربية)", validityLabel: "Arabic Validity (الصلاحية بالعربية)", descLabel: "Arabic Description (الوصف بالعربية)", badgeLabel: "Badge Label (Arabic)",
      namePh: "e.g. أساسي", validityPh: "e.g. صالح لمدة شهر واحد", descPh: "للمستثمرين الذين بدأوا للتو...", badgePh: "e.g. أفضل قيمة",
      featureHeading: "Arabic Feature Bullet Points", addBtnLabel: "إضافة ميزة بالعربية", isRtl: true, required: true,
    },
    ph: {
      nameKey: "name_ph", validityKey: "validity_ph", descKey: "description_ph", badgeKey: "badge_ph", featureErrKey: "features_ph",
      nameLabel: "Filipino Name (Pangalan sa Filipino)", validityLabel: "Filipino Validity (Bisa sa Filipino)", descLabel: "Filipino Description (Paglalarawan sa Filipino)", badgeLabel: "Badge Label (Filipino)",
      namePh: "e.g. BASIC PLAN", validityPh: "e.g. May Bisa ng 1 Buwan", descPh: "Para sa mga mamumuhunan...", badgePh: "e.g. PINAKAMAHUSAY NA HALAGA",
      featureHeading: "Filipino Feature Bullet Points", addBtnLabel: "Magdagdag ng Tampok sa Filipino", required: true,
    },
  }[activeLangTab];

  const currentPlanForPreview = {
    id: formData.id || generateSlug(formData.name) || "new_plan",
    name: formData.name || "Sample Plan",
    name_ar: formData.name_ar || formData.name || "خطة جديدة",
    name_ph: formData.name_ph || formData.name || "Bagong Plano",
    price: formData.price !== "" ? formData.price : "0",
    currency: formData.currency || "$",
    credits: formData.credits !== "" ? formData.credits : "0",
    validity: formData.validity || "Valid 1 Month",
    validity_ar: formData.validity_ar || "صالح لمدة شهر واحد",
    validity_ph: formData.validity_ph || "May Bisa ng 1 Buwan",
    badge: formData.badge || "",
    badge_ar: formData.badge_ar || "",
    badge_ph: formData.badge_ph || "",
    description: formData.description || "",
    description_ar: formData.description_ar || "",
    description_ph: formData.description_ph || "",
    is_best_value: Boolean(formData.is_best_value),
    is_featured: Boolean(formData.is_featured),
    is_active: Boolean(formData.is_active),
    display_order: Number(formData.display_order) || 1,
    features: Array.isArray(formData.features?.en) ? formData.features.en.filter(Boolean) : [],
    features_ar: Array.isArray(formData.features?.ar) ? formData.features.ar.filter(Boolean) : [],
    features_ph: Array.isArray(formData.features?.ph) ? formData.features.ph.filter(Boolean) : [],
  };

  return (
    <div className={styles.modalOverlay || styles.modalBackdrop} onClick={onClose}>
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3>{editTarget ? `Edit Subscription Plan: ${editTarget.name}` : "Create New Subscription Plan"}</h3>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              className={styles.previewHeaderBtn}
              onClick={() => setShowPreviewModal(true)}
              title="Preview Multilingual Web View (3 Languages)"
            >
              <Eye size={15} /> Preview (3 Languages)
            </button>
            <button className={styles.closeBtn} onClick={onClose} aria-label="Close modal">
              <X size={20} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "contents" }}>
          <div className={styles.modalBody}>
            {/* 1. Basic Info */}
            <div className={styles.sectionHeader}>
              <CreditCard size={16} /> 1. Basic & Pricing Information
            </div>

            <div className={styles.formGrid}>
              <div className={styles.fieldGroup}>
                <label>Display Order <span className={styles.reqStar}>*</span></label>
                <input
                  type="number"
                  min="1"
                  className={fieldErrors.display_order ? styles.hasError : ""}
                  value={formData.display_order}
                  onChange={(e) => updateField("display_order", e.target.value)}
                  required
                />
                {fieldErrors.display_order && (
                  <span className={styles.fieldError}>
                    <AlertCircle size={12} /> {fieldErrors.display_order}
                  </span>
                )}
              </div>

              <div className={styles.fieldGroup}>
                <label>Price ($) <span className={styles.reqStar}>*</span></label>
                <input type="number" step="0.01" min="0" placeholder="e.g. 99" className={fieldErrors.price ? styles.hasError : ""} value={formData.price} onChange={(e) => updateField("price", e.target.value)} required />
                {fieldErrors.price && <span className={styles.fieldError}><AlertCircle size={12} /> {fieldErrors.price}</span>}
              </div>

              <div className={styles.fieldGroup}>
                <label>Currency Symbol <span className={styles.reqStar}>*</span></label>
                <input
                  type="text"
                  className={fieldErrors.currency ? styles.hasError : ""}
                  placeholder="e.g. $"
                  value={formData.currency}
                  onChange={(e) => updateField("currency", e.target.value)}
                  maxLength={10}
                  required
                />
                {fieldErrors.currency && (
                  <span className={styles.fieldError}>
                    <AlertCircle size={12} /> {fieldErrors.currency}
                  </span>
                )}
              </div>

              <div className={styles.fieldGroup}>
                <label>Credits Allocation <span className={styles.reqStar}>*</span></label>
                <input type="number" min="0" placeholder="e.g. 300" className={fieldErrors.credits ? styles.hasError : ""} value={formData.credits} onChange={(e) => updateField("credits", e.target.value)} required />
                {fieldErrors.credits && <span className={styles.fieldError}><AlertCircle size={12} /> {fieldErrors.credits}</span>}
              </div>
            </div>

            <hr style={{ border: "none", borderTop: "1px solid #1f1f1f", margin: "4px 0" }} />

            {/* 2. Multilingual Section */}
            <div className={styles.sectionHeader}>
              <Globe size={16} /> 2. Multilingual Plan Details & Feature Bullets
            </div>

            <LanguageTabNav activeTab={activeLangTab} onChangeTab={setActiveLangTab} />

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div className={styles.formGrid}>
                <div className={styles.fieldGroup}>
                  <label>{langConfig.nameLabel} <span className={styles.reqStar}>*</span></label>
                  <input
                    type="text"
                    maxLength={60}
                    className={`${langConfig.isRtl ? styles.rtlInput : ""} ${fieldErrors[langConfig.nameKey] ? styles.hasError : ""}`}
                    placeholder={`${langConfig.namePh} (Max 60 chars)`}
                    value={formData[langConfig.nameKey] || ""}
                    onChange={(e) => handleNameChange(langConfig.nameKey, e.target.value)}
                    dir={langConfig.isRtl ? "rtl" : "ltr"}
                    required
                  />
                  {fieldErrors[langConfig.nameKey] && <span className={styles.fieldError}><AlertCircle size={12} /> {fieldErrors[langConfig.nameKey]}</span>}
                </div>

                <div className={styles.fieldGroup}>
                  <label>{langConfig.validityLabel} <span className={styles.reqStar}>*</span></label>
                  <input
                    type="text"
                    maxLength={40}
                    className={`${langConfig.isRtl ? styles.rtlInput : ""} ${fieldErrors[langConfig.validityKey] ? styles.hasError : ""}`}
                    placeholder={`${langConfig.validityPh} (Max 40 chars)`}
                    value={formData[langConfig.validityKey] || ""}
                    onChange={(e) => updateField(langConfig.validityKey, e.target.value)}
                    dir={langConfig.isRtl ? "rtl" : "ltr"}
                    required
                  />
                  {fieldErrors[langConfig.validityKey] && <span className={styles.fieldError}><AlertCircle size={12} /> {fieldErrors[langConfig.validityKey]}</span>}
                </div>

                <div className={styles.fieldGroup}>
                  <label>{langConfig.badgeLabel} <span className={styles.reqStar}>*</span></label>
                  <input
                    type="text"
                    maxLength={30}
                    className={`${langConfig.isRtl ? styles.rtlInput : ""} ${fieldErrors[langConfig.badgeKey] ? styles.hasError : ""}`}
                    placeholder={`${langConfig.badgePh} (Max 30 chars)`}
                    value={formData[langConfig.badgeKey] || ""}
                    onChange={(e) => updateField(langConfig.badgeKey, e.target.value)}
                    dir={langConfig.isRtl ? "rtl" : "ltr"}
                    required
                  />
                  {fieldErrors[langConfig.badgeKey] && (
                    <span className={styles.fieldError}>
                      <AlertCircle size={12} /> {fieldErrors[langConfig.badgeKey]}
                    </span>
                  )}
                </div>

                <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <label style={{ margin: 0, color: "#FFFFFF" }}>
                      {langConfig.descLabel} <span className={styles.reqStar}>*</span>
                    </label>
                    <span style={{ fontSize: 11, color: "#A1A1AA", fontWeight: 400 }}>
                      {(formData[langConfig.descKey] || "").length}/250 chars (Max 4 lines)
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    maxLength={250}
                    className={`${langConfig.isRtl ? styles.rtlInput : ""} ${fieldErrors[langConfig.descKey] ? styles.hasError : ""}`}
                    placeholder={langConfig.descPh}
                    value={formData[langConfig.descKey] || ""}
                    onChange={(e) => updateField(langConfig.descKey, e.target.value)}
                    dir={langConfig.isRtl ? "rtl" : "ltr"}
                    required
                  />
                  {fieldErrors[langConfig.descKey] && (
                    <span className={styles.fieldError}>
                      <AlertCircle size={12} /> {fieldErrors[langConfig.descKey]}
                    </span>
                  )}
                </div>
              </div>

              <div className={styles.featureListSection}>
                <div className={styles.featureListHeader}>
                  <h4>{langConfig.featureHeading} <span className={styles.reqStar}>*</span> <span style={{ fontSize: 11, color: "#A1A1AA", fontWeight: 400 }}>(Max 70 chars per bullet)</span></h4>
                  <button
                    type="button"
                    className={styles.addFeatureBtn}
                    onClick={() => handleFeatureAction(activeLangTab, "add")}
                    style={
                      (formData.features[activeLangTab] || []).length >= 3
                        ? { opacity: 0.6 }
                        : {}
                    }
                  >
                    <PlusCircle size={14} /> {langConfig.addBtnLabel}
                  </button>
                </div>

                {(formData.features[activeLangTab] || [""]).map((feat, idx) => (
                  <div key={idx} className={styles.featureRow}>
                    <input
                      type="text"
                      maxLength={70}
                      className={`${langConfig.isRtl ? styles.rtlInput : ""} ${fieldErrors[langConfig.featureErrKey] ? styles.hasError : ""}`}
                      placeholder={`Bullet #${idx + 1} (Max 70 chars)`}
                      value={feat}
                      onChange={(e) => {
                        handleFeatureAction(activeLangTab, "change", idx, e.target.value);
                        if (fieldErrors[langConfig.featureErrKey]) {
                          setFieldErrors((prev) => ({ ...prev, [langConfig.featureErrKey]: null }));
                        }
                      }}
                      dir={langConfig.isRtl ? "rtl" : "ltr"}
                      required={idx === 0}
                    />
                    {formData.features[activeLangTab]?.length > 1 && (
                      <button type="button" className={styles.removeFeatureBtn} onClick={() => handleFeatureAction(activeLangTab, "remove", idx)}>
                        <MinusCircle size={16} />
                      </button>
                    )}
                  </div>
                ))}

                {fieldErrors[langConfig.featureErrKey] && (
                  <span className={styles.fieldError}>
                    <AlertCircle size={12} /> {fieldErrors[langConfig.featureErrKey]}
                  </span>
                )}

                {(formData.features[activeLangTab] || []).length >= 3 && (
                  <span style={{ fontSize: "12px", color: "#ef4444", fontWeight: 600, display: "flex", alignItems: "center", gap: 4, marginTop: 6 }}>
                    <AlertCircle size={13} /> Maximum 3 feature bullet points allowed per language.
                  </span>
                )}
              </div>
            </div>

            <hr style={{ border: "none", borderTop: "1px solid #1f1f1f", margin: "4px 0" }} />

            {/* 3. Status & Visibility Checkboxes */}
            <div className={styles.sectionHeader}>
              <ShieldCheck size={16} /> 3. Visibility & Card Highlights Settings
            </div>

            <div className={styles.formGrid}>
              <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                <div className={styles.checkboxGroup}>
                  <label className={styles.checkboxLabel}>
                    <input type="checkbox" checked={formData.is_best_value} onChange={(e) => updateField("is_best_value", e.target.checked)} />
                    Mark as "Is Best Value"
                  </label>
                  <label className={styles.checkboxLabel}>
                    <input type="checkbox" checked={formData.is_featured} onChange={(e) => updateField("is_featured", e.target.checked)} />
                    Mark as "Is Featured"
                  </label>
                  <label className={styles.checkboxLabel}>
                    <input type="checkbox" checked={formData.is_active} onChange={(e) => updateField("is_active", e.target.checked)} />
                    Plan Active Status
                  </label>
                </div>
              </div>
            </div>

            <hr style={{ border: "none", borderTop: "1px solid #1f1f1f", margin: "4px 0" }} />

            {/* 4. Live Card Web Preview Below Form */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <div className={styles.sectionHeader} style={{ margin: 0 }}>
                <Sparkles size={16} /> 4. Live Web Card Preview ({activeLangTab === "ar" ? "Arabic" : activeLangTab === "ph" ? "Filipino" : "English"})
              </div>
              <button
                type="button"
                className={styles.previewHeaderBtn}
                onClick={() => setShowPreviewModal(true)}
              >
                <Eye size={14} /> Open 3-Language Popup Preview
              </button>
            </div>

            <div
              style={{
                background: "#141414",
                border: formData.is_featured || formData.is_best_value
                  ? "1.5px solid #18C98B"
                  : "1px solid #262626",
                borderRadius: 14,
                padding: 20,
                boxShadow: formData.is_featured || formData.is_best_value
                  ? "0 8px 24px rgba(24, 201, 139, 0.2)"
                  : "0 6px 18px rgba(0, 0, 0, 0.6)",
                position: "relative",
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
              dir={langConfig.isRtl ? "rtl" : "ltr"}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                {formData[langConfig.badgeKey] ? (
                  <span
                    className={`${styles.badgePill} ${formData.is_best_value ? styles.gold : styles.purple}`}
                    style={{ fontSize: 11, padding: "4px 12px" }}
                  >
                    {formData[langConfig.badgeKey]}
                  </span>
                ) : (
                  <span />
                )}
                <span style={{ fontSize: 11, fontWeight: 700, color: formData.is_active ? "#34d399" : "#A1A1AA" }}>
                  ● {formData.is_active ? "Active Tier" : "Inactive"}
                </span>
              </div>

              <div>
                <h3 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 800, color: "#FFFFFF" }}>
                  {formData[langConfig.nameKey] || "Plan Name Preview"}
                </h3>
                {formData[langConfig.descKey] ? (
                  <p style={{ margin: "0 0 10px", fontSize: 12, color: "#A1A1AA", lineHeight: 1.5 }}>
                    {formData[langConfig.descKey]}
                  </p>
                ) : null}
                <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                  <span style={{ fontSize: 28, fontWeight: 900, color: "#18C98B" }}>
                    {formData.currency || "$"}{formData.price !== "" ? formData.price : "0"}
                  </span>
                  {formData[langConfig.validityKey] && (
                    <span style={{ fontSize: 12, color: "#A1A1AA", fontWeight: 500 }}>
                      / {formData[langConfig.validityKey]}
                    </span>
                  )}
                </div>
              </div>

              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  background: "rgba(24, 201, 139, 0.14)",
                  border: "1px solid rgba(24, 201, 139, 0.3)",
                  borderRadius: 8,
                  color: "#18C98B",
                  fontWeight: 700,
                  fontSize: 13,
                  width: "fit-content",
                }}
              >
                <Zap size={14} fill="#18C98B" color="#18C98B" /> {formData.credits || 0} Usage Credits
              </div>

              {(formData.features[activeLangTab] || []).filter(Boolean).length > 0 && (
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                  {(formData.features[activeLangTab] || []).filter(Boolean).map((feat, idx) => (
                    <li key={idx} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#D4D4D8" }}>
                      <div style={{ width: 16, height: 16, borderRadius: "50%", background: "rgba(16, 185, 129, 0.18)", display: "flex", alignItems: "center", justifyContent: "center", color: "#34d399", flexShrink: 0 }}>
                        <Check size={10} strokeWidth={3} />
                      </div>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => setShowPreviewModal(true)}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, marginRight: "auto" }}
            >
              <Eye size={16} /> Live Preview (3 Languages)
            </button>
            <button type="button" className={styles.secondaryBtn} onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className={styles.primaryBtn} disabled={saving}>
              {saving ? <><Loader2 size={16} className={styles.spinner} /> Saving...</> : editTarget ? "Save Plan Changes" : "Create Plan"}
            </button>
          </div>
        </form>
      </div>

      {/* 3-Language Full Preview Popup Modal */}
      {showPreviewModal && (
        <SubscriptionPlanPreviewModal
          plan={currentPlanForPreview}
          onClose={() => setShowPreviewModal(false)}
        />
      )}
    </div>
  );
}
