"use client";
import React, { Suspense, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Layers, Tag, Inbox, Store } from "lucide-react";
import StrategiesTab from "./components/StrategiesTab";
import CategoriesTab from "./components/CategoriesTab";
import RequestsTab from "./components/RequestsTab";
import styles from "./marketplace.module.scss";

const TABS = [
  { key: "strategies", label: "Strategies / Bots", icon: Layers },
  { key: "categories", label: "Categories", icon: Tag },
  { key: "requests", label: "Requests", icon: Inbox },
];

export default function MarketplacePage() {
  return (
    <Suspense
      fallback={
        <div className={styles.container}>
          <div className={styles.loadingState}>Loading Marketplace...</div>
        </div>
      }
    >
      <MarketplacePageInner />
    </Suspense>
  );
}

function MarketplacePageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tabParam = searchParams?.get("tab");
  const activeTab =
    tabParam === "categories"
      ? "categories"
      : tabParam === "requests"
        ? "requests"
        : "strategies";

  const handleTabChange = useCallback(
    (tabKey) => {
      router.push(`/marketplace?tab=${tabKey}`, { scroll: false });
    },
    [router]
  );

  return (
    <div className={styles.container}>
      {/* Top Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <Store size={20} /> EA Marketplace
          </h1>
          <p className={styles.pageSubtitle}>
            Manage marketplace categories, strategy listings with multi-tier plans, and view buyer inquiries.
          </p>
        </div>

        {/* In-page tab switcher (synced with sidebar submenu & URL ?tab=) */}
        <div className={styles.tabNav} role="tablist" aria-label="Marketplace sections">
          {TABS.map(({ key, label, icon: Icon }) => {
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`${styles.tabBtn} ${isActive ? styles.tabBtnActive : ""}`}
                onClick={() => handleTabChange(key)}
              >
                <Icon size={15} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab View */}
      {activeTab === "strategies" && <StrategiesTab />}
      {activeTab === "categories" && <CategoriesTab />}
      {activeTab === "requests" && <RequestsTab />}
    </div>
  );
}
