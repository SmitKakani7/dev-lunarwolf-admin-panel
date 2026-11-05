"use client";

import React, { useState, useEffect, useMemo } from "react";
import styles from "../referralPlanAddons.module.scss";
import { fetchUsersForSelect } from "@/api/supabaseUsers";
import { fetchSubscriptionPlans } from "@/api/supabaseSubscriptionPlans";
import StyledSelect from "@/components/styledSelect";
import { X, Gift, Sparkles, User, AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

const CANONICAL_TIERS = [
  { defaultKey: "basic", defaultName: "Starter", color: "#60a5fa" },
  { defaultKey: "standard", defaultName: "Growth", color: "#34d399" },
  { defaultKey: "premium", defaultName: "Pro", color: "#fbbf24" },
];

export const getMappedTiers = (plansList = []) => {
  if (Array.isArray(plansList) && plansList.length > 0) {
    return plansList.map((plan, idx) => {
      const canonical = CANONICAL_TIERS[idx] || {
        defaultKey: (plan.name || `tier_${idx}`).toLowerCase().replace(/\s+/g, "_"),
        defaultName: plan.name || `Tier ${idx + 1}`,
        color: "#a78bfa",
      };
      const planName = plan.name || canonical.defaultName;
      return {
        id: plan.id,
        key: canonical.defaultKey,
        rawName: planName,
        label: `${planName} Plan`,
        headerLabel: planName.toUpperCase(),
        color: canonical.color,
        description:
          plan.description || `${planName} tier bonus credits`,
      };
    });
  }

  return CANONICAL_TIERS.map((tier) => ({
    id: null,
    key: tier.defaultKey,
    rawName: tier.defaultName,
    label: `${tier.defaultName} Plan`,
    headerLabel: tier.defaultName.toUpperCase(),
    color: tier.color,
    description: `${tier.defaultName} tier bonus credits`,
  }));
};

export default function ReferralPlanAddonFormModal({
  isOpen,
  onClose,
  initialData = null,
  onSubmit,
  isEdit = false,
  userMap = {},
  plans = [],
}) {
  const [internalPlans, setInternalPlans] = useState(plans || []);
  const [userId, setUserId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [addons, setAddons] = useState({});

  // User search/select state
  const [usersOptions, setUsersOptions] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [manualInput, setManualInput] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Fetch subscription plans if not supplied by parent
  useEffect(() => {
    if (Array.isArray(plans) && plans.length > 0) {
      setInternalPlans(plans);
      return;
    }

    let isMounted = true;
    fetchSubscriptionPlans()
      .then((data) => {
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setInternalPlans(data);
        }
      })
      .catch((err) => {
        console.warn("Could not fetch subscription plans for modal:", err?.message);
      });

    return () => {
      isMounted = false;
    };
  }, [plans]);

  // Derived tiers list mapped from subscription_plans
  const tiers = useMemo(() => getMappedTiers(internalPlans), [internalPlans]);

  // Sync initialData when modal opens
  useEffect(() => {
    if (isOpen) {
      setFormError("");
      const initialAddons = {};

      if (initialData) {
        setUserId(initialData.user_id || "");
        setIsActive(initialData.is_active !== undefined ? initialData.is_active : true);
        const existing = initialData.plan_addons || {};

        tiers.forEach((t) => {
          const val =
            existing[t.key] ??
            (t.id ? existing[t.id] : undefined) ??
            (t.rawName ? existing[t.rawName.toLowerCase()] : undefined);
          initialAddons[t.key] = val !== undefined && val !== null && val !== 0 ? val : "";
        });
      } else {
        setUserId("");
        setIsActive(true);
        tiers.forEach((t) => {
          initialAddons[t.key] = "";
        });
      }

      setAddons(initialAddons);
    }
  }, [isOpen, initialData, tiers]);

  // Load user options for the dropdown if in create mode
  useEffect(() => {
    if (!isOpen || isEdit) return;

    let isMounted = true;
    async function loadUsers() {
      setLoadingUsers(true);
      try {
        const users = await fetchUsersForSelect("");
        if (isMounted && Array.isArray(users)) {
          const opts = users.map((u) => {
            const fullName = `${u.first_name || ""} ${u.last_name || ""}`.trim();
            const label = fullName ? `${fullName} (${u.email || u.id.slice(0, 8)})` : u.email || u.id;
            return {
              value: u.id,
              label,
              user: u,
            };
          });
          setUsersOptions(opts);
        }
      } catch (err) {
        console.warn("Failed to load users for select:", err?.message);
      } finally {
        if (isMounted) setLoadingUsers(false);
      }
    }

    loadUsers();
    return () => {
      isMounted = false;
    };
  }, [isOpen, isEdit]);

  if (!isOpen) return null;

  const handleCreditChange = (planKey, val) => {
    setFormError("");
    if (val === "" || val === undefined || val === null) {
      setAddons((prev) => ({
        ...prev,
        [planKey]: "",
      }));
      return;
    }

    // Strip leading zeros if followed by other digits (e.g. "01" -> "1", "010" -> "10")
    const cleaned = String(val).replace(/^0+(?=\d)/, "");
    const parsed = parseInt(cleaned, 10);
    setAddons((prev) => ({
      ...prev,
      [planKey]: isNaN(parsed) ? "" : Math.max(0, parsed),
    }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!userId || !userId.trim()) {
      setFormError("Please select or specify a User ID.");
      toast.error("Please select a user");
      return;
    }

    // Filter plan_addons to positive numbers
    const filteredAddons = {};
    tiers.forEach((t) => {
      const num = Number(addons[t.key] || 0);
      if (num > 0) {
        filteredAddons[t.key] = num;
      }
    });

    if (Object.keys(filteredAddons).length === 0) {
      setFormError("Please specify credits for at least one plan tier (greater than 0).");
      toast.error("Please add credits for at least one plan");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        user_id: userId.trim(),
        plan_addons: filteredAddons,
        is_active: isActive,
      };

      const result = await onSubmit(payload);
      if (result && result.success === false) {
        // Handled by onSubmit
      } else {
        onClose();
      }
    } catch (err) {
      setFormError(err?.message || "Failed to submit form");
    } finally {
      setSubmitting(false);
    }
  };

  const targetUser = userMap[userId] || (initialData?.user_id === userId ? initialData?.user : null);
  const targetUserName = targetUser
    ? `${targetUser.first_name || ""} ${targetUser.last_name || ""}`.trim() || targetUser.email
    : null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div className={styles.modalHeaderTitle}>
            <div className={styles.modalHeaderIcon}>
              <Gift size={20} />
            </div>
            <div>
              <h3>{isEdit ? "Edit Referral Plan Addon" : "Create Referral Plan Addon"}</h3>
              <p>
                {isEdit
                  ? "Update custom bonus credits awarded for each subscription tier."
                  : "Allocate bonus referral credits per plan tier to a specific user."}
              </p>
            </div>
          </div>
          <button
            type="button"
            className={styles.modalCloseBtn}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body / Form */}
        <form onSubmit={handleFormSubmit} className={styles.modalForm}>
          {formError && (
            <div className={styles.formAlert}>
              <AlertCircle size={16} />
              <span>{formError}</span>
            </div>
          )}

          {/* User Selection */}
          <div className={styles.formGroup}>
            <div className={styles.formLabelRow}>
              <label className={styles.formLabel}>
                <User size={14} />
                <span>Target User {isEdit ? "(Locked)" : "*"}</span>
              </label>
              
            </div>

            {isEdit ? (
              <div className={styles.lockedUserDisplay}>
                <div className={styles.avatar}>
                  {(targetUserName?.[0] || userId?.[0] || "U").toUpperCase()}
                </div>
                <div className={styles.lockedUserInfo}>
                  <div className={styles.lockedUserName}>
                    {targetUserName || "User"}
                  </div>
                  {targetUser?.email && (
                    <div className={styles.lockedUserEmail}>{targetUser.email}</div>
                  )}
                 
                </div>
              </div>
            ) : manualInput ? (
              <input
                type="text"
                className={styles.customInput}
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                required
              />
            ) : (
              <StyledSelect
                options={usersOptions}
                value={
                  usersOptions.find((opt) => opt.value === userId) ||
                  (userId ? { value: userId, label: targetUserName || userId } : null)
                }
                onChange={(opt) => setUserId(opt ? opt.value : "")}
                placeholder={loadingUsers ? "Loading users..." : "Search user by name or email..."}
                isDisabled={loadingUsers || isEdit}
                size="small"
              />
            )}
            
          </div>

          {/* Plan Credits Section with Dynamic Subscription Plan Names */}
          <div className={styles.formGroup}>
            <label className={styles.formLabel}>
              <Sparkles size={14} />
              <span>Bonus Credits By Plan Tier</span>
            </label>

            <div className={styles.planTiersGrid}>
              {tiers.map((tier) => (
                <div key={tier.key} className={styles.tierInputCard}>
                  <div className={styles.tierCardHeader}>
                    <span
                      className={styles.tierIndicator}
                      style={{ backgroundColor: tier.color }}
                    />
                    <div className={styles.tierName}>{tier.label}</div>
                  </div>
                  <div className={styles.tierDesc}>{tier.description}</div>
                  <div className={styles.inputWithUnit}>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      className={styles.tierInput}
                      value={addons[tier.key] ?? ""}
                      onChange={(e) => handleCreditChange(tier.key, e.target.value)}
                      onFocus={(e) => {
                        if (e.target.value === "0" || e.target.value === 0) {
                          e.target.select();
                        }
                      }}
                      placeholder="0"
                    />
                    <span className={styles.unitText}>credits</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

           

          {/* Modal Actions */}
          <div className={styles.modalActions}>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.btnPrimary}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className={styles.spin} />
                  <span>Saving...</span>
                </>
              ) : isEdit ? (
                "Update Plan Addon"
              ) : (
                "Create Plan Addon"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
