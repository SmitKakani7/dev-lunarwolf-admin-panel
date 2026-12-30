"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  Link2,
  UserX,
  Radio,
  AlertTriangle,
  Clock,
  Activity,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import MetricCard from "@/components/metricCard";
import { getHealth } from "@/services/telegramAdminApi";
import styles from "../telegramControl.module.scss";

export default function OverviewTab({
  overview,
  overviewLoading,
  overviewError,
  onRefreshOverview,
  onNavigateTab,
  onForbidden,
}) {
  const [health, setHealth] = useState(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthError, setHealthError] = useState("");

  const checkHealth = useCallback(
    async (showToast = false) => {
      try {
        setHealthLoading(true);
        setHealthError("");
        const data = await getHealth();
        setHealth(data);
        if (showToast) {
          if (data?.ok) toast.success("Telegram bot is online.");
          else toast.error(data?.error || "Telegram bot reported an issue.");
        }
      } catch (err) {
        if (err?.status === 403) {
          onForbidden?.(err.message);
          return;
        }
        const msg = err?.message || "Failed to check bot health.";
        setHealthError(msg);
        if (showToast) toast.error(msg);
      } finally {
        setHealthLoading(false);
      }
    },
    [onForbidden]
  );

  useEffect(() => {
    checkHealth(false);
  }, [checkHealth]);

  const stats = overview?.stats || {
    total_users: 0,
    linked_users: 0,
    unlinked_users: 0,
    total_channels: 0,
    active_channels: 0,
    open_escalations: 0,
    pending_start_replies: 0,
  };

  const linkedPct =
    stats.total_users > 0
      ? ((stats.linked_users / stats.total_users) * 100).toFixed(1)
      : "0.0";

  const hasConflict = Boolean(
    health?.poller_enabled === true && String(health?.webhook_url || "").trim().length > 0
  );

  return (
    <div className={styles.contentWrap}>
      {/* Stats Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.userSecondary}>
          Click any card to open the corresponding tab.
        </div>
        <button
          type="button"
          className={styles.secondaryBtn}
          onClick={onRefreshOverview}
          disabled={overviewLoading}
        >
          <RefreshCw size={14} className={overviewLoading ? styles.spin : ""} />
          Refresh Stats
        </button>
      </div>

      {overviewError && (
        <div className={styles.errorBanner} style={{ marginBottom: 0 }}>
          <AlertCircle size={16} />
          <span>{overviewError}</span>
        </div>
      )}

      {/* KPI Cards */}
      {overviewLoading && !overview ? (
        <div className={styles.kpiGrid}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className={styles.skeleton} style={{ height: 118 }} />
          ))}
        </div>
      ) : (
        <div className={styles.kpiGrid}>
          <MetricCard
            title="Total Users"
            value={stats.total_users}
            sub="Registered platform accounts"
            type="primary"
            icon={Users}
            onClick={() => onNavigateTab?.("users", { status: "all" })}
          />
          <MetricCard
            title="Linked Users"
            value={stats.linked_users}
            sub={`${linkedPct}% of total users`}
            type="success"
            icon={Link2}
            onClick={() => onNavigateTab?.("users", { status: "linked" })}
          />
          <MetricCard
            title="Unlinked Users"
            value={stats.unlinked_users}
            sub="Click to view unlinked accounts"
            type="warning"
            icon={UserX}
            onClick={() => onNavigateTab?.("users", { status: "unlinked" })}
          />
          <MetricCard
            title="Active / Total Channels"
            value={`${stats.active_channels} / ${stats.total_channels}`}
            sub="Configured Telegram channels"
            type="primary"
            icon={Radio}
          />
          <MetricCard
            title="Open Escalations"
            value={stats.open_escalations}
            sub="Awaiting admin reply"
            type={stats.open_escalations > 0 ? "danger" : "success"}
            icon={AlertTriangle}
            onClick={() => onNavigateTab?.("escalations")}
          />
          <MetricCard
            title="Pending Start Replies"
            value={stats.pending_start_replies}
            sub="Waiting for user /start"
            type="warning"
            icon={Clock}
            onClick={() => onNavigateTab?.("escalations")}
          />
        </div>
      )}

      {/* Bot Health Card */}
      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <h3>
              <Activity size={17} color="var(--primary)" />
              Bot Health
            </h3>
            <p>Live Telegram Bot API status, webhook URL, and polling state.</p>
          </div>

          <div className={styles.actionsCell}>
            {health && !healthLoading && (
              <span
                className={`${styles.badge} ${health.ok ? styles.badgeSuccess : styles.badgeDanger}`}
              >
                {health.ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                {health.ok ? "Online" : "Offline"}
              </span>
            )}
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => checkHealth(true)}
              disabled={healthLoading}
            >
              <RefreshCw size={14} className={healthLoading ? styles.spin : ""} />
              Check Health
            </button>
          </div>
        </div>

        {hasConflict && (
          <div className={styles.warningBanner}>
            <AlertTriangle size={17} />
            <div>
              <strong>Receiver conflict detected</strong>
              Both polling (<code>poller_enabled: true</code>) and a webhook URL are active. Only one update receiver should be enabled at a time.
            </div>
          </div>
        )}

        {(healthError || health?.error) && (
          <div className={styles.errorBanner}>
            <AlertCircle size={16} />
            <span>{healthError || health.error}</span>
          </div>
        )}

        {healthLoading && !health ? (
          <div className={styles.healthGrid}>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className={styles.skeleton} style={{ height: 64 }} />
            ))}
          </div>
        ) : (
          <div className={styles.healthGrid}>
            <div className={styles.healthItem}>
              <span className={styles.healthLabel}>Username</span>
              <span className={styles.healthValue}>
                {health?.username ? `@${health.username}` : "—"}
              </span>
            </div>
            <div className={styles.healthItem}>
              <span className={styles.healthLabel}>Pending Updates</span>
              <span className={styles.healthValue}>
                {health?.pending_update_count ?? "—"}
              </span>
            </div>
            <div className={styles.healthItem}>
              <span className={styles.healthLabel}>Poller Enabled</span>
              <span className={styles.healthValue}>
                {typeof health?.poller_enabled === "boolean"
                  ? health.poller_enabled
                    ? "Yes"
                    : "No"
                  : "—"}
              </span>
            </div>
            <div className={styles.healthItem}>
              <span className={styles.healthLabel}>Webhook URL</span>
              <span className={`${styles.healthValue} ${styles.mono}`}>
                {health?.webhook_url || "None"}
              </span>
            </div>
            <div className={styles.healthItem}>
              <span className={styles.healthLabel}>Last Error</span>
              <span
                className={styles.healthValue}
                style={health?.last_error_message ? { color: "var(--danger)" } : undefined}
              >
                {health?.last_error_message || "None"}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
