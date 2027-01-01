"use client";

import React, { Suspense, useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bot,
  LayoutDashboard,
  Settings,
  Users,
  MessageSquare,
  ShieldAlert,
  Send,
} from "lucide-react";
import { getOverview } from "@/services/telegramAdminApi";
import OverviewTab from "./components/OverviewTab";
import BotSettingsTab from "./components/BotSettingsTab";
import UsersTab from "./components/UsersTab";
import EscalationsTab from "./components/EscalationsTab";
import ChannelPostsTab from "./components/ChannelPostsTab";
import styles from "./telegramControl.module.scss";

const TABS = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "settings", label: "Settings", icon: Settings },
  { key: "users", label: "Users", icon: Users },
  { key: "escalations", label: "Support Queue", icon: MessageSquare },
  { key: "channel-posts", label: "Channel Direct Message", icon: Send },
];

const VALID_TABS = new Set(TABS.map((t) => t.key));

export default function TelegramControlPage() {
  return (
    <Suspense
      fallback={
        <div className={styles.container}>
          <div className={styles.loadingState}>Loading Telegram Assistant...</div>
        </div>
      }
    >
      <TelegramControlInner />
    </Suspense>
  );
}

function TelegramControlInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawTab = searchParams?.get("tab") || "overview";
  const activeTab = VALID_TABS.has(rawTab) ? rawTab : "overview";
  const userStatusParam = searchParams?.get("status") || "all";

  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState("");
  const [forbiddenMessage, setForbiddenMessage] = useState("");

  const handleForbidden = useCallback((message) => {
    setForbiddenMessage(
      message || "You do not have permission to access Telegram Assistant."
    );
  }, []);

  const loadOverview = useCallback(async () => {
    try {
      setOverviewLoading(true);
      setOverviewError("");
      const data = await getOverview();
      setOverview(data);
    } catch (err) {
      if (err?.status === 403) {
        handleForbidden(err.message);
        return;
      }
      setOverviewError(err?.message || "Failed to load Telegram overview.");
    } finally {
      setOverviewLoading(false);
    }
  }, [handleForbidden]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const navigateTab = useCallback(
    (tabKey, extraParams = {}) => {
      const qs = new URLSearchParams();
      qs.set("tab", tabKey);
      Object.entries(extraParams).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") {
          qs.set(k, String(v));
        }
      });
      router.push(`/admin/telegram-assistant?${qs.toString()}`, { scroll: false });
    },
    [router]
  );

  const openEscalations = Number(overview?.stats?.open_escalations) || 0;

  if (forbiddenMessage && activeTab !== "channel-posts") {
    return (
      <div className={styles.container}>
        <div className={styles.accessDenied}>
          <ShieldAlert size={36} color="var(--danger)" />
          <h2>Access Denied</h2>
          <p>{forbiddenMessage}</p>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => router.push("/dashboard")}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <Bot size={20} /> Telegram Assistant
          </h1>
          <p className={styles.pageSubtitle}>
            Manage the Telegram Assistant bot, linked users, and support queue.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className={styles.tabNav} role="tablist" aria-label="Telegram Assistant sections">
          {TABS.map(({ key, label, icon: Icon }) => {
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`${styles.tabBtn} ${isActive ? styles.tabBtnActive : ""}`}
                onClick={() => navigateTab(key)}
              >
                <Icon size={14} />
                <span>{label}</span>
                {key === "escalations" && openEscalations > 0 && (
                  <span className={styles.tabBadge}>{openEscalations}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab */}
      {activeTab === "overview" && (
        <OverviewTab
          overview={overview}
          overviewLoading={overviewLoading}
          overviewError={overviewError}
          onRefreshOverview={loadOverview}
          onNavigateTab={navigateTab}
          onForbidden={handleForbidden}
        />
      )}

      {activeTab === "settings" && (
        <BotSettingsTab
          onStatsChange={loadOverview}
          onForbidden={handleForbidden}
        />
      )}

      {activeTab === "users" && (
        <UsersTab
          initialStatus={userStatusParam}
          overviewStats={overview?.stats}
          onForbidden={handleForbidden}
        />
      )}

      {activeTab === "escalations" && (
        <EscalationsTab
          onStatsChange={loadOverview}
          onForbidden={handleForbidden}
        />
      )}

      {activeTab === "channel-posts" && <ChannelPostsTab />}
    </div>
  );
}
