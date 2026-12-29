"use client";
import React, { useState, useEffect } from "react";
import {
  X,
  User,
  Layers,
  Receipt,
  MessageSquare,
  Loader2,
  AlertCircle,
  ShieldCheck,
  Copy,
  Check,
  Clock,
  Image as ImageIcon,
} from "lucide-react";
import { toast } from "sonner";
import { getAdminRequestById, updateAdminRequestStatus } from "@/api/marketplace";
import {
  REQUEST_STATUS_OPTIONS,
  getRequestStatusLabel,
  formatPrice,
  formatMarketplaceDate,
} from "@/utils/marketplaceHelpers";
import styles from "../marketplace.module.scss";

function getStatusBadgeClass(status) {
  switch (String(status || "").toLowerCase()) {
    case "in_review":
      return styles.reqStatusInReview;
    case "approved":
      return styles.reqStatusApproved;
    case "rejected":
      return styles.reqStatusRejected;
    default:
      return styles.reqStatusPending;
  }
}

function getStatusOptionActiveClass(status) {
  switch (String(status || "").toLowerCase()) {
    case "in_review":
      return styles.drawerStatusOptionInReview;
    case "approved":
      return styles.drawerStatusOptionApproved;
    case "rejected":
      return styles.drawerStatusOptionRejected;
    default:
      return styles.drawerStatusOptionPending;
  }
}

function getInitials(firstName, lastName, email) {
  const f = String(firstName || "").trim();
  const l = String(lastName || "").trim();
  if (f || l) return `${f[0] || ""}${l[0] || ""}`.toUpperCase();
  if (email) return String(email).trim().slice(0, 2).toUpperCase();
  return "LW";
}

function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false);

  if (!value) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      toast.success(`${label} copied`);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Failed to copy");
    }
  };

  return (
    <button
      type="button"
      className={styles.drawerCopyBtn}
      title={`Copy ${label}`}
      aria-label={`Copy ${label}`}
      onClick={handleCopy}
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
    </button>
  );
}

