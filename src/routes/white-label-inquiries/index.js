"use client";
import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { useSelector } from "react-redux";
import { useWhiteLabelInquiries } from "@/hooks/useWhiteLabelInquiries";
import DeleteModal from "@/components/deleteModal";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  Trash2,
  X,
  MessageSquare,
  Mail,
  Phone,
  Globe,
  User,
  Building2,
  ExternalLink,
  Download,
  RotateCcw,
  Sparkles,
  Inbox,
  TrendingUp,
  CheckCircle2,
  FileText,
  Save,
  MessageCircle,
  Clock,
  Layers,
  Check,
  ChevronDown,
  Copy,
  CheckCheck,
  Calendar,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { PageInput } from "@/components/pagePagination";
import styles from "./whiteLabelInquiries.module.scss";

const BUSINESS_TYPES = [
  "Forex Broker",
  "Prop Trading Firm",
  "Fintech Company",
  "Trading Platform",
  "Investment / Financial Technology Company",
  "Trading Community",
  "Other",
];

const ACTIVE_USERS_OPTIONS = [
  "Pre-launch",
  "Under 1,000",
  "1,000 – 10,000",
  "10,000 – 50,000",
  "50,000+",
  "Not applicable",
];

const STATUS_OPTIONS = [
  { value: "unread", label: "Unread", styleKey: "badgeUnread" },
  { value: "contacted", label: "Contacted", styleKey: "badgeContacted" },
  { value: "in_discussion", label: "In Discussion", styleKey: "badgeDiscussion" },
  { value: "closed", label: "Closed / Won", styleKey: "badgeClosed" },
  { value: "archived", label: "Archived", styleKey: "badgeArchived" },
];

