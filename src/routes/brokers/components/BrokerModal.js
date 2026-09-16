"use client";
import React, { useState } from "react";
import { X, Globe, Building2, Link as LinkIcon, Server, Shield, Trash2, Loader2, AlertCircle } from "lucide-react";
import { ImageUpload } from "@/components/image-upload";
import LanguageTabNav from "@/components/languageTabNav";
import styles from "../brokers.module.scss";

const DEFAULT_HIGHLIGHT = {
  id: "1",
  type: "link",
  title: "Best Arbitrage Brokers",
  title_ar: "أفضل وسطاء المراجحة",
  title_ph: "Pinakamahusay na Broker",
  sub: "Ultra-low latency arbitrage",
  sub_ar: "تداول مراجحة بفترة كمون فائقة الانخفاض",
  sub_ph: "Ultra-mababang latency",
};

export default function BrokerModal({ editTarget, categories = [], saving, onClose, onSubmit }) {
  const [formLangTab, setFormLangTab] = useState("en");
  const [fieldErrors, setFieldErrors] = useState({});

  const [formId, setFormId] = useState(editTarget?.id || "");
  const [formCategory, setFormCategory] = useState(editTarget?.category || "Brokers");
  const [formLogoUrl, setFormLogoUrl] = useState(editTarget?.logo || "");
  const [formLogoFile, setFormLogoFile] = useState(null);
  const [formWebsiteUrl, setFormWebsiteUrl] = useState(editTarget?.website_url || "");
  const [formIsActive, setFormIsActive] = useState(editTarget?.is_active !== undefined ? Boolean(editTarget.is_active) : true);

  // Multilingual fields
  const [formName, setFormName] = useState(editTarget?.name || "");
  const [formNameAr, setFormNameAr] = useState(editTarget?.name_ar || "");
  const [formNamePh, setFormNamePh] = useState(editTarget?.name_ph || "");
  const [formSubtitle, setFormSubtitle] = useState(editTarget?.subtitle || "");
  const [formSubtitleAr, setFormSubtitleAr] = useState(editTarget?.subtitle_ar || "");
  const [formSubtitlePh, setFormSubtitlePh] = useState(editTarget?.subtitle_ph || "");
  const [formDescription, setFormDescription] = useState(editTarget?.description || "");
  const [formDescriptionAr, setFormDescriptionAr] = useState(editTarget?.description_ar || "");
  const [formDescriptionPh, setFormDescriptionPh] = useState(editTarget?.description_ph || "");

  // Features
  const [formFeatures, setFormFeatures] = useState(
    Array.isArray(editTarget?.features) && editTarget.features.length ? [...editTarget.features] : [""]
  );
  const [formFeaturesAr, setFormFeaturesAr] = useState(
    Array.isArray(editTarget?.features_ar) && editTarget.features_ar.length ? [...editTarget.features_ar] : [""]
  );
  const [formFeaturesPh, setFormFeaturesPh] = useState(
    Array.isArray(editTarget?.features_ph) && editTarget.features_ph.length ? [...editTarget.features_ph] : [""]
  );

  // Highlights
  const [formHighlights, setFormHighlights] = useState(() => {
    if (Array.isArray(editTarget?.highlights) && editTarget.highlights.length) {
      return editTarget.highlights.map((h, i) => ({
        id: h.id || String(i + 1),
        type: h.type || "link",
        title: h.title || "",
        title_ar: h.title_ar || h.title || "",
        title_ph: h.title_ph || h.title || "",
        sub: h.sub || "",
        sub_ar: h.sub_ar || h.sub || "",
        sub_ph: h.sub_ph || h.sub || "",
      }));
    }
    return [DEFAULT_HIGHLIGHT];
  });

  const generateSlug = (text) =>
    (text || "").toString().toLowerCase().trim().replace(/\s+/g, "_").replace(/[^a-z0-9_-]/g, "");

  const handleNameChange = (val) => {
    setFormName(val);
    if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: null }));
    if (!editTarget && !formId) setFormId(generateSlug(val));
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

  const safeTrim = (val) => String(val || "").trim();

  const handleSubmit = async (e) => {
    e.preventDefault();

    const targetId = editTarget ? editTarget.id : safeTrim(formId).toLowerCase().replace(/\s+/g, "_");
    const errors = {};

    if (!targetId) errors.id = "Broker Unique ID is required.";
    if (!safeTrim(formCategory)) errors.category = "Category is required.";
    if (!safeTrim(formWebsiteUrl)) errors.website_url = "Website URL is required.";
    if (!safeTrim(formLogoUrl) && !formLogoFile) errors.logo = "Broker Logo image is required.";

    // Multilingual English
    if (!safeTrim(formName)) errors.name = "English Name is required.";
    else if (safeTrim(formName).length > 60) errors.name = "English Name must not exceed 60 characters.";

    if (!safeTrim(formSubtitle)) errors.subtitle = "English Subtitle is required.";
    else if (safeTrim(formSubtitle).length > 60) errors.subtitle = "English Subtitle must not exceed 60 characters.";

    if (!safeTrim(formDescription)) errors.description = "English Description is required.";
    else if (safeTrim(formDescription).length > 250) errors.description = "English Description must not exceed 250 characters (max 4 lines).";

    const validEnFeatures = formFeatures.map((f) => safeTrim(f)).filter(Boolean);
    if (validEnFeatures.length === 0 || !safeTrim(formFeatures[0])) {
      errors.features_en = "At least one feature bullet point is required in English.";
    } else if (formFeatures.some((f) => safeTrim(f).length > 70)) {
      errors.features_en = "Each feature bullet point must not exceed 70 characters.";
    }

    // Multilingual Arabic
    if (!safeTrim(formNameAr)) errors.name_ar = "Arabic Name is required.";
    else if (safeTrim(formNameAr).length > 60) errors.name_ar = "Arabic Name must not exceed 60 characters.";

    if (!safeTrim(formSubtitleAr)) errors.subtitle_ar = "Arabic Subtitle is required.";
    else if (safeTrim(formSubtitleAr).length > 60) errors.subtitle_ar = "Arabic Subtitle must not exceed 60 characters.";

    if (!safeTrim(formDescriptionAr)) errors.description_ar = "Arabic Description is required.";
    else if (safeTrim(formDescriptionAr).length > 250) errors.description_ar = "Arabic Description must not exceed 250 characters (max 4 lines).";

    const validArFeatures = formFeaturesAr.map((f) => safeTrim(f)).filter(Boolean);
    if (validArFeatures.length === 0 || !safeTrim(formFeaturesAr[0])) {
      errors.features_ar = "At least one feature bullet point is required in Arabic.";
    } else if (formFeaturesAr.some((f) => safeTrim(f).length > 70)) {
      errors.features_ar = "Each feature bullet point must not exceed 70 characters.";
    }

    // Multilingual Filipino
    if (!safeTrim(formNamePh)) errors.name_ph = "Filipino Name is required.";
    else if (safeTrim(formNamePh).length > 60) errors.name_ph = "Filipino Name must not exceed 60 characters.";

    if (!safeTrim(formSubtitlePh)) errors.subtitle_ph = "Filipino Subtitle is required.";
    else if (safeTrim(formSubtitlePh).length > 60) errors.subtitle_ph = "Filipino Subtitle must not exceed 60 characters.";

    if (!safeTrim(formDescriptionPh)) errors.description_ph = "Filipino Description is required.";
    else if (safeTrim(formDescriptionPh).length > 250) errors.description_ph = "Filipino Description must not exceed 250 characters (max 4 lines).";

    const validPhFeatures = formFeaturesPh.map((f) => safeTrim(f)).filter(Boolean);
    if (validPhFeatures.length === 0 || !safeTrim(formFeaturesPh[0])) {
      errors.features_ph = "At least one feature bullet point is required in Filipino.";
    } else if (formFeaturesPh.some((f) => safeTrim(f).length > 70)) {
      errors.features_ph = "Each feature bullet point must not exceed 70 characters.";
    }

    // Highlights list
    formHighlights.forEach((hl, idx) => {
      const titleEn = safeTrim(hl.title);
      const subEn = safeTrim(hl.sub);
      const titleAr = safeTrim(hl.title_ar) || titleEn;
      const subAr = safeTrim(hl.sub_ar) || subEn;
      const titlePh = safeTrim(hl.title_ph) || titleEn;
      const subPh = safeTrim(hl.sub_ph) || subEn;

      if (!titleEn) errors[`hl_${idx}_title`] = `Card #${idx + 1} English Title is required.`;
      else if (titleEn.length > 40) errors[`hl_${idx}_title`] = `Card #${idx + 1} English Title must not exceed 40 characters.`;

      if (!subEn) errors[`hl_${idx}_sub`] = `Card #${idx + 1} English Subtitle is required.`;
      else if (subEn.length > 60) errors[`hl_${idx}_sub`] = `Card #${idx + 1} English Subtitle must not exceed 60 characters.`;

      if (!titleAr) errors[`hl_${idx}_title_ar`] = `Card #${idx + 1} Arabic Title is required.`;
      if (!subAr) errors[`hl_${idx}_sub_ar`] = `Card #${idx + 1} Arabic Subtitle is required.`;
      if (!titlePh) errors[`hl_${idx}_title_ph`] = `Card #${idx + 1} Filipino Title is required.`;
      if (!subPh) errors[`hl_${idx}_sub_ph`] = `Card #${idx + 1} Filipino Subtitle is required.`;
    });

    const hasEnHlErr = formHighlights.some((_, i) => errors[`hl_${i}_title`] || errors[`hl_${i}_sub`]);
    const hasArHlErr = formHighlights.some((_, i) => errors[`hl_${i}_title_ar`] || errors[`hl_${i}_sub_ar`]);
    const hasPhHlErr = formHighlights.some((_, i) => errors[`hl_${i}_title_ph`] || errors[`hl_${i}_sub_ph`]);

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      if (errors.name || errors.subtitle || errors.description || errors.features_en || errors.id || errors.category || errors.website_url || errors.logo || hasEnHlErr) {
        setFormLangTab("en");
      } else if (errors.name_ar || errors.subtitle_ar || errors.description_ar || errors.features_ar || hasArHlErr) {
        setFormLangTab("ar");
      } else if (errors.name_ph || errors.subtitle_ph || errors.description_ph || errors.features_ph || hasPhHlErr) {
        setFormLangTab("ph");
      }
      return;
    }

    setFieldErrors({});

    const brokerData = {
      id: targetId,
      category: safeTrim(formCategory) || "Brokers",
      logo: safeTrim(formLogoUrl),
      website_url: safeTrim(formWebsiteUrl),
      is_active: Boolean(formIsActive),
      name: safeTrim(formName),
      name_ar: safeTrim(formNameAr),
      name_ph: safeTrim(formNamePh),
      subtitle: safeTrim(formSubtitle),
      subtitle_ar: safeTrim(formSubtitleAr),
      subtitle_ph: safeTrim(formSubtitlePh),
      description: safeTrim(formDescription),
      description_ar: safeTrim(formDescriptionAr),
      description_ph: safeTrim(formDescriptionPh),
      features: validEnFeatures,
      features_ar: validArFeatures,
      features_ph: validPhFeatures,
      highlights: formHighlights.map((h) => ({
        id: String(h.id || Date.now()),
        type: h.type || "link",
        title: safeTrim(h.title),
        title_ar: safeTrim(h.title_ar) || safeTrim(h.title),
        title_ph: safeTrim(h.title_ph) || safeTrim(h.title),
        sub: safeTrim(h.sub),
        sub_ar: safeTrim(h.sub_ar) || safeTrim(h.sub),
        sub_ph: safeTrim(h.sub_ph) || safeTrim(h.sub),
      })),
    };

    await onSubmit(brokerData, formLogoFile);
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3>{editTarget ? `Edit Broker: ${editTarget.name || editTarget.id}` : "Add New Broker"}</h3>
          <button type="button" className={styles.modalClose} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "contents" }}>
          <div className={styles.modalBody}>
            {/* 1. Basic Info */}
            <div className={styles.sectionHeader}>
              <Building2 size={15} /> 1. Basic Information
            </div>

            <div className={styles.formGrid}>
              {!editTarget && (
                <div className={styles.fieldGroup}>
                  <label>
                    Broker Unique ID (Slug) <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    className={`${styles.input} ${fieldErrors.id ? styles.hasError : ""}`}
                    placeholder="e.g. exness, deriv, octafx"
                    value={formId}
                    onChange={(e) => {
                      setFormId(e.target.value);
                      if (fieldErrors.id) setFieldErrors((prev) => ({ ...prev, id: null }));
                    }}
                    required
                  />
                  {fieldErrors.id && (
                    <span className={styles.fieldError}>
                      <AlertCircle size={12} /> {fieldErrors.id}
                    </span>
                  )}
                </div>
              )}

              <div className={styles.fieldGroup}>
                <label>
                  Category <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="text"
                  maxLength={40}
                  className={`${styles.input} ${fieldErrors.category ? styles.hasError : ""}`}
                  placeholder="e.g. Brokers, Prop Firms, Crypto"
                  value={formCategory}
                  onChange={(e) => {
                    setFormCategory(e.target.value);
                    if (fieldErrors.category) setFieldErrors((prev) => ({ ...prev, category: null }));
                  }}
                  required
                />
                {fieldErrors.category && (
                  <span className={styles.fieldError}>
                    <AlertCircle size={12} /> {fieldErrors.category}
                  </span>
                )}
              </div>

              <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                <label>
                  Website URL <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="url"
                  maxLength={200}
                  className={`${styles.input} ${fieldErrors.website_url ? styles.hasError : ""}`}
                  placeholder="https://example.com"
                  value={formWebsiteUrl}
                  onChange={(e) => {
                    setFormWebsiteUrl(e.target.value);
                    if (fieldErrors.website_url) setFieldErrors((prev) => ({ ...prev, website_url: null }));
                  }}
                  required
                />
                {fieldErrors.website_url && (
                  <span className={styles.fieldError}>
                    <AlertCircle size={12} /> {fieldErrors.website_url}
                  </span>
                )}
              </div>

              <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                <label>
                  Broker Logo Image <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <ImageUpload
                  value={formLogoUrl}
                  onChange={(url) => {
                    setFormLogoUrl(url);
                    if (fieldErrors.logo) setFieldErrors((prev) => ({ ...prev, logo: null }));
                  }}
                  onFileChange={(file) => {
                    setFormLogoFile(file);
                    if (fieldErrors.logo) setFieldErrors((prev) => ({ ...prev, logo: null }));
                  }}
                  placeholder="Upload Broker Logo"
                />
                {fieldErrors.logo && (
                  <span className={styles.fieldError}>
                    <AlertCircle size={12} /> {fieldErrors.logo}
                  </span>
                )}
              </div>

              <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                <label>Broker Status</label>
                <div className={styles.modalStatusToggle}>
                  <label className={styles.switchLabel} title={formIsActive ? "Active" : "Inactive"}>
                    <input
                      type="checkbox"
                      checked={formIsActive}
                      onChange={(e) => setFormIsActive(e.target.checked)}
                    />
                    <span className={styles.slider} />
                  </label>
                  <div className={styles.modalStatusInfo}>
                    <span className={formIsActive ? styles.statusTextActive : styles.statusTextInactive}>
                      {formIsActive ? "● Active (Visible on Web App)" : "○ Inactive (Hidden on Web App)"}
                    </span>
                    <small>
                      {formIsActive
                        ? "This broker will be listed and available to users on the client platform."
                        : "This broker is saved but hidden from users on the client platform."}
                    </small>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Multilingual Content */}
            <div className={styles.sectionHeader}>
              <Globe size={15} /> 2. Content & Languages (EN / AR / PH)
            </div>

            <LanguageTabNav activeTab={formLangTab} onChangeTab={setFormLangTab} />

            {/* English */}
            {formLangTab === "en" && (
              <>
                <div className={styles.fieldGroup}>
                  <label>
                    Name (English) <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    className={`${styles.input} ${fieldErrors.name ? styles.hasError : ""}`}
                    placeholder="e.g. Newera Broker (Max 60 chars)"
                    value={formName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    required
                  />
                  {fieldErrors.name && (
                    <span className={styles.fieldError}>
                      <AlertCircle size={12} /> {fieldErrors.name}
                    </span>
                  )}
                </div>

                <div className={styles.fieldGroup}>
                  <label>
                    Subtitle (English) <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    className={`${styles.input} ${fieldErrors.subtitle ? styles.hasError : ""}`}
                    placeholder="e.g. Liquidity Gateway (Max 60 chars)"
                    value={formSubtitle}
                    onChange={(e) => {
                      setFormSubtitle(e.target.value);
                      if (fieldErrors.subtitle) setFieldErrors((prev) => ({ ...prev, subtitle: null }));
                    }}
                    required
                  />
                  {fieldErrors.subtitle && (
                    <span className={styles.fieldError}>
                      <AlertCircle size={12} /> {fieldErrors.subtitle}
                    </span>
                  )}
                </div>

                <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <label style={{ margin: 0, color: "#0f172a" }}>
                      Description (English) <span className={styles.reqStar}>*</span>
                    </label>
                    <span style={{ fontSize: 11, color: "#64748b", fontWeight: 400 }}>
                      {(formDescription || "").length}/250 chars (Max 4 lines)
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    maxLength={250}
                    className={`${styles.textarea} ${fieldErrors.description ? styles.hasError : ""}`}
                    placeholder="Enter description about this broker..."
                    value={formDescription}
                    onChange={(e) => {
                      setFormDescription(e.target.value);
                      if (fieldErrors.description) setFieldErrors((prev) => ({ ...prev, description: null }));
                    }}
                    required
                  />
                  {fieldErrors.description && (
                    <span className={styles.fieldError}>
                      <AlertCircle size={12} /> {fieldErrors.description}
                    </span>
                  )}
                </div>

                <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                    <label style={{ margin: 0 }}>
                      Features (English) <span className={styles.reqStar}>*</span> <span style={{ fontSize: 11, color: "#64748b", fontWeight: 400 }}>(Max 70 chars per bullet)</span>
                    </label>
                    <button
                      type="button"
                      className={styles.btnSecondary}
                      style={{ height: 24, fontSize: 10, padding: "0 8px" }}
                      onClick={() => {
                        if (formFeatures.length >= 3) {
                          toast.error("Maximum 3 features allowed per language.");
                        } else {
                          setFormFeatures([...formFeatures, ""]);
                        }
                      }}
                    >
                      Add EN Feature
                    </button>
                  </div>
                  <div className={styles.dynamicList}>
                    {formFeatures.map((feat, idx) => (
                      <div key={idx} className={styles.dynamicRow}>
                        <input
                          type="text"
                          maxLength={70}
                          className={`${styles.input} ${fieldErrors.features_en ? styles.hasError : ""}`}
                          placeholder={`Feature ${idx + 1} (Max 70 chars)`}
                          value={feat}
                          onChange={(e) => {
                            const updated = [...formFeatures];
                            updated[idx] = e.target.value;
                            setFormFeatures(updated);
                            if (fieldErrors.features_en) setFieldErrors((prev) => ({ ...prev, features_en: null }));
                          }}
                          style={{ flex: 1 }}
                          required={idx === 0}
                        />
                        {formFeatures.length > 1 && (
                          <button
                            type="button"
                            className={`${styles.btnIcon} ${styles.danger}`}
                            onClick={() => setFormFeatures(formFeatures.filter((_, i) => i !== idx))}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  {fieldErrors.features_en && (
                    <span className={styles.fieldError}>
                      <AlertCircle size={12} /> {fieldErrors.features_en}
                    </span>
                  )}
                  {formFeatures.length >= 3 && (
                    <span style={{ fontSize: "11px", color: "#ef4444", fontWeight: 600, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                      <AlertCircle size={12} /> Maximum 3 features allowed per language.
                    </span>
                  )}
                </div>
              </>
            )}

            {/* Arabic */}
            {formLangTab === "ar" && (
              <>
                <div className={styles.fieldGroup}>
                  <label>
                    Name (Arabic - الاسم بالعربية) <span className={styles.reqStar}>*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    className={`${styles.input} ${styles.rtlInput} ${fieldErrors.name_ar ? styles.hasError : ""}`}
                    placeholder="مثال: وسيط نيو ايرا (الحد الأقصى 60 حرفاً)"
                    value={formNameAr}
                    onChange={(e) => {
                      setFormNameAr(e.target.value);
                      if (fieldErrors.name_ar) setFieldErrors((prev) => ({ ...prev, name_ar: null }));
                    }}
                    dir="rtl"
                    required
                  />
                  {fieldErrors.name_ar && (
                    <span className={styles.fieldError}>
                      <AlertCircle size={12} /> {fieldErrors.name_ar}
                    </span>
                  )}
                </div>

                <div className={styles.fieldGroup}>
                  <label>
                    Subtitle (Arabic - العنوان الفرعي) <span className={styles.reqStar}>*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    className={`${styles.input} ${styles.rtlInput} ${fieldErrors.subtitle_ar ? styles.hasError : ""}`}
                    placeholder="مثال: بوابة السيولة (الحد الأقصى 60 حرفاً)"
                    value={formSubtitleAr}
                    onChange={(e) => {
                      setFormSubtitleAr(e.target.value);
                      if (fieldErrors.subtitle_ar) setFieldErrors((prev) => ({ ...prev, subtitle_ar: null }));
                    }}
                    dir="rtl"
                    required
                  />
                  {fieldErrors.subtitle_ar && (
                    <span className={styles.fieldError}>
                      <AlertCircle size={12} /> {fieldErrors.subtitle_ar}
                    </span>
                  )}
                </div>

                <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <label style={{ margin: 0, color: "#0f172a" }}>
                      Description (Arabic - الوصف بالعربية) <span className={styles.reqStar}>*</span>
                    </label>
                    <span style={{ fontSize: 11, color: "#64748b", fontWeight: 400 }}>
                      {(formDescriptionAr || "").length}/250 chars (Max 4 lines)
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    maxLength={250}
                    className={`${styles.rtlTextarea} ${fieldErrors.description_ar ? styles.hasError : ""}`}
                    placeholder="أدخل الوصف باللغة العربية..."
                    value={formDescriptionAr}
                    onChange={(e) => {
                      setFormDescriptionAr(e.target.value);
                      if (fieldErrors.description_ar) setFieldErrors((prev) => ({ ...prev, description_ar: null }));
                    }}
                    dir="rtl"
                    required
                  />
                  {fieldErrors.description_ar && (
                    <span className={styles.fieldError}>
                      <AlertCircle size={12} /> {fieldErrors.description_ar}
                    </span>
                  )}
                </div>

                <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                    <label style={{ margin: 0 }}>
                      Features (Arabic) <span style={{ color: "#ef4444" }}>*</span> <span style={{ fontSize: 11, color: "#64748b", fontWeight: 400 }}>(Max 70 chars per bullet)</span>
                    </label>
                    <button
                      type="button"
                      className={styles.btnSecondary}
                      style={{ height: 24, fontSize: 10, padding: "0 8px" }}
                      onClick={() => {
                        if (formFeaturesAr.length >= 3) {
                          toast.error("Maximum 3 features allowed per language.");
                        } else {
                          setFormFeaturesAr([...formFeaturesAr, ""]);
                        }
                      }}
                    >
                      Add AR Feature
                    </button>
                  </div>
                  <div className={styles.dynamicList}>
                    {formFeaturesAr.map((feat, idx) => (
                      <div key={idx} className={styles.dynamicRow}>
                        <input
                          type="text"
                          maxLength={70}
                          className={`${styles.input} ${styles.rtlInput} ${fieldErrors.features_ar ? styles.hasError : ""}`}
                          placeholder={`ميزة ${idx + 1} (الحد الأقصى 70 حرفاً)`}
                          value={feat}
                          onChange={(e) => {
                            const updated = [...formFeaturesAr];
                            updated[idx] = e.target.value;
                            setFormFeaturesAr(updated);
                            if (fieldErrors.features_ar) setFieldErrors((prev) => ({ ...prev, features_ar: null }));
                          }}
                          style={{ flex: 1 }}
                          dir="rtl"
                          required={idx === 0}
                        />
                        {formFeaturesAr.length > 1 && (
                          <button
                            type="button"
                            className={`${styles.btnIcon} ${styles.danger}`}
                            onClick={() => setFormFeaturesAr(formFeaturesAr.filter((_, i) => i !== idx))}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  {fieldErrors.features_ar && (
                    <span className={styles.fieldError}>
                      <AlertCircle size={12} /> {fieldErrors.features_ar}
                    </span>
                  )}
                  {formFeaturesAr.length >= 3 && (
                    <span style={{ fontSize: "11px", color: "#ef4444", fontWeight: 600, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                      <AlertCircle size={12} /> Maximum 3 features allowed per language.
                    </span>
                  )}
                </div>
              </>
            )}

            {/* Filipino */}
            {formLangTab === "ph" && (
              <>
                <div className={styles.fieldGroup}>
                  <label>
                    Name (Filipino - Pangalan sa Filipino) <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    className={`${styles.input} ${fieldErrors.name_ph ? styles.hasError : ""}`}
                    placeholder="e.g. Newera Broker Filipino (Max 60 chars)"
                    value={formNamePh}
                    onChange={(e) => {
                      setFormNamePh(e.target.value);
                      if (fieldErrors.name_ph) setFieldErrors((prev) => ({ ...prev, name_ph: null }));
                    }}
                    required
                  />
                  {fieldErrors.name_ph && (
                    <span className={styles.fieldError}>
                      <AlertCircle size={12} /> {fieldErrors.name_ph}
                    </span>
                  )}
                </div>

                <div className={styles.fieldGroup}>
                  <label>
                    Subtitle (Filipino - Subtitle sa Filipino) <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    className={`${styles.input} ${fieldErrors.subtitle_ph ? styles.hasError : ""}`}
                    placeholder="e.g. Gateway ng Likidez (Max 60 chars)"
                    value={formSubtitlePh}
                    onChange={(e) => {
                      setFormSubtitlePh(e.target.value);
                      if (fieldErrors.subtitle_ph) setFieldErrors((prev) => ({ ...prev, subtitle_ph: null }));
                    }}
                    required
                  />
                  {fieldErrors.subtitle_ph && (
                    <span className={styles.fieldError}>
                      <AlertCircle size={12} /> {fieldErrors.subtitle_ph}
                    </span>
                  )}
                </div>

                <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                  <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>Description (Filipino - Paglalarawan sa Filipino) <span style={{ color: "#ef4444" }}>*</span></span>
                    <span style={{ fontSize: 11, color: "#64748b", fontWeight: 400 }}>
                      {(formDescriptionPh || "").length}/250 chars (Max 4 lines)
                    </span>
                  </label>
                  <textarea
                    rows={4}
                    maxLength={250}
                    className={`${styles.textarea} ${fieldErrors.description_ph ? styles.hasError : ""}`}
                    placeholder="Maglagay ng paglalarawan tungkol sa broker na ito..."
                    value={formDescriptionPh}
                    onChange={(e) => {
                      setFormDescriptionPh(e.target.value);
                      if (fieldErrors.description_ph) setFieldErrors((prev) => ({ ...prev, description_ph: null }));
                    }}
                    required
                  />
                  {fieldErrors.description_ph && (
                    <span className={styles.fieldError}>
                      <AlertCircle size={12} /> {fieldErrors.description_ph}
                    </span>
                  )}
                </div>

                <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                    <label style={{ margin: 0 }}>
                      Features (Filipino) <span style={{ color: "#ef4444" }}>*</span> <span style={{ fontSize: 11, color: "#64748b", fontWeight: 400 }}>(Max 70 chars per bullet)</span>
                    </label>
                    <button
                      type="button"
                      className={styles.btnSecondary}
                      style={{ height: 24, fontSize: 10, padding: "0 8px" }}
                      onClick={() => {
                        if (formFeaturesPh.length >= 3) {
                          toast.error("Maximum 3 features allowed per language.");
                        } else {
                          setFormFeaturesPh([...formFeaturesPh, ""]);
                        }
                      }}
                    >
                      Add PH Feature
                    </button>
                  </div>
                  <div className={styles.dynamicList}>
                    {formFeaturesPh.map((feat, idx) => (
                      <div key={idx} className={styles.dynamicRow}>
                        <input
                          type="text"
                          maxLength={70}
                          className={`${styles.input} ${fieldErrors.features_ph ? styles.hasError : ""}`}
                          placeholder={`Tampok ${idx + 1} (Max 70 chars)`}
                          value={feat}
                          onChange={(e) => {
                            const updated = [...formFeaturesPh];
                            updated[idx] = e.target.value;
                            setFormFeaturesPh(updated);
                            if (fieldErrors.features_ph) setFieldErrors((prev) => ({ ...prev, features_ph: null }));
                          }}
                          style={{ flex: 1 }}
                          required={idx === 0}
                        />
                        {formFeaturesPh.length > 1 && (
                          <button
                            type="button"
                            className={`${styles.btnIcon} ${styles.danger}`}
                            onClick={() => setFormFeaturesPh(formFeaturesPh.filter((_, i) => i !== idx))}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  {fieldErrors.features_ph && (
                    <span className={styles.fieldError}>
                      <AlertCircle size={12} /> {fieldErrors.features_ph}
                    </span>
                  )}
                  {formFeaturesPh.length >= 3 && (
                    <span style={{ fontSize: "11px", color: "#ef4444", fontWeight: 600, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                      <AlertCircle size={12} /> Maximum 3 features allowed per language.
                    </span>
                  )}
                </div>
              </>
            )}

            {/* 3. Highlights List */}
            <div className={styles.sectionHeader}>
              <LinkIcon size={15} /> 3. Highlight Cards List
            </div>

            <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <label style={{ margin: 0 }}>
                  Highlights List <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  style={{ height: 24, fontSize: 10, padding: "0 6px" }}
                  onClick={() =>
                    setFormHighlights([
                      ...formHighlights,
                      { id: String(Date.now()), type: "link", title: "", title_ar: "", title_ph: "", sub: "", sub_ar: "", sub_ph: "" },
                    ])
                  }
                >
                  + Add Highlight Card
                </button>
              </div>

              <div className={styles.dynamicList}>
                {formHighlights.map((hl, idx) => (
                  <div key={hl.id || idx} className={styles.highlightBox}>
                    <div className={styles.highlightHeader}>
                      <span>Card #{idx + 1}</span>
                      {formHighlights.length > 1 && (
                        <button
                          type="button"
                          className={`${styles.btnIcon} ${styles.danger}`}
                          onClick={() => setFormHighlights(formHighlights.filter((_, i) => i !== idx))}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>

                    <div className={styles.formGrid}>
                      <div className={styles.fieldGroup}>
                        <label>Icon Type</label>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          {renderHighlightIcon(hl.type)}
                          <select
                            className={styles.typeSelect}
                            value={hl.type || "link"}
                            onChange={(e) => {
                              const updated = [...formHighlights];
                              updated[idx] = { ...updated[idx], type: e.target.value };
                              setFormHighlights(updated);
                            }}
                            style={{ flex: 1 }}
                          >
                            <option value="link">Link Icon</option>
                            <option value="server">Server Icon</option>
                            <option value="shield">Shield Icon</option>
                          </select>
                        </div>
                      </div>

                      {(() => {
                        const hlCfg = {
                          en: { titleKey: "title", subKey: "sub", titleLabel: "Title (English)", subLabel: "Subtitle (English)", titlePh: "e.g. Best Arbitrage", subPh: "e.g. Ultra-low latency" },
                          ar: { titleKey: "title_ar", subKey: "sub_ar", titleLabel: "Title (Arabic - العنوان)", subLabel: "Subtitle (Arabic - العنوان الفرعي)", titlePh: "العنوان بالعربية", subPh: "العنوان الفرعي بالعربية", isRtl: true },
                          ph: { titleKey: "title_ph", subKey: "sub_ph", titleLabel: "Title (Filipino - Pamagat)", subLabel: "Subtitle (Filipino - Subtitle)", titlePh: "Pamagat sa Filipino", subPh: "Subtitle sa Filipino" },
                        }[formLangTab];

                        const titleErrKey = `hl_${idx}_${hlCfg.titleKey}`;
                        const subErrKey = `hl_${idx}_${hlCfg.subKey}`;

                        return (
                          <>
                            <div className={styles.fieldGroup}>
                              <label>
                                {hlCfg.titleLabel} <span style={{ color: "#ef4444" }}>*</span>
                              </label>
                              <input
                                type="text"
                                maxLength={40}
                                className={`${styles.input} ${hlCfg.isRtl ? styles.rtlInput : ""} ${fieldErrors[titleErrKey] ? styles.hasError : ""}`}
                                placeholder={`${hlCfg.titlePh} (Max 40 chars)`}
                                value={hl[hlCfg.titleKey] || ""}
                                onChange={(e) => {
                                  const updated = [...formHighlights];
                                  updated[idx] = { ...updated[idx], [hlCfg.titleKey]: e.target.value };
                                  setFormHighlights(updated);
                                  if (fieldErrors[titleErrKey]) setFieldErrors((prev) => ({ ...prev, [titleErrKey]: null }));
                                }}
                                dir={hlCfg.isRtl ? "rtl" : "ltr"}
                                required
                              />
                              {fieldErrors[titleErrKey] && (
                                <span className={styles.fieldError}>
                                  <AlertCircle size={12} /> {fieldErrors[titleErrKey]}
                                </span>
                              )}
                            </div>

                            <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                              <label>
                                {hlCfg.subLabel} <span style={{ color: "#ef4444" }}>*</span>
                              </label>
                              <input
                                type="text"
                                maxLength={60}
                                className={`${styles.input} ${hlCfg.isRtl ? styles.rtlInput : ""} ${fieldErrors[subErrKey] ? styles.hasError : ""}`}
                                placeholder={`${hlCfg.subPh} (Max 60 chars)`}
                                value={hl[hlCfg.subKey] || ""}
                                onChange={(e) => {
                                  const updated = [...formHighlights];
                                  updated[idx] = { ...updated[idx], [hlCfg.subKey]: e.target.value };
                                  setFormHighlights(updated);
                                  if (fieldErrors[subErrKey]) setFieldErrors((prev) => ({ ...prev, [subErrKey]: null }));
                                }}
                                dir={hlCfg.isRtl ? "rtl" : "ltr"}
                                required
                              />
                              {fieldErrors[subErrKey] && (
                                <span className={styles.fieldError}>
                                  <AlertCircle size={12} /> {fieldErrors[subErrKey]}
                                </span>
                              )}
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.modalFooter}>
            <button type="button" className={styles.btnSecondary} onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className={styles.btnPrimary} disabled={saving}>
              {saving ? <><Loader2 size={14} className={styles.spin} /> Saving...</> : editTarget ? "Update Broker" : "Create Broker"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