export default function RequestDetailDrawer({
  requestId,
  initialData = null,
  onClose,
  onStatusUpdated,
}) {
  const [detail, setDetail] = useState(initialData);
  const [loading, setLoading] = useState(Boolean(requestId));
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState("");
  const [thumbBroken, setThumbBroken] = useState(false);

  useEffect(() => {
    setThumbBroken(false);
  }, [requestId]);

  useEffect(() => {
    if (!requestId) return;
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setError("");
        const res = await getAdminRequestById(requestId);
        const data = res?.data ?? null;
        if (!cancelled) {
          if (data) {
            setDetail(data);
          } else if (!initialData) {
            setError("Request not found.");
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load request details.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [requestId, initialData]);

  const handleStatusChange = async (nextStatus) => {
    if (!detail?.id || updatingStatus || nextStatus === (detail.status || "pending")) return;
    setUpdatingStatus(true);
    try {
      const res = await updateAdminRequestStatus(detail.id, nextStatus);
      const updatedRow = res?.data;
      const merged = {
        ...detail,
        ...(updatedRow || {}),
        status: updatedRow?.status || nextStatus,
        updated_at: updatedRow?.updated_at || new Date().toISOString(),
      };
      setDetail(merged);
      onStatusUpdated?.(merged);
      toast.success(`Request status updated to ${getRequestStatusLabel(merged.status)}.`);
    } catch (err) {
      toast.error(err?.message || "Failed to update request status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const user = detail?.user;
  const buyerName = user
    ? `${user.first_name || ""} ${user.last_name || ""}`.trim() || "—"
    : "—";
  const savedEmail = detail?.user_email || null;
  const accountEmail = user?.email || null;
  const primaryEmail = savedEmail || accountEmail || "—";
  const hasDistinctAccountEmail =
    Boolean(accountEmail) &&
    Boolean(savedEmail) &&
    accountEmail.toLowerCase() !== savedEmail.toLowerCase();

  // Legacy plan-based fields (present only on older rows)
  const hasLegacyPlan = Boolean(
    detail?.plan_id ||
      detail?.plan_name_snapshot ||
      detail?.plan?.plan_name ||
      detail?.meta_account_no
  );
  const hasLegacyPricing =
    (detail?.quoted_price !== undefined && detail?.quoted_price !== null) ||
    (detail?.quoted_final_price !== undefined && detail?.quoted_final_price !== null);
  const hasLegacyNote = Boolean(detail?.user_note && String(detail.user_note).trim());

  const currentStatus = detail?.status || "pending";
  const strategyName =
    detail?.strategy_name_snapshot || detail?.strategy?.strategy_name || "—";
  const strategyImage = !thumbBroken ? detail?.strategy?.image_url : null;

  return (
    <div className={styles.drawerOverlay} onClick={onClose}>
      <div className={styles.drawerContainer} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.drawerHeader}>
          <div>
            <div className={styles.drawerHeaderTop}>
              <h3>
                {detail?.request_number ? `Request ${detail.request_number}` : "Request Details"}
              </h3>
              {detail?.request_number && (
                <CopyButton value={detail.request_number} label="Request #" />
              )}
              {detail && (
                <span className={`${styles.reqStatusBadge} ${getStatusBadgeClass(currentStatus)}`}>
                  {getRequestStatusLabel(currentStatus)}
                </span>
              )}
            </div>
            <p>Submitted {formatMarketplaceDate(detail?.created_at)}</p>
          </div>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onClose}
            aria-label="Close drawer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className={styles.drawerBody}>
          {loading && !detail ? (
            <div className={styles.loadingState}>
              <Loader2 size={22} className={styles.spin} />
              <div style={{ marginTop: 8 }}>Loading request details...</div>
            </div>
          ) : error && !detail ? (
            <div className={styles.inlineBannerError}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          ) : detail ? (
            <>
              {error && (
                <div className={styles.inlineBannerError}>
                  <AlertCircle size={15} />
                  <span>{error}</span>
                </div>
              )}

              {/* Workflow Status — Clean Segmented Buttons */}
              <div className={styles.drawerSection}>
                <h4>
                  <ShieldCheck size={14} /> Workflow Status
                  {updatingStatus && (
                    <Loader2 size={12} className={styles.spin} style={{ marginLeft: "auto" }} />
                  )}
                </h4>

                <div className={styles.drawerStatusGrid} role="group" aria-label="Update status">
                  {REQUEST_STATUS_OPTIONS.map((opt) => {
                    const isSelected = currentStatus === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={updatingStatus}
                        aria-pressed={isSelected}
                        className={`${styles.drawerStatusOptionBtn} ${
                          isSelected ? getStatusOptionActiveClass(opt.value) : ""
                        }`}
                        onClick={() => handleStatusChange(opt.value)}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className={styles.drawerDetailDivider} />

                <div className={styles.detailRow}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Clock size={12} /> Submitted At
                  </span>
                  <strong>{formatMarketplaceDate(detail.created_at)}</strong>
                </div>
                {detail.updated_at && (
                  <div className={styles.detailRow}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <Clock size={12} /> Last Updated
                    </span>
                    <strong>{formatMarketplaceDate(detail.updated_at)}</strong>
                  </div>
                )}
              </div>

              {/* Buyer Contact Details */}
              <div className={styles.drawerSection}>
                <h4>
                  <User size={14} /> Buyer Contact Details
                </h4>

                <div className={styles.drawerBuyerCard}>
                  <div className={styles.drawerAvatar}>
                    {getInitials(user?.first_name, user?.last_name, primaryEmail)}
                  </div>
                  <div className={styles.drawerBuyerMeta}>
                    <strong>{buyerName}</strong>
                    <span>{primaryEmail}</span>
                  </div>
                </div>

                <div className={styles.detailRow}>
                  <span>Request Email</span>
                  <div className={styles.drawerValueWithAction}>
                    <strong>{primaryEmail}</strong>
                    {primaryEmail !== "—" && (
                      <CopyButton value={primaryEmail} label="Email" />
                    )}
                  </div>
                </div>

                {hasDistinctAccountEmail && (
                  <div className={styles.detailRow}>
                    <span>Account Email</span>
                    <div className={styles.drawerValueWithAction}>
                      <strong>{accountEmail}</strong>
                      <CopyButton value={accountEmail} label="Account Email" />
                    </div>
                  </div>
                )}

                {user?.phone_number && (
                  <div className={styles.detailRow}>
                    <span>Phone Number</span>
                    <div className={styles.drawerValueWithAction}>
                      <strong>{user.phone_number}</strong>
                      <CopyButton value={user.phone_number} label="Phone Number" />
                    </div>
                  </div>
                )}
              </div>

              {/* Strategy Details */}
              <div className={styles.drawerSection}>
                <h4>
                  <Layers size={14} /> {hasLegacyPlan ? "Strategy & Plan" : "Strategy"}
                </h4>

                <div className={styles.drawerStrategyHero}>
                  {strategyImage ? (
                    <img
                      src={strategyImage}
                      alt={strategyName}
                      className={styles.drawerStrategyThumb}
                      onError={() => setThumbBroken(true)}
                    />
                  ) : (
                    <div className={styles.drawerStrategyThumbFallback}>
                      <ImageIcon size={18} />
                    </div>
                  )}
                  <div className={styles.drawerStrategyInfo}>
                    <strong>{strategyName}</strong>
                    <div className={styles.drawerStrategyBadges}>
                      {detail.strategy?.execution_type && (
                        <span className={styles.metaTag}>{detail.strategy.execution_type}</span>
                      )}
                      {detail.strategy?.meta_no_required && (
                        <span className={styles.metaTag}>Meta # Required</span>
                      )}
                    </div>
                  </div>
                </div>

                {(detail.plan_name_snapshot || detail.plan?.plan_name) && (
                  <div className={styles.detailRow}>
                    <span>Plan</span>
                    <strong>
                      {detail.plan_name_snapshot || detail.plan?.plan_name}
                    </strong>
                  </div>
                )}
                {detail.plan?.bot_provider_company && (
                  <div className={styles.detailRow}>
                    <span>Bot Provider</span>
                    <strong>{detail.plan.bot_provider_company}</strong>
                  </div>
                )}
                {detail.plan?.bot_name && (
                  <div className={styles.detailRow}>
                    <span>Bot Name</span>
                    <strong>{detail.plan.bot_name}</strong>
                  </div>
                )}
                {detail.meta_account_no && (
                  <div className={styles.detailRow}>
                    <span>Meta Account No</span>
                    <div className={styles.drawerValueWithAction}>
                      <span className={styles.monoBadge}>{detail.meta_account_no}</span>
                      <CopyButton value={detail.meta_account_no} label="Meta Account No" />
                    </div>
                  </div>
                )}
              </div>

              {/* Legacy Pricing Snapshot (older plan-based rows only) */}
              {hasLegacyPricing && (
                <div className={styles.drawerSection}>
                  <h4>
                    <Receipt size={14} /> Quoted Pricing Snapshot
                  </h4>
                  {detail.quoted_price !== undefined && detail.quoted_price !== null && (
                    <div className={styles.detailRow}>
                      <span>M.R.P.</span>
                      <strong>{formatPrice(detail.quoted_price)}</strong>
                    </div>
                  )}
                  {detail.quoted_discount_pct !== undefined &&
                    detail.quoted_discount_pct !== null && (
                      <div className={styles.detailRow}>
                        <span>Discount</span>
                        <strong
                          className={
                            Number(detail.quoted_discount_pct) > 0
                              ? styles.discountTag
                              : undefined
                          }
                        >
                          {Number(detail.quoted_discount_pct || 0) > 0
                            ? `-${Number(detail.quoted_discount_pct)}%`
                            : "0%"}
                        </strong>
                      </div>
                    )}
                  {detail.quoted_final_price !== undefined &&
                    detail.quoted_final_price !== null && (
                      <div className={styles.detailRow}>
                        <span>Final Price</span>
                        <strong className={styles.priceText} style={{ fontSize: 16 }}>
                          {formatPrice(detail.quoted_final_price)}
                        </strong>
                      </div>
                    )}
                </div>
              )}

              {/* Legacy Buyer Note */}
              {hasLegacyNote && (
                <div className={styles.drawerSection}>
                  <h4>
                    <MessageSquare size={14} /> Buyer Note
                  </h4>
                  <div className={styles.drawerNoteBox}>{detail.user_note}</div>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className={styles.drawerFooter}>
          <button type="button" className={styles.secondaryBtn} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
