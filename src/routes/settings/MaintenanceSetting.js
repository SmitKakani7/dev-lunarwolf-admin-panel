"use client";

import actionStyles from "@/components/button/actions.module.scss";

import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { toast } from "sonner";
import { Globe, ExternalLink, ShieldCheck, AlertTriangle, X, Radio, ArrowRight } from "lucide-react";
import styles from "./settings.module.scss";

export default function MaintenanceSetting() {
  const [isEnabled, setIsEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const webappUrl = process.env.NEXT_PUBLIC_WEBAPP_URL || "https://lunarwolf.ai";

  // 1. Fetch current status ('true' or 'false')
  useEffect(() => {
    async function fetchStatus() {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("system_settings")
          .select("value")
          .eq("key", "maintenance_mode")
          .single();

        if (!error && data) {
          setIsEnabled(String(data.value).trim().toLowerCase() === "true");
        }
      } catch (err) {
        console.error("Failed to load maintenance status:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchStatus();
  }, []);

  // 2. Open warning confirmation modal
  const handleOpenModal = () => {
    setShowConfirmModal(true);
  };

  // 3. Confirm Toggle status between 'true' and 'false'
  const handleConfirmToggle = async () => {
    const nextState = !isEnabled;
    try {
      setUpdating(true);
      const { error } = await supabase
        .from("system_settings")
        .upsert({
          key: "maintenance_mode",
          value: nextState ? "true" : "false",
        });

      if (error) throw error;

      setIsEnabled(nextState);
      setShowConfirmModal(false);
      toast.success(
        nextState
          ? "Maintenance mode ENABLED. Website is now locked."
          : "Maintenance mode DISABLED. Website is now LIVE."
      );
    } catch (err) {
      toast.error(err.message || "Failed to update maintenance setting");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <p style={{ color: "var(--text-muted)", padding: "16px 0" }}>Loading setting...</p>;
  }

  return (
    <>
      <div className={styles.settingsCard} style={{ marginTop: "24px" }}>
        <div className={styles.settingsHeader}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.15rem", color: "var(--text-main)" }}>
                Global Maintenance Mode
              </h3>
              <p style={{ margin: "4px 0 0 0", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                Toggle the switch to lock all user routes and show the Under Maintenance screen.
              </p>
            </div>

            <span
              style={{
                padding: "6px 14px",
                borderRadius: "9999px",
                fontSize: "0.75rem",
                fontWeight: "600",
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                backgroundColor: isEnabled ? "rgba(239, 68, 68, 0.15)" : "rgba(34, 197, 94, 0.15)",
                color: isEnabled ? "#ef4444" : "#22c55e",
                border: `1px solid ${isEnabled ? "rgba(239, 68, 68, 0.3)" : "rgba(34, 197, 94, 0.3)"}`,
              }}
            >
              {isEnabled ? "● Locked (Maintenance ON)" : "● Normal (Website Live)"}
            </span>
          </div>
        </div>

        <div
          style={{
            marginTop: "16px",
            padding: "16px 20px",
            background: "rgba(15, 23, 42, 0.6)",
            borderRadius: "10px",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <strong style={{ color: "var(--text-main)", fontSize: "0.95rem", display: "block" }}>
              Platform Access Switch
            </strong>
            <span style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>
              {isEnabled
                ? "All visitors and traders currently see the Under Maintenance screen."
                : "All features and trading terminals are operational."}
            </span>
          </div>

          <button
            type="button"
            onClick={handleOpenModal}
            disabled={updating}
            className={isEnabled ? actionStyles.primary : actionStyles.danger}
            style={{ padding: "9px 20px", fontSize: "0.88rem" }}
          >
            {isEnabled ? "Turn OFF Maintenance" : "Turn ON Maintenance"}
          </button>
        </div>
      </div>

      {/* ── Ultra-Premium Confirmation Warning Popup Modal ── */}
      {showConfirmModal && (
        <div
          className={styles.modalOverlay}
          style={{
            background: "rgba(0, 0, 0, 0.75)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            zIndex: 99999,
          }}
          onClick={() => !updating && setShowConfirmModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "relative",
              background: "linear-gradient(180deg, var(--bg-elevated) 0%, var(--bg-surface) 100%)",
              border: `1px solid ${isEnabled ? "rgba(var(--primary-rgb), 0.3)" : "rgba(239, 68, 68, 0.3)"}`,
              borderRadius: "20px",
              padding: "28px",
              width: "100%",
              maxWidth: "520px",
              boxShadow: isEnabled
                ? "0 25px 60px rgba(0, 0, 0, 0.95), 0 0 40px rgba(var(--primary-rgb), 0.15)"
                : "0 25px 60px rgba(0, 0, 0, 0.95), 0 0 40px rgba(239, 68, 68, 0.15)",
              overflow: "hidden",
            }}
          >
            {/* Top radiant accent bar */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: "3px",
                background: isEnabled
                  ? "linear-gradient(90deg, var(--primary-hover), var(--primary), var(--primary-dark))"
                  : "linear-gradient(90deg, #f87171, #ef4444, #b91c1c)",
              }}
            />

            {/* Header with Icon and Close button */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <div
                  style={{
                    width: "46px",
                    height: "46px",
                    borderRadius: "14px",
                    background: isEnabled ? "rgba(var(--primary-rgb), 0.12)" : "rgba(239, 68, 68, 0.12)",
                    border: `1px solid ${isEnabled ? "rgba(var(--primary-rgb), 0.3)" : "rgba(239, 68, 68, 0.3)"}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: isEnabled ? "var(--primary)" : "#ef4444",
                    boxShadow: isEnabled
                      ? "0 0 20px rgba(var(--primary-rgb), 0.2)"
                      : "0 0 20px rgba(239, 68, 68, 0.2)",
                  }}
                >
                  {isEnabled ? <ShieldCheck size={24} /> : <AlertTriangle size={24} />}
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.2rem", fontWeight: "700", color: "var(--text-main)", letterSpacing: "-0.02em" }}>
                    {isEnabled ? "Restore Platform to LIVE" : "Activate Maintenance Mode"}
                  </h3>
                  <span style={{ fontSize: "0.8rem", color: isEnabled ? "#34d399" : "#f87171", fontWeight: "600", display: "inline-flex", alignItems: "center", gap: "5px", marginTop: "2px" }}>
                    <Radio size={12} className={styles.pulseDot} />
                    {isEnabled ? "Action: Unlock All Routes" : "Action: Global 503 Maintenance Lockdown"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => !updating && setShowConfirmModal(false)}
                disabled={updating}
                style={{
                  background: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "8px",
                  width: "32px",
                  height: "32px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--text-muted)",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Description Card */}
            <div
              style={{
                background: "rgba(0, 0, 0, 0.4)",
                border: "1px solid rgba(255, 255, 255, 0.06)",
                borderRadius: "12px",
                padding: "16px",
                marginBottom: "18px",
              }}
            >
              <p style={{ color: "#cbd5e1", fontSize: "0.88rem", lineHeight: "1.55", margin: 0 }}>
                {isEnabled ? (
                  <>
                    Are you sure you want to disable maintenance mode? The <strong style={{ color: "var(--primary)" }}>Lunar Wolf</strong> platform and all trading terminals will immediately resume full operations for visitors and users worldwide.
                  </>
                ) : (
                  <>
                    Are you sure you want to lock the platform? All traders and visitors will be immediately intercepted and redirected to the <strong style={{ color: "#ef4444" }}>Under Maintenance</strong> screen.
                  </>
                )}
              </p>
            </div>

            {/* Platform URL card */}
            <div
              style={{
                padding: "12px 16px",
                background: "rgba(var(--primary-rgb), 0.04)",
                border: "1px solid rgba(var(--primary-rgb), 0.15)",
                borderRadius: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "24px",
                gap: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "8px",
                    background: "rgba(var(--primary-rgb), 0.1)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--primary)",
                  }}
                >
                  <Globe size={18} />
                </div>
                <div>
                  <span style={{ display: "block", fontSize: "0.72rem", color: "#6ee7b7", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: "700" }}>
                    Connected Platform
                  </span>
                  <span style={{ fontSize: "0.85rem", color: "var(--text-main)", fontWeight: "600" }}>
                    Lunar Wolf Web Application
                  </span>
                </div>
              </div>

              <a
                href={webappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={actionStyles.secondary}
                style={{
                  fontSize: "0.8rem",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 14px",
                }}
              >
                <span>Open App</span>
                <ExternalLink size={13} />
              </a>
            </div>

            {/* Modal Actions */}
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                disabled={updating}
                className={actionStyles.secondary}
                style={{ padding: "10px 18px", fontSize: "0.88rem" }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmToggle}
                disabled={updating}
                className={isEnabled ? actionStyles.primary : actionStyles.danger}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 22px",
                  fontSize: "0.88rem",
                }}
              >
                <span>
                  {updating
                    ? "Updating Database..."
                    : isEnabled
                    ? "Yes, Restore Website LIVE"
                    : "Yes, Lock Under Maintenance"}
                </span>
                {!updating && <ArrowRight size={15} />}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}


