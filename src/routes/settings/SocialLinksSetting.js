"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { toast } from "sonner";
import {
  Share2,
  ExternalLink,
  Plus,
  Save,
  Trash2,
  RefreshCw,
  X,
  AlertCircle,
  CheckCircle2,
  Globe,
  Loader2,
  Sparkles,
  Phone,
  Mail,
  Layers,
} from "lucide-react";
import styles from "./socialLinks.module.scss";
import {
  getAllSocialLinksAdmin,
  upsertSocialLink,
  toggleSocialLinkStatus,
  deleteSocialLink,
  DEFAULT_SOCIAL_PLATFORMS,
} from "@/api/socialLinks";
import DeleteModal from "@/components/deleteModal";
import {
  SocialPlatformIcon,
  getPlatformBadgeStyle,
} from "@/components/social-links/SocialPlatformIcon";

// Helper to validate URLs and contact values
function isValidContactOrUrl(string, platform = "") {
  if (!string || typeof string !== "string") return false;
  const trimmed = string.trim();
  if (!trimmed) return false;

  // Contact info may contain secondary helper text delimited by '|'
  const primary = trimmed.split("|")[0].trim();
  if (!primary) return false;

  const p = String(platform || "").toLowerCase().trim();

  if (p === "email" || p === "contact_email") {
    const cleanEmail = primary.replace(/^mailto:/i, "").trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);
  }

  if (p === "phone" || p === "contact_phone" || p === "tel" || p === "mobile") {
    const cleanPhone = primary.replace(/^tel:/i, "").trim();
    return /^[\d\s\+\-\(\)]{5,25}$/.test(cleanPhone);
  }

  if (p === "whatsapp" || p === "contact_whatsapp") {
    const cleanPhone = primary.replace(/^tel:/i, "").trim();
    if (/^[\d\s\+\-\(\)]{5,25}$/.test(cleanPhone)) return true;
    try {
      const url = new URL(primary);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }

  if (p === "address" || p === "contact_address" || p === "office_address" || p === "location") {
    return primary.length > 0;
  }

  try {
    const url = new URL(primary);
    return (
      url.protocol === "http:" ||
      url.protocol === "https:" ||
      url.protocol === "tg:" ||
      url.protocol === "mailto:" ||
      url.protocol === "tel:"
    );
  } catch {
    return false;
  }
}

// Helper to validate standard URLs (http, https, tg)
function isValidUrl(string) {
  if (!string || typeof string !== "string") return false;
  const primary = string.split("|")[0].trim();
  try {
    const url = new URL(primary);
    return url.protocol === "http:" || url.protocol === "https:" || url.protocol === "tg:";
  } catch {
    return false;
  }
}