export default function WhiteLabelInquiriesPage() {
  // Authentication & Permissions
  const authState = useSelector((state) => state.auth);
  const reduxPermissions = authState?.permissions;

  const permissions = useMemo(() => {
    if (reduxPermissions) return reduxPermissions;
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("permissions") || "[]");
    } catch {
      return [];
    }
  }, [reduxPermissions]);

  const userRole = (
    authState?.user?.roles?.name ||
    authState?.allRoles?.[authState?.user?.role_id] ||
    ""
  ).toLowerCase().trim();
  const hasNoRestrictions = userRole === "admin";

  const canView = true; // Allow access in admin panel
  const canManage = true;

  // Hook State
  const {
    inquiries,
    total,
    totalPages,
    loading,
    metricsLoading,
    updating,
    savingNotes,
    deleting,
    exporting,
    metrics,
    getInquiries,
    getMetrics,
    changeStatus,
    saveNotes,
    removeInquiry,
    exportToCSV,
  } = useWhiteLabelInquiries();

  // Filters & Pagination State
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [businessTypeFilter, setBusinessTypeFilter] = useState("");
  const [activeUsersFilter, setActiveUsersFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Modal State
  const [viewTarget, setViewTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [adminNotesDraft, setAdminNotesDraft] = useState("");
  const [copiedPhone, setCopiedPhone] = useState(false);

  // Sync draft notes when opening modal
  useEffect(() => {
    if (viewTarget) {
      setAdminNotesDraft(viewTarget.admin_notes || "");
    } else {
      setAdminNotesDraft("");
    }
  }, [viewTarget]);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Fetch data
  const fetchData = useCallback(() => {
    getInquiries({
      page,
      limit,
      search: debouncedSearch,
      status: statusFilter,
      businessType: businessTypeFilter,
      activeUsers: activeUsersFilter,
    });
    getMetrics();
  }, [
    page,
    limit,
    debouncedSearch,
    statusFilter,
    businessTypeFilter,
    activeUsersFilter,
    getInquiries,
    getMetrics,
  ]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle status quick change
  const handleStatusChange = async (id, newStatus) => {
    const updated = await changeStatus(id, newStatus);
    if (updated && viewTarget?.id === id) {
      setViewTarget((prev) => ({ ...prev, status: newStatus }));
    }
  };

  // Handle saving notes
  const handleSaveNotes = async () => {
    if (!viewTarget) return;
    const updated = await saveNotes(viewTarget.id, adminNotesDraft.trim());
    if (updated) {
      setViewTarget((prev) => ({ ...prev, admin_notes: adminNotesDraft.trim() }));
    }
  };

  // Copy phone helper
  const handleCopyPhone = (phoneStr) => {
    if (!phoneStr) return;
    navigator.clipboard.writeText(phoneStr);
    setCopiedPhone(true);
    toast.success("Phone number copied to clipboard!");
    setTimeout(() => setCopiedPhone(false), 2000);
  };

  // Handle Delete
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const success = await removeInquiry(deleteTarget.id);
    if (success) {
      setDeleteTarget(null);
      if (viewTarget?.id === deleteTarget.id) {
        setViewTarget(null);
      }
      const newPage = inquiries.length === 1 && page > 1 ? page - 1 : page;
      setPage(newPage);
      getInquiries({
        page: newPage,
        limit,
        search: debouncedSearch,
        status: statusFilter,
        businessType: businessTypeFilter,
        activeUsers: activeUsersFilter,
      });
    }
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSearchTerm("");
    setDebouncedSearch("");
    setStatusFilter("");
    setBusinessTypeFilter("");
    setActiveUsersFilter("");
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(searchTerm) ||
    Boolean(statusFilter) ||
    Boolean(businessTypeFilter) ||
    Boolean(activeUsersFilter);

  // Helper: Format WhatsApp link
  const getWhatsAppLink = (phoneStr) => {
    if (!phoneStr) return null;
    const cleanNumber = String(phoneStr).replace(/\D/g, "");
    if (!cleanNumber) return null;
    return `https://wa.me/${cleanNumber}`;
  };

  // Helper: Safe capabilities parser
  const parseCapabilities = (capabilitiesRaw) => {
    if (Array.isArray(capabilitiesRaw)) return capabilitiesRaw;
    if (typeof capabilitiesRaw === "string" && capabilitiesRaw.trim()) {
      try {
        const parsed = JSON.parse(capabilitiesRaw);
        if (Array.isArray(parsed)) return parsed;
      } catch (_) {}
      return capabilitiesRaw.split(",").map((s) => s.trim()).filter(Boolean);
    }
    return [];
  };

  // Helper: Relative time
  const formatRelativeTime = (dateStr) => {
    if (!dateStr) return "N/A";
    const date = new Date(dateStr);
    const now = new Date();
    const diffSec = Math.floor((now - date) / 1000);

    if (diffSec < 60) return "Just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Helper: Format full date
  const formatFullDate = (dateStr) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

// Custom Status Dropdown Menu for table rows (rendered in portal to prevent table overflow clipping)
function StatusDropdownMenu({ item, currentStatus, onStatusChange, disabled }) {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, openUp: false });
  const buttonRef = useRef(null);
  const popoverRef = useRef(null);

  const matched =
    STATUS_OPTIONS.find(
      (opt) => opt.value === (currentStatus || "unread").toLowerCase()
    ) || STATUS_OPTIONS[0];
  const badgeClass = styles[matched.styleKey] || styles.badgeUnread;

  const toggleDropdown = () => {
    if (disabled) return;
    if (!isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      const spaceBelow = windowHeight - rect.bottom;
      const openUp = spaceBelow < 220; // If less than 220px below, flip upwards

      setCoords({
        top: openUp ? rect.top - 6 : rect.bottom + 6,
        left: Math.max(10, Math.min(rect.left, window.innerWidth - 180)),
        openUp,
      });
    }
    setIsOpen((prev) => !prev);
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        buttonRef.current &&
        !buttonRef.current.contains(event.target) &&
        popoverRef.current &&
        !popoverRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }
    function handleCloseOnScroll() {
      if (isOpen) setIsOpen(false);
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      window.addEventListener("scroll", handleCloseOnScroll, true);
      window.addEventListener("resize", handleCloseOnScroll);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleCloseOnScroll, true);
      window.removeEventListener("resize", handleCloseOnScroll);
    };
  }, [isOpen]);

  const handleSelect = (statusVal) => {
    setIsOpen(false);
    if (statusVal !== currentStatus) {
      onStatusChange(item.id, statusVal);
    }
  };

  return (
    <div className={styles.customStatusDropdown} onClick={(e) => e.stopPropagation()}>
      <button
        ref={buttonRef}
        type="button"
        className={`${styles.statusTriggerBtn} ${badgeClass}`}
        onClick={toggleDropdown}
        disabled={disabled}
        title="Click to change inquiry status"
      >
        <span className={styles.badgeDot} />
        <span className={styles.statusLabelText}>{matched.label}</span>
        <ChevronDown
          size={12}
          className={`${styles.statusChevron} ${isOpen ? styles.statusChevronOpen : ""}`}
        />
      </button>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            className={`${styles.statusPopover} ${coords.openUp ? styles.statusPopoverUp : ""}`}
            style={{
              position: "fixed",
              top: coords.openUp ? undefined : `${coords.top}px`,
              bottom: coords.openUp ? `${window.innerHeight - coords.top}px` : undefined,
              left: `${coords.left}px`,
              zIndex: 999999,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.popoverHeader}>Change Status</div>
            {STATUS_OPTIONS.map((opt) => {
              const isSelected = (currentStatus || "unread") === opt.value;
              const dotColorClass = styles[`dot_${opt.value}`] || "";
              return (
                <button
                  key={opt.value}
                  type="button"
                  className={`${styles.statusOption} ${isSelected ? styles.statusOptionActive : ""}`}
                  onClick={() => handleSelect(opt.value)}
                >
                  <div className={styles.statusOptionLeft}>
                    <span className={`${styles.statusOptionDot} ${dotColorClass}`} />
                    <span>{opt.label}</span>
                  </div>
                  {isSelected && <Check size={13} className={styles.statusOptionCheck} />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}

function StatusBadge({ status }) {
  const s = (status || "unread").toLowerCase();
  const matched = STATUS_OPTIONS.find((opt) => opt.value === s) || STATUS_OPTIONS[0];
  const badgeClass = styles[matched.styleKey] || styles.badgeUnread;
  return (
    <span className={`${styles.badge} ${badgeClass}`}>
      <span className={styles.badgeDot} />
      {matched.label}
    </span>
  );
}

  // Helper: Active user scale badge
  const getActiveUsersBadge = (scale) => {
    if (!scale) return null;
    const str = String(scale).toLowerCase();
    const isTopTier = str.includes("50,000") || str.includes("50000");
    const isHighVal = str.includes("10,000") || str.includes("10000");

    let cls = styles.scaleBadge;
    if (isTopTier) cls = `${styles.scaleBadge} ${styles.scaleTopTier}`;
    else if (isHighVal) cls = `${styles.scaleBadge} ${styles.scaleHighValue}`;

    return (
      <span className={cls}>
        {isTopTier && <Sparkles size={11} />}
        {scale}
      </span>
    );
  };

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <span className={styles.headerIcon}>
              <Layers size={22} />
            </span>
            White Label Inquiries
          </h1>
          <p className={styles.pageSubtitle}>
            Review institutional white-label platform requests, user scale, AI feature selections, and manage partner leads.
          </p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={`${styles.btn} ${styles.outline}`}
            onClick={() =>
              exportToCSV({
                search: debouncedSearch,
                status: statusFilter,
                businessType: businessTypeFilter,
                activeUsers: activeUsersFilter,
              })
            }
            disabled={exporting || inquiries.length === 0}
          >
            <Download size={14} />
            {exporting ? "Exporting..." : "Export to CSV"}
          </button>
        </div>
      </div>

      <div className={styles.contentWrap}>
        {/* 1. Dashboard Metrics Overview */}
        <div className={styles.metricsGrid}>
          {/* Card 1: Total Inquiries */}
          <div className={`${styles.metricCard} ${styles.cardTotal}`}>
            <div className={styles.metricInfo}>
              <span className={styles.metricLabel}>Total Inquiries</span>
              <span className={styles.metricValue}>
                {metricsLoading ? "..." : metrics.total}
              </span>
              <span className={styles.metricSubtext}>All-time platform submissions</span>
            </div>
            <div className={`${styles.metricIconWrap} ${styles.iconTotal}`}>
              <Building2 size={22} />
            </div>
          </div>

          {/* Card 2: Unread / Pending */}
          <div className={`${styles.metricCard} ${styles.cardUnread}`}>
            <div className={styles.metricInfo}>
              <span className={styles.metricLabel}>Unread / Pending</span>
              <span className={styles.metricValue}>
                {metricsLoading ? "..." : metrics.unread}
              </span>
              <span className={styles.metricSubtext}>Awaiting initial outreach</span>
            </div>
            <div className={`${styles.metricIconWrap} ${styles.iconUnread}`}>
              <Inbox size={22} />
            </div>
          </div>

          {/* Card 3: In Discussion */}
          <div className={`${styles.metricCard} ${styles.cardDiscussion}`}>
            <div className={styles.metricInfo}>
              <span className={styles.metricLabel}>In Discussion</span>
              <span className={styles.metricValue}>
                {metricsLoading ? "..." : metrics.inDiscussion}
              </span>
              <span className={styles.metricSubtext}>Active partnership discussions</span>
            </div>
            <div className={`${styles.metricIconWrap} ${styles.iconDiscussion}`}>
              <TrendingUp size={22} />
            </div>
          </div>

          {/* Card 4: High-Value Prospects */}
          <div className={`${styles.metricCard} ${styles.cardHighValue}`}>
            <div className={styles.metricInfo}>
              <span className={styles.metricLabel}>High-Value Prospects</span>
              <span className={styles.metricValue}>
                {metricsLoading ? "..." : metrics.highValue}
              </span>
              <span className={styles.metricSubtext}>Brokers with 10k+ active users</span>
            </div>
            <div className={`${styles.metricIconWrap} ${styles.iconHighValue}`}>
              <Sparkles size={22} />
            </div>
          </div>
        </div>

        {/* 2. Filter & Search Toolbar */}
        <div className={styles.filterCard}>
          <div className={styles.filterRow}>
            {/* Search Input */}
            <div className={styles.filterGroup}>
              <label>Search</label>
              <div className={styles.searchWrapper}>
                <Search size={14} className={styles.searchIcon} />
                <input
                  type="text"
                  placeholder="Search company, name, phone, country..."
                  className={styles.input}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  maxLength={100}
                />
                {searchTerm && (
                  <button
                    type="button"
                    className={styles.clearSearchBtn}
                    onClick={() => setSearchTerm("")}
                    title="Clear search"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            {/* Business Type Filter */}
            <div className={styles.filterGroup}>
              <label>Business Type</label>
              <select
                className={styles.sel}
                value={businessTypeFilter}
                onChange={(e) => {
                  setBusinessTypeFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Business Types</option>
                {BUSINESS_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            {/* Active User Base Filter */}
            <div className={styles.filterGroup}>
              <label>Active Users</label>
              <select
                className={styles.sel}
                value={activeUsersFilter}
                onChange={(e) => {
                  setActiveUsersFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All User Scales</option>
                {ACTIVE_USERS_OPTIONS.map((scale) => (
                  <option key={scale} value={scale}>
                    {scale}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div className={styles.filterGroup}>
              <label>Status</label>
              <select
                className={styles.sel}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Statuses</option>
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Actions */}
            <div className={styles.filterActions}>
              {hasActiveFilters && (
                <button
                  type="button"
                  className={`${styles.btn} ${styles.ghost} ${styles.sm}`}
                  onClick={handleResetFilters}
                  title="Reset all filters"
                >
                  <RotateCcw size={12} /> Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 3. Inquiries Table */}
        <div className={styles.tableContainer}>
          {loading ? (
            <table>
              <thead>
                <tr>
                  <th style={{ width: "45px" }}>Sr.</th>
                  <th>Company & Contact</th>
                  <th>Contact Info</th>
                  <th>Business & Scale</th>
                  <th>Interested Capabilities</th>
                  <th>Status</th>
                  <th>Received Date</th>
                  {canManage && <th style={{ textAlign: "right" }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {[...Array(6)].map((_, i) => (
                  <tr key={i}>
                    <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "24px" }} /></td>
                    <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "160px" }} /></td>
                    <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "130px" }} /></td>
                    <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "120px" }} /></td>
                    <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "180px" }} /></td>
                    <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "90px" }} /></td>
                    <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "80px" }} /></td>
                    {canManage && (
                      <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "100px", marginLeft: "auto" }} /></td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : inquiries.length === 0 ? (
            <div className={styles.hint} style={{ textAlign: "center", padding: "50px 20px" }}>
              {hasActiveFilters
                ? "No inquiries match the selected filters."
                : "No white-label inquiries found yet."}
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th style={{ width: "45px" }}>Sr.</th>
                  <th>Company & Contact</th>
                  <th>Contact Info</th>
                  <th>Business & Scale</th>
                  <th>Interested Capabilities</th>
                  <th>Status</th>
                  <th>Received Date</th>
                  {canManage && <th style={{ textAlign: "right" }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {inquiries.map((item, index) => {
                  const waLink = getWhatsAppLink(item.phone);
                  const capabilitiesList = parseCapabilities(item.capabilities);

                  return (
                    <tr key={item.id}>
                      {/* Sr */}
                      <td style={{ color: "#71717A", fontWeight: 600 }}>
                        {(page - 1) * limit + index + 1}
                      </td>

                      {/* Company & Contact */}
                      <td>
                        <div className={styles.companyCol}>
                          <span className={styles.companyName}>
                            {item.company_name}
                          </span>
                          <span className={styles.contactPerson}>
                            <User size={12} /> {item.full_name}
                          </span>
                          {item.website && (
                            <a
                              href={
                                item.website.startsWith("http")
                                  ? item.website
                                  : `https://${item.website}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.websiteLink}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Globe size={11} />
                              {item.website.replace(/^https?:\/\//, "")}
                              <ExternalLink size={10} />
                            </a>
                          )}
                        </div>
                      </td>

                      {/* Contact Info (Phone, WhatsApp, Country) */}
                      <td>
                        <div className={styles.contactInfoCol}>
                          <div className={styles.phoneRow}>
                            <Phone size={12} className={styles.muted} />
                            <span>{item.phone}</span>
                            {waLink && (
                              <a
                                href={waLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.quickWaLink}
                                title="Open WhatsApp Chat"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MessageCircle size={13} />
                              </a>
                            )}
                          </div>
                          <div className={styles.countryRow}>
                            <Globe size={11} className={styles.muted} />
                            <span>{item.country}</span>
                          </div>
                        </div>
                      </td>

                      {/* Business & Scale */}
                      <td>
                        <div className={styles.scaleCol}>
                          {item.business_type && (
                            <span className={styles.businessBadge}>
                              <Building2 size={11} /> {item.business_type}
                            </span>
                          )}
                          {getActiveUsersBadge(item.active_users)}
                        </div>
                      </td>

                      {/* Interested Capabilities */}
                      <td>
                        <div className={styles.capabilityPillsWrap}>
                          {capabilitiesList.slice(0, 2).map((cap, i) => (
                            <span key={i} className={styles.capabilityPill}>
                              {cap}
                            </span>
                          ))}
                          {capabilitiesList.length > 2 && (
                            <span
                              className={`${styles.capabilityPill} ${styles.capabilityPillMore}`}
                              onClick={() => {
                                setViewTarget(item);
                                if (item.status === "unread") {
                                  handleStatusChange(item.id, "contacted");
                                }
                              }}
                              title={capabilitiesList.join(", ")}
                            >
                              +{capabilitiesList.length - 2} more
                            </span>
                          )}
                          {capabilitiesList.length === 0 && (
                            <span className={styles.muted} style={{ fontSize: "11px" }}>—</span>
                          )}
                        </div>
                      </td>

                      {/* Status Dropdown / Badge */}
                      <td>
                        <StatusDropdownMenu
                          item={item}
                          currentStatus={item.status}
                          onStatusChange={handleStatusChange}
                          disabled={updating}
                        />
                      </td>

                      {/* Received Date */}
                      <td>
                        <div className={styles.dateCol}>
                          <span className={styles.relativeTime}>
                            {formatRelativeTime(item.created_at)}
                          </span>
                          <span className={styles.exactDate}>
                            {formatFullDate(item.created_at)}
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      {canManage && (
                        <td>
                          <div className={styles.actionBtns} style={{ justifyContent: "flex-end" }}>
                            <button
                              type="button"
                              className={`${styles.btn} ${styles.ghost} ${styles.sm}`}
                              onClick={() => {
                                setViewTarget(item);
                                if (item.status === "unread") {
                                  handleStatusChange(item.id, "contacted");
                                }
                              }}
                              title="View full details & meeting logs"
                            >
                              <Eye size={13} /> View
                              {item.admin_notes && <span className={styles.hasNotesDot} />}
                            </button>
                            <button
                              type="button"
                              className={`${styles.btn} ${styles.danger} ${styles.sm} ${styles.iconOnly}`}
                              onClick={() => setDeleteTarget(item)}
                              title="Delete inquiry"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* 4. Pagination */}
        {!loading && total > 0 && (
          <div className={styles.pagination}>
            <div className={styles.pageInfo}>
              Showing <strong>{(page - 1) * limit + 1}</strong> to{" "}
              <strong>{Math.min(page * limit, total)}</strong> of{" "}
              <strong>{total}</strong> inquiries
            </div>
            <div className={styles.pageControls}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginRight: "8px" }}>
                <span className={styles.muted} style={{ fontSize: "12px" }}>Rows per page:</span>
                <select
                  className={styles.sel}
                  style={{ height: "32px", minWidth: "65px", padding: "2px 8px" }}
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
              <button
                className={`${styles.btn} ${styles.ghost} ${styles.sm}`}
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <span style={{ fontSize: "13px", margin: "0 6px", color: "#A1A1AA", display: "inline-flex", alignItems: "center" }}>
                Page <PageInput page={page} totalPages={totalPages} onPageChange={setPage} size="sm" disabled={loading} /> of{" "}
                <strong style={{ color: "#FFF", marginLeft: "4px" }}>{totalPages || 1}</strong>
              </span>
              <button
                className={`${styles.btn} ${styles.ghost} ${styles.sm}`}
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. Enhanced Inquiry Details View Modal */}
      {viewTarget && (
        <div className={styles.overlay} onClick={() => setViewTarget(null)}>
          <div
            className={styles.drawerModal}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={styles.modalHead}>
              <div className={styles.modalTitleArea}>
                <div className={styles.modalHeaderIcon}>
                  <Building2 size={22} />
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <h3 className={styles.modalTitle}>{viewTarget.company_name}</h3>
                    <StatusBadge status={viewTarget.status} />
                  </div>
                  <div className={styles.modalSubtitle}>
                    <Clock size={12} style={{ verticalAlign: "-1px", marginRight: 4 }} />
                    Received {formatFullDate(viewTarget.created_at)} ({formatRelativeTime(viewTarget.created_at)})
                  </div>
                </div>
              </div>
              <button
                className={styles.modalClose}
                onClick={() => setViewTarget(null)}
                title="Close Modal"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className={styles.modalBody}>
              {/* Quick Contact Action Ribbon */}
              <div className={styles.quickContactBar}>
                <div className={styles.quickContactInfo}>
                  <div className={styles.userAvatarBadge}>
                    <User size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 14, color: "#FFFFFF" }}>
                      {viewTarget.full_name}
                    </div>
                    <div style={{ fontSize: 12, color: "#94A3B8", display: "flex", alignItems: "center", gap: 6 }}>
                      <span>{viewTarget.phone}</span>
                      <button
                        type="button"
                        className={styles.inlineCopyBtn}
                        onClick={() => handleCopyPhone(viewTarget.phone)}
                        title="Copy phone number"
                      >
                        {copiedPhone ? <CheckCheck size={12} color="#34D399" /> : <Copy size={12} />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className={styles.quickContactActions}>
                  {getWhatsAppLink(viewTarget.phone) && (
                    <a
                      href={getWhatsAppLink(viewTarget.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${styles.btn} ${styles.whatsappBtn} ${styles.sm}`}
                    >
                      <MessageCircle size={14} /> Open WhatsApp
                    </a>
                  )}

                  {viewTarget.website && (
                    <a
                      href={
                        viewTarget.website.startsWith("http")
                          ? viewTarget.website
                          : `https://${viewTarget.website}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${styles.btn} ${styles.ghost} ${styles.sm}`}
                    >
                      <Globe size={13} /> Open Website <ExternalLink size={11} />
                    </a>
                  )}
                </div>
              </div>

              {/* Company & Profile Info Grid */}
              <div className={styles.infoGrid}>
                <div className={styles.infoItem}>
                  <div className={styles.infoIcon}>
                    <Building2 size={16} />
                  </div>
                  <div className={styles.infoContent}>
                    <span className={styles.infoLabel}>Company / Institution</span>
                    <span className={styles.infoValue}>{viewTarget.company_name}</span>
                  </div>
                </div>

                <div className={styles.infoItem}>
                  <div className={styles.infoIcon}>
                    <Layers size={16} />
                  </div>
                  <div className={styles.infoContent}>
                    <span className={styles.infoLabel}>Type of Business</span>
                    <span className={styles.infoValue}>
                      {viewTarget.business_type || "N/A"}
                    </span>
                  </div>
                </div>

                <div className={styles.infoItem}>
                  <div className={styles.infoIcon}>
                    <Sparkles size={16} />
                  </div>
                  <div className={styles.infoContent}>
                    <span className={styles.infoLabel}>Active User Base</span>
                    <div style={{ marginTop: 2 }}>
                      {getActiveUsersBadge(viewTarget.active_users) || (
                        <span className={styles.infoValue}>{viewTarget.active_users || "N/A"}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className={styles.infoItem}>
                  <div className={styles.infoIcon}>
                    <Globe size={16} />
                  </div>
                  <div className={styles.infoContent}>
                    <span className={styles.infoLabel}>Country / Headquarters</span>
                    <span className={styles.infoValue}>{viewTarget.country || "N/A"}</span>
                  </div>
                </div>
              </div>

              {/* Selected Platform Capabilities */}
              <div className={styles.capabilitiesSection}>
                <div className={styles.sectionHeader}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Sparkles size={14} style={{ color: "#34D399" }} />
                    <span>Interested Capabilities & Modules</span>
                  </div>
                  <span className={styles.capCountBadge}>
                    {parseCapabilities(viewTarget.capabilities).length} Selected
                  </span>
                </div>
                <div className={styles.modalCapabilitiesGrid}>
                  {parseCapabilities(viewTarget.capabilities).length > 0 ? (
                    parseCapabilities(viewTarget.capabilities).map((cap, idx) => (
                      <span key={idx} className={styles.modalCapPill}>
                        <Check size={12} strokeWidth={3} />
                        {cap}
                      </span>
                    ))
                  ) : (
                    <span className={styles.hint}>No specific AI capabilities selected during submission.</span>
                  )}
                </div>
              </div>

              {/* Client Message / Requirements */}
              <div className={styles.messageBox}>
                <div className={styles.messageHead}>
                  <MessageSquare size={13} />
                  <span>Original Proposal / Client Message</span>
                </div>
                <div className={styles.messageContent}>
                  {viewTarget.message ? (
                    viewTarget.message
                  ) : (
                    <span className={styles.hint}>No additional message was provided with this inquiry.</span>
                  )}
                </div>
              </div>

              {/* Internal Meeting Logs & Admin Notes */}
              <div className={styles.notesSection}>
                <div className={styles.notesHeader}>
                  <div className={styles.notesTitle}>
                    <FileText size={14} style={{ color: "#38BDF8" }} />
                    <span>Internal Meeting Logs & Administrator Notes</span>
                  </div>
                  <span className={styles.notesHint}>
                    Visible only to Lunar Wolf Admin team
                  </span>
                </div>
                <textarea
                  className={styles.notesTextarea}
                  placeholder="Record meeting outcomes, call summary, negotiated platform fee, custom features requested, next follow-up date..."
                  value={adminNotesDraft}
                  onChange={(e) => setAdminNotesDraft(e.target.value)}
                />
                <div className={styles.notesFooter}>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.primary} ${styles.sm}`}
                    disabled={
                      savingNotes ||
                      adminNotesDraft === (viewTarget.admin_notes || "")
                    }
                    onClick={handleSaveNotes}
                  >
                    <Save size={13} />
                    {savingNotes ? "Saving Notes..." : "Save Meeting Notes"}
                  </button>
                </div>
              </div>
            </div>

            {/* Workflow Status Footer */}
            {canManage && (
              <div className={styles.workflowFooter}>
                <div className={styles.workflowLeft}>
                  <span className={styles.infoLabel}>Update Inquiry Status:</span>
                </div>
                <div className={styles.workflowButtons}>
                  {STATUS_OPTIONS.map((opt) => {
                    const isCurrent = (viewTarget.status || "unread") === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        className={`${styles.btn} ${
                          isCurrent ? styles.primary : styles.ghost
                        } ${styles.sm}`}
                        disabled={updating || isCurrent}
                        onClick={() => handleStatusChange(viewTarget.id, opt.value)}
                      >
                        {isCurrent && <Check size={12} strokeWidth={3} />}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 6. Delete Confirmation Modal */}
      {deleteTarget && (
        <DeleteModal
          title="Delete White Label Inquiry"
          description={
            <p>
              Are you sure you want to delete the white-label inquiry from{" "}
              <strong>{deleteTarget.company_name}</strong> ({deleteTarget.full_name})? This action cannot be undone.
            </p>
          }
          onClose={() => setDeleteTarget(null)}
          onDelete={handleDeleteConfirm}
          isLoading={deleting}
        />
      )}
    </div>
  );
}