// Helper to get clickable href for test button
function getTestHref(string, platform = "") {
  if (!string || typeof string !== "string") return null;
  const primary = string.split("|")[0].trim();
  if (!primary) return null;

  const p = String(platform || "").toLowerCase().trim();

  if (p === "email" || p === "contact_email") {
    const email = primary.replace(/^mailto:/i, "").trim();
    return email ? `mailto:${email}` : null;
  }

  if (p === "phone" || p === "contact_phone" || p === "tel" || p === "mobile") {
    const phone = primary.replace(/^tel:/i, "").replace(/\s+/g, "").trim();
    return phone ? `tel:${phone}` : null;
  }

  if (p === "whatsapp" || p === "contact_whatsapp") {
    if (primary.startsWith("http://") || primary.startsWith("https://")) {
      return primary;
    }
    const digits = primary.replace(/\D/g, "");
    return digits ? `https://wa.me/${digits}` : null;
  }

  if (p === "address" || p === "contact_address" || p === "office_address" || p === "location") {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(primary)}`;
  }

  try {
    const url = new URL(primary);
    if (url.protocol === "http:" || url.protocol === "https:" || url.protocol === "tg:") {
      return primary;
    }
    return null;
  } catch {
    return null;
  }
}

// Available platform presets
const PLATFORM_PRESETS = [
  { platform: "discord", label: "Discord", defaultUrl: "https://discord.gg/uPTwM59wY" },
  { platform: "youtube", label: "YouTube", defaultUrl: "https://www.youtube.com/@LunarWolf_Official" },
  { platform: "facebook", label: "Facebook", defaultUrl: "https://www.facebook.com/profile.php?id=61594721187286" },
  { platform: "instagram", label: "Instagram", defaultUrl: "https://www.instagram.com/lunarwolf_official/" },
  { platform: "telegram", label: "Telegram", defaultUrl: "https://t.me/lunarwolfofficial" },
  { platform: "x", label: "X / Twitter", defaultUrl: "https://x.com/LunarWolf_Official" },
  { platform: "whatsapp", label: "WhatsApp", defaultUrl: "+971 56 884 0900" },
  { platform: "email", label: "EMAIL", defaultUrl: "support@lunarwolf.ai | Average response time: < 15 mins" },
  { platform: "phone", label: "PHONE", defaultUrl: "+971 56 884 0900 | WhatsApp & Phone Support (24/7)" },
  { platform: "address", label: "OFFICE ADDRESS", defaultUrl: "Dubai, UAE | Global Financial Intelligence Centre" },
  { platform: "linkedin", label: "LinkedIn", defaultUrl: "https://linkedin.com/company/" },
  { platform: "tiktok", label: "TikTok", defaultUrl: "https://tiktok.com/@" },
  { platform: "github", label: "GitHub", defaultUrl: "https://github.com/" },
];

const CONTACT_PLATFORMS = new Set([
  "whatsapp",
  "contact_whatsapp",
  "email",
  "mail",
  "contact_email",
  "phone",
  "tel",
  "contact_phone",
  "mobile",
  "address",
  "location",
  "contact_address",
  "office_address",
]);

const isContactPlatform = (platform) =>
  CONTACT_PLATFORMS.has(String(platform || "").toLowerCase().trim());

export default function SocialLinksSetting() {
  const [links, setLinks] = useState([]);
  const [originalLinks, setOriginalLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingRowId, setSavingRowId] = useState(null);
  const [savingAll, setSavingAll] = useState(false);
  const [togglingPlatform, setTogglingPlatform] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [activeCategory, setActiveCategory] = useState("social"); // "social" | "contact" | "all"

  // Modal form state
  const [modalPlatform, setModalPlatform] = useState("discord");
  const [modalCustomSlug, setModalCustomSlug] = useState("");
  const [modalLabel, setModalLabel] = useState("");
  const [modalUrl, setModalUrl] = useState("");
  const [modalSortOrder, setModalSortOrder] = useState(1);
  const [modalIsActive, setModalIsActive] = useState(true);
  const [modalSaving, setModalSaving] = useState(false);

  // Load all links from Supabase
  const fetchLinks = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const { data, error } = await getAllSocialLinksAdmin();
      if (error) {
        throw error;
      }

      if (data && data.length > 0) {
        // Sort by sort_order ascending
        const sorted = [...data].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
        setLinks(sorted);
        setOriginalLinks(JSON.parse(JSON.stringify(sorted)));
      } else {
        // Table is empty, initialize with default platforms
        setLinks(DEFAULT_SOCIAL_PLATFORMS);
        setOriginalLinks(JSON.parse(JSON.stringify(DEFAULT_SOCIAL_PLATFORMS)));
      }
    } catch (err) {
      console.error("Failed to fetch social links:", err);
      toast.error(err.message || "Failed to load social links.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchLinks();
  }, [fetchLinks]);

  // Compute dirty/modified rows
  const dirtyRowKeys = useMemo(() => {
    const dirty = new Set();
    links.forEach((link) => {
      const orig = originalLinks.find((o) => o.platform === link.platform);
      if (!orig) {
        dirty.add(link.platform);
        return;
      }
      if (
        link.label !== orig.label ||
        link.url !== orig.url ||
        Number(link.sort_order) !== Number(orig.sort_order)
      ) {
        dirty.add(link.platform);
      }
    });
    return dirty;
  }, [links, originalLinks]);

  // Handle cell edit in row
  const handleFieldChange = (platform, field, value) => {
    setLinks((prev) =>
      prev.map((item) => {
        if (item.platform === platform) {
          return { ...item, [field]: value };
        }
        return item;
      })
    );
  };

  // Immediate toggle active status with optimistic UI update
  const handleToggleActive = async (link) => {
    if (!link || togglingPlatform === link.platform) return;

    const previousState = link.is_active;
    const nextState = !previousState;
    const platform = link.platform;

    // Optimistic UI update
    setLinks((prev) =>
      prev.map((item) => (item.platform === platform ? { ...item, is_active: nextState } : item))
    );
    setTogglingPlatform(platform);

    try {
      const { data, error } = await toggleSocialLinkStatus(platform, nextState);
      if (error) throw error;

      // Update original links snapshot
      setOriginalLinks((prev) =>
        prev.map((item) => (item.platform === platform ? { ...item, is_active: nextState } : item))
      );

      toast.success(
        `Platform "${link.label || platform}" ${nextState ? "activated" : "deactivated"}.`
      );
    } catch (err) {
      console.error("Toggle error:", err);
      // Rollback optimistic state
      setLinks((prev) =>
        prev.map((item) => (item.platform === platform ? { ...item, is_active: previousState } : item))
      );
      toast.error(`Failed to update link status: ${err.message || "Unknown error"}`);
    } finally {
      setTogglingPlatform(null);
    }
  };

  // Save single row
  const handleSaveRow = async (link) => {
    if (!link) return;

    // Validate URL or Contact Info
    if (link.url && !isValidContactOrUrl(link.url, link.platform)) {
      toast.error(`Please enter a valid value for ${link.label || link.platform}`);
      return;
    }

    setSavingRowId(link.platform);
    try {
      const payload = {
        platform: link.platform,
        label: link.label || link.platform,
        url: link.url || "",
        is_active: link.is_active ?? true,
        sort_order: parseInt(link.sort_order, 10) || 0,
      };

      const { data, error } = await upsertSocialLink(payload);
      if (error) throw error;

      // Sync original state
      setOriginalLinks((prev) => {
        const index = prev.findIndex((p) => p.platform === link.platform);
        if (index >= 0) {
          const updated = [...prev];
          updated[index] = { ...updated[index], ...payload };
          return updated;
        }
        return [...prev, { ...link, ...payload }];
      });

      toast.success(`Social link updated successfully`);
    } catch (err) {
      console.error("Save row error:", err);
      toast.error(`Failed to update link: ${err.message || "Unknown error"}`);
    } finally {
      setSavingRowId(null);
    }
  };

  // Save all changed rows
  const handleSaveAll = async () => {
    if (dirtyRowKeys.size === 0) return;

    setSavingAll(true);
    let successCount = 0;
    let errorCount = 0;

    for (const link of links) {
      if (dirtyRowKeys.has(link.platform)) {
        if (link.url && !isValidContactOrUrl(link.url, link.platform)) {
          toast.error(`Invalid value for ${link.label || link.platform}`);
          errorCount++;
          continue;
        }

        try {
          const payload = {
            platform: link.platform,
            label: link.label || link.platform,
            url: link.url || "",
            is_active: link.is_active ?? true,
            sort_order: parseInt(link.sort_order, 10) || 0,
          };
          const { error } = await upsertSocialLink(payload);
          if (error) throw error;
          successCount++;
        } catch (err) {
          console.error(`Error saving ${link.platform}:`, err);
          errorCount++;
        }
      }
    }

    setSavingAll(false);

    if (successCount > 0 && errorCount === 0) {
      setOriginalLinks(JSON.parse(JSON.stringify(links)));
      toast.success(`All ${successCount} changed social links saved successfully.`);
    } else if (successCount > 0 && errorCount > 0) {
      await fetchLinks();
      toast.warning(`Saved ${successCount} links, but ${errorCount} failed.`);
    } else if (errorCount > 0) {
      toast.error(`Failed to update links. Please check your network and values.`);
    }
  };

  // Handle Delete Platform
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      const { error } = await deleteSocialLink(deleteTarget.platform);
      if (error) throw error;

      setLinks((prev) => prev.filter((item) => item.platform !== deleteTarget.platform));
      setOriginalLinks((prev) => prev.filter((item) => item.platform !== deleteTarget.platform));
      toast.success(`Platform "${deleteTarget.label || deleteTarget.platform}" deleted successfully.`);
      setDeleteTarget(null);
    } catch (err) {
      console.error("Delete platform error:", err);
      toast.error(`Failed to delete platform: ${err.message || "Unknown error"}`);
    } finally {
      setDeleting(false);
    }
  };

  // Open Add Modal
  const handleOpenAddModal = () => {
    const existingPlatforms = new Set(links.map((l) => l.platform));

    // Prefer presets matching active tab category
    let candidatePresets = PLATFORM_PRESETS;
    if (activeCategory === "social") {
      candidatePresets = PLATFORM_PRESETS.filter((p) => !isContactPlatform(p.platform));
    } else if (activeCategory === "contact") {
      candidatePresets = PLATFORM_PRESETS.filter((p) => isContactPlatform(p.platform));
    }

    const availablePreset =
      candidatePresets.find((p) => !existingPlatforms.has(p.platform)) ||
      PLATFORM_PRESETS.find((p) => !existingPlatforms.has(p.platform));

    if (availablePreset) {
      setModalPlatform(availablePreset.platform);
      setModalLabel(availablePreset.label);
      setModalUrl(availablePreset.defaultUrl);
    } else {
      setModalPlatform("custom");
      setModalCustomSlug("");
      setModalLabel("");
      setModalUrl("");
    }
    setModalSortOrder((links.length || 0) + 1);
    setModalIsActive(true);
    setShowAddModal(true);
  };

  // Handle preset change inside modal
  const handlePresetSelect = (presetKey) => {
    setModalPlatform(presetKey);
    if (presetKey === "custom") {
      setModalLabel("");
      setModalUrl("");
    } else {
      const preset = PLATFORM_PRESETS.find((p) => p.platform === presetKey);
      if (preset) {
        setModalLabel(preset.label);
        setModalUrl(preset.defaultUrl);
      }
    }
  };

  // Save Add Modal
  const handleModalSubmit = async (e) => {
    e.preventDefault();

    const finalSlug = (modalPlatform === "custom" ? modalCustomSlug : modalPlatform)
      .toLowerCase()
      .trim();

    if (!finalSlug) {
      toast.error("Please provide a platform identifier.");
      return;
    }

    if (!modalLabel.trim()) {
      toast.error("Please enter a display label.");
      return;
    }

    if (!modalUrl.trim() || !isValidContactOrUrl(modalUrl, finalSlug)) {
      toast.error(
        finalSlug === "email"
          ? "Please enter a valid email address (e.g. support@lunarwolf.ai)."
          : finalSlug === "phone"
          ? "Please enter a valid phone number (e.g. +971 56 884 0900)."
          : finalSlug === "whatsapp" || finalSlug === "contact_whatsapp"
          ? "Please enter a valid WhatsApp number (e.g. +971 56 884 0900) or link (https://wa.me/...)."
          : finalSlug === "address"
          ? "Please enter an office address (e.g. Dubai, UAE)."
          : "Please enter a valid target URL (e.g. https://...)."
      );
      return;
    }

    setModalSaving(true);
    try {
      const payload = {
        platform: finalSlug,
        label: modalLabel.trim(),
        url: modalUrl.trim(),
        is_active: modalIsActive,
        sort_order: parseInt(modalSortOrder, 10) || 0,
      };

      const { data, error } = await upsertSocialLink(payload);
      if (error) throw error;

      toast.success(`Platform "${payload.label}" added successfully!`);
      setShowAddModal(false);
      await fetchLinks();
    } catch (err) {
      console.error("Add platform error:", err);
      toast.error(`Failed to add platform: ${err.message || "Unknown error"}`);
    } finally {
      setModalSaving(false);
    }
  };

  // Re-seed default platforms if empty
  const handleSeedDefaults = async () => {
    setLoading(true);
    try {
      for (const item of DEFAULT_SOCIAL_PLATFORMS) {
        await upsertSocialLink(item);
      }
      toast.success("Default platforms seeded successfully!");
      await fetchLinks();
    } catch (err) {
      console.error("Seed error:", err);
      toast.error(`Failed to seed defaults: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Filtered links and counts by active tab
  const filteredLinks = useMemo(() => {
    if (activeCategory === "social") {
      return links.filter((l) => !isContactPlatform(l.platform));
    }
    if (activeCategory === "contact") {
      return links.filter((l) => isContactPlatform(l.platform));
    }
    return links;
  }, [links, activeCategory]);

  const socialCount = useMemo(
    () => links.filter((l) => !isContactPlatform(l.platform)).length,
    [links]
  );
  const contactCount = useMemo(
    () => links.filter((l) => isContactPlatform(l.platform)).length,
    [links]
  );
  const totalCount = links.length;

  const activeSocialCount = useMemo(
    () => links.filter((l) => !isContactPlatform(l.platform) && l.is_active).length,
    [links]
  );
  const activeContactCount = useMemo(
    () => links.filter((l) => isContactPlatform(l.platform) && l.is_active).length,
    [links]
  );
  const totalActiveCount = useMemo(
    () => links.filter((l) => l.is_active).length,
    [links]
  );

  const currentActiveCount =
    activeCategory === "social"
      ? activeSocialCount
      : activeCategory === "contact"
      ? activeContactCount
      : totalActiveCount;

  const currentTotalCount =
    activeCategory === "social"
      ? socialCount
      : activeCategory === "contact"
      ? contactCount
      : totalCount;

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        {/* ── Section Header ── */}
        <div className={styles.header}>
          <div className={styles.headerInfo}>
            <div className={styles.titleWrap}>
              <div className={styles.iconBadge}>
                <Share2 size={20} />
              </div>
              <h3>Social Links & Contact Info</h3>
            </div>
            <p>
              Manage public community URLs, social channels, and contact information displayed across the platform.
            </p>
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.btnIcon}
              onClick={() => fetchLinks(true)}
              disabled={refreshing || loading}
              title="Refresh social links from Supabase"
            >
              <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            </button>

            {dirtyRowKeys.size > 0 && (
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={handleSaveAll}
                disabled={savingAll}
              >
                {savingAll ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                <span>Save All ({dirtyRowKeys.size})</span>
              </button>
            )}

            <button
              type="button"
              className={styles.btnPrimary}
              onClick={handleOpenAddModal}
            >
              <Plus size={16} />
              <span>
                {activeCategory === "contact"
                  ? "Add Contact Info"
                  : activeCategory === "social"
                  ? "Add Social Platform"
                  : "Add Platform / Contact"}
              </span>
            </button>
          </div>
        </div>

        {/* ── Category Sub-Tabs (2 Tabs: Social Media & Contact Info) ── */}
        <div
          className={styles.tabNav}
          role="tablist"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            background: "var(--bg-surface)",
            padding: "5px",
            borderRadius: "12px",
            border: "1px solid var(--border-light)",
            marginTop: "16px",
            marginBottom: "4px",
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === "social"}
            className={`${styles.tabBtn} ${activeCategory === "social" ? styles.tabActive : ""}`}
            onClick={() => setActiveCategory("social")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 16px",
              borderRadius: "9px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.2s ease",
              userSelect: "none",
              border: activeCategory === "social" ? "1px solid rgba(var(--primary-rgb), 0.4)" : "1px solid transparent",
              background: activeCategory === "social" ? "var(--bg-hover)" : "transparent",
              color: activeCategory === "social" ? "var(--primary-hover)" : "var(--text-muted)",
              boxShadow: activeCategory === "social" ? "0 2px 10px rgba(0, 0, 0, 0.5), 0 0 14px rgba(var(--primary-rgb), 0.12)" : "none",
            }}
          >
            <Share2 size={14} />
            <span>Social Media</span>
            <span
              className={styles.tabCount}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: "22px",
                height: "20px",
                padding: "0 7px",
                fontSize: "11px",
                fontWeight: 700,
                borderRadius: "999px",
                marginLeft: "2px",
                background: activeCategory === "social" ? "rgba(var(--primary-rgb), 0.18)" : "rgba(255, 255, 255, 0.08)",
                color: activeCategory === "social" ? "var(--primary-hover)" : "var(--text-muted)",
                border: activeCategory === "social" ? "1px solid rgba(var(--primary-rgb), 0.35)" : "1px solid rgba(255, 255, 255, 0.1)",
              }}
            >
              {socialCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === "contact"}
            className={`${styles.tabBtn} ${activeCategory === "contact" ? styles.tabActive : ""}`}
            onClick={() => setActiveCategory("contact")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 16px",
              borderRadius: "9px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.2s ease",
              userSelect: "none",
              border: activeCategory === "contact" ? "1px solid rgba(var(--primary-rgb), 0.4)" : "1px solid transparent",
              background: activeCategory === "contact" ? "var(--bg-hover)" : "transparent",
              color: activeCategory === "contact" ? "var(--primary-hover)" : "var(--text-muted)",
              boxShadow: activeCategory === "contact" ? "0 2px 10px rgba(0, 0, 0, 0.5), 0 0 14px rgba(var(--primary-rgb), 0.12)" : "none",
            }}
          >
            <Phone size={14} />
            <span>Contact Info</span>
            <span
              className={styles.tabCount}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: "22px",
                height: "20px",
                padding: "0 7px",
                fontSize: "11px",
                fontWeight: 700,
                borderRadius: "999px",
                marginLeft: "2px",
                background: activeCategory === "contact" ? "rgba(var(--primary-rgb), 0.18)" : "rgba(255, 255, 255, 0.08)",
                color: activeCategory === "contact" ? "var(--primary-hover)" : "var(--text-muted)",
                border: activeCategory === "contact" ? "1px solid rgba(var(--primary-rgb), 0.35)" : "1px solid rgba(255, 255, 255, 0.1)",
              }}
            >
              {contactCount}
            </span>
          </button>
        </div>

        {/* ── Stats Strip ── */}
        {!loading && (
          <div className={styles.statsStrip}>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>
                {activeCategory === "social"
                  ? "Configured Social Platforms"
                  : activeCategory === "contact"
                  ? "Configured Contact Channels"
                  : "Total Configured"}
              </span>
              <span className={styles.statValue}>{currentTotalCount}</span>
            </div>
            <div className={`${styles.statItem} ${styles.statHighlight}`}>
              <span className={styles.statLabel}>Active in Webapp</span>
              <span className={styles.statValue}>{currentActiveCount}</span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Hidden / Inactive</span>
              <span className={styles.statValue}>{currentTotalCount - currentActiveCount}</span>
            </div>
          </div>
        )}

        {/* ── Content Table ── */}
        {loading ? (
          <div className={styles.tableContainer}>
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "10px" }}>
              <div className={styles.skeletonRow} />
              <div className={styles.skeletonRow} />
              <div className={styles.skeletonRow} />
              <div className={styles.skeletonRow} />
            </div>
          </div>
        ) : filteredLinks.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>
              {activeCategory === "contact" ? <Phone size={24} /> : <Globe size={24} />}
            </div>
            <h4>
              {activeCategory === "social"
                ? "No Social Media Platforms Found"
                : activeCategory === "contact"
                ? "No Contact Information Found"
                : "No Platforms Found"}
            </h4>
            <p>
              {activeCategory === "social"
                ? "Add social channels like Discord, YouTube, or X to connect with your community."
                : activeCategory === "contact"
                ? "Add contact details like Email, Phone, or Office Address for your users."
                : "Get started by seeding the standard platforms or adding custom community links."}
            </p>
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={handleOpenAddModal}
              style={{ marginTop: "12px" }}
            >
              <Plus size={16} />
              <span>
                {activeCategory === "contact" ? "Add Contact Info" : "Add Social Platform"}
              </span>
            </button>
          </div>
        ) : (
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.colOrder}>Order</th>
                  <th className={styles.colPlatform}>Platform</th>
                  <th className={styles.colLabel}>Display Label</th>
                  <th className={styles.colUrl}>Target URL / Contact Value</th>
                  <th className={styles.colStatus}>Status</th>
                  <th className={styles.colActions}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLinks.map((link) => {
                  const isDirty = dirtyRowKeys.has(link.platform);
                  const isSavingThis = savingRowId === link.platform;
                  const isTogglingThis = togglingPlatform === link.platform;
                  const badgeStyle = getPlatformBadgeStyle(link.platform);
                  const urlValid = !link.url || isValidContactOrUrl(link.url, link.platform);

                  return (
                    <tr
                      key={link.platform}
                      className={`${!link.is_active ? styles.rowDisabled : ""} ${
                        isDirty ? styles.rowChanged : ""
                      }`}
                    >
                      {/* Sort Order */}
                      <td className={styles.colOrder}>
                        <input
                          type="number"
                          className={`${styles.cellInput} ${styles.orderInput}`}
                          value={link.sort_order ?? 0}
                          onChange={(e) =>
                            handleFieldChange(link.platform, "sort_order", e.target.value)
                          }
                          min={0}
                          max={999}
                          title="Order in footer display"
                        />
                      </td>

                      {/* Platform Identifier Badge */}
                      <td className={styles.colPlatform}>
                        <div
                          className={styles.platformBadge}
                          style={{
                            backgroundColor: badgeStyle.bg,
                            color: badgeStyle.color,
                            borderColor: badgeStyle.border,
                            boxShadow: `0 2px 10px ${badgeStyle.glow}`,
                          }}
                        >
                          <div className={styles.platformIconWrap}>
                            <SocialPlatformIcon platform={link.platform} size={15} />
                          </div>
                          <span>{link.platform}</span>
                        </div>
                      </td>

                      {/* Display Label */}
                      <td className={styles.colLabel}>
                        <input
                          type="text"
                          className={styles.cellInput}
                          value={link.label || ""}
                          placeholder="e.g. Discord"
                          onChange={(e) =>
                            handleFieldChange(link.platform, "label", e.target.value)
                          }
                        />
                      </td>

                      {/* Destination URL */}
                      <td className={styles.colUrl}>
                        <div className={styles.urlInputWrap}>
                          <input
                            type="text"
                            className={`${styles.cellInput} ${
                              !urlValid ? styles.inputInvalid : ""
                            }`}
                            value={link.url || ""}
                            placeholder={
                              link.platform === "email"
                                ? "support@lunarwolf.ai | Average response time: < 15 mins"
                                : link.platform === "phone"
                                ? "+971 56 884 0900 | WhatsApp & Phone Support (24/7)"
                                : link.platform === "whatsapp" || link.platform === "contact_whatsapp"
                                ? "+971 56 884 0900 or https://wa.me/971568840900"
                                : link.platform === "address"
                                ? "Dubai, UAE | Global Financial Intelligence Centre"
                                : "https://..."
                            }
                            onChange={(e) =>
                              handleFieldChange(link.platform, "url", e.target.value)
                            }
                          />
                          {!urlValid && (
                            <span className={styles.urlErrorHint}>
                              <AlertCircle size={12} />{" "}
                              {link.platform === "email"
                                ? "Invalid email format"
                                : link.platform === "phone"
                                ? "Invalid phone format"
                                : link.platform === "whatsapp" || link.platform === "contact_whatsapp"
                                ? "Invalid phone or WhatsApp link"
                                : link.platform === "address"
                                ? "Address cannot be empty"
                                : "Invalid URL format"}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Active Status Toggle */}
                      <td className={styles.colStatus}>
                        <div className={styles.statusWrapper}>
                          <label
                            className={styles.toggleSwitch}
                            title={link.is_active ? "Click to deactivate" : "Click to activate"}
                          >
                            <input
                              type="checkbox"
                              checked={!!link.is_active}
                              disabled={isTogglingThis}
                              onChange={() => handleToggleActive(link)}
                            />
                            <span className={styles.slider} />
                          </label>
                          <span
                            className={`${styles.statusText} ${
                              link.is_active ? styles.statusActive : styles.statusInactive
                            }`}
                          >
                            {link.is_active ? "Active" : "Disabled"}
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className={styles.colActions}>
                        <div className={styles.actionBtns}>
                          {/* Test Link Button */}
                          {(() => {
                            const testHref = getTestHref(link.url, link.platform);
                            const isExternalWeb =
                              testHref &&
                              !testHref.startsWith("mailto:") &&
                              !testHref.startsWith("tel:");
                            return (
                              <a
                                href={testHref || "#"}
                                target={isExternalWeb ? "_blank" : undefined}
                                rel={isExternalWeb ? "noopener noreferrer" : undefined}
                                className={styles.btnTestLink}
                                aria-disabled={!testHref}
                                title={
                                  testHref
                                    ? `Test destination: ${testHref}`
                                    : "Enter a valid URL or contact value to test"
                                }
                                onClick={(e) => {
                                  if (!testHref) e.preventDefault();
                                }}
                              >
                                <ExternalLink size={14} />
                              </a>
                            );
                          })()}

                          {/* Save Row Button */}
                          <button
                            type="button"
                            className={styles.btnSaveRow}
                            disabled={isSavingThis || !isDirty}
                            onClick={() => handleSaveRow(link)}
                            title={isDirty ? "Save changes for this platform" : "No changes to save"}
                          >
                            {isSavingThis ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <Save size={13} />
                            )}
                            <span>Save</span>
                          </button>

                          {/* Delete Platform Button */}
                          <button
                            type="button"
                            className={styles.btnDeleteRow}
                            title={`Delete ${link.label || link.platform}`}
                            onClick={() => setDeleteTarget(link)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── + Add Social Platform Modal ── */}
      {showAddModal && (
        <div className={styles.modalOverlay} onClick={() => setShowAddModal(false)}>
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <SocialPlatformIcon platform={modalPlatform} size={20} />
                <h3>Add Social Platform</h3>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setShowAddModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className={styles.form}>
              {/* Platform Preset Picker */}
              <div className={styles.formField}>
                <label>Platform Preset</label>
                <select
                  className={styles.cellInput}
                  value={modalPlatform}
                  onChange={(e) => handlePresetSelect(e.target.value)}
                >
                  <optgroup label="Social Media Platforms">
                    {PLATFORM_PRESETS.filter((p) => !isContactPlatform(p.platform)).map((p) => (
                      <option key={p.platform} value={p.platform}>
                        {p.label} ({p.platform})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Contact Channels">
                    {PLATFORM_PRESETS.filter((p) => isContactPlatform(p.platform)).map((p) => (
                      <option key={p.platform} value={p.platform}>
                        {p.label} ({p.platform})
                      </option>
                    ))}
                  </optgroup>
                  <option value="custom">Custom Platform...</option>
                </select>
              </div>

              {/* Custom slug if custom chosen */}
              {modalPlatform === "custom" && (
                <div className={styles.formField}>
                  <label>Platform Identifier (Slug)</label>
                  <input
                    type="text"
                    className={styles.cellInput}
                    placeholder="e.g. reddit, mastodon, medium"
                    value={modalCustomSlug}
                    onChange={(e) => setModalCustomSlug(e.target.value)}
                    required
                  />
                  <span className={styles.helper}>
                    Unique lowercase key used in system queries.
                  </span>
                </div>
              )}

              {/* Display Label */}
              <div className={styles.formField}>
                <label>Display Label</label>
                <input
                  type="text"
                  className={styles.cellInput}
                  placeholder="e.g. Discord, YouTube Community"
                  value={modalLabel}
                  onChange={(e) => setModalLabel(e.target.value)}
                  required
                />
              </div>

              {/* Target URL / Contact Value */}
              <div className={styles.formField}>
                <label>
                  {modalPlatform === "email"
                    ? "Email Address & Helper Text"
                    : modalPlatform === "phone"
                    ? "Phone Number & Helper Text"
                    : modalPlatform === "whatsapp" || modalPlatform === "contact_whatsapp"
                    ? "WhatsApp Number or Direct Link"
                    : modalPlatform === "address"
                    ? "Office Address & Helper Text"
                    : "Destination Target URL"}
                </label>
                <input
                  type="text"
                  className={styles.cellInput}
                  placeholder={
                    modalPlatform === "email"
                      ? "support@lunarwolf.ai | Average response time: < 15 mins"
                      : modalPlatform === "phone"
                      ? "+971 56 884 0900 | WhatsApp & Phone Support (24/7)"
                      : modalPlatform === "whatsapp" || modalPlatform === "contact_whatsapp"
                      ? "+971 56 884 0900 or https://wa.me/971568840900"
                      : modalPlatform === "address"
                      ? "Dubai, UAE | Global Financial Intelligence Centre"
                      : "https://..."
                  }
                  value={modalUrl}
                  onChange={(e) => setModalUrl(e.target.value)}
                  required
                />
                <span className={styles.helper}>
                  {modalPlatform === "whatsapp" || modalPlatform === "contact_whatsapp"
                    ? "Accepts phone number (+971 56 884 0900) or direct link (https://wa.me/971568840900)."
                    : modalPlatform === "email" || modalPlatform === "phone" || modalPlatform === "address"
                    ? "Format: <Value> | <Helper Text> (e.g. support@lunarwolf.ai | Average response time: < 15 mins)"
                    : "Full public URL including protocol (https://)."}
                </span>
              </div>

              {/* Sort Order & Active */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className={styles.formField}>
                  <label>Sort Order</label>
                  <input
                    type="number"
                    className={styles.cellInput}
                    value={modalSortOrder}
                    onChange={(e) => setModalSortOrder(e.target.value)}
                    min={0}
                    max={999}
                  />
                </div>

                <div className={styles.formField}>
                  <label>Initial Status</label>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", height: "38px" }}>
                    <label className={styles.toggleSwitch}>
                      <input
                        type="checkbox"
                        checked={modalIsActive}
                        onChange={(e) => setModalIsActive(e.target.checked)}
                      />
                      <span className={styles.slider} />
                    </label>
                    <span className={styles.helper}>
                      {modalIsActive ? "Visible" : "Hidden"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => setShowAddModal(false)}
                  disabled={modalSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles.btnPrimary}
                  disabled={modalSaving}
                >
                  {modalSaving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={16} />
                  )}
                  <span>Add Platform</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ── */}
      {deleteTarget && (
        <DeleteModal
          title="Delete Social Platform"
          description={`Are you sure you want to delete "${deleteTarget.label || deleteTarget.platform}"? This will permanently remove it from the footer and database.`}
          onClose={() => setDeleteTarget(null)}
          onDelete={handleConfirmDelete}
          isLoading={deleting}
        />
      )}
    </div>
  );
}
