"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useHasPermission } from "@/hooks/useHasPermission";
import { useTournamentNotifications } from "@/hooks/useTournamentNotifications";
import { getWithdrawals } from "@/api/tournaments";
import { extractListData } from "./model";
import styles from "./arena.module.scss";

const ArenaContext = createContext(null);

export function useArena() {
  return useContext(ArenaContext);
}

function broadcastPendingCount(count) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("lunar_arena:updated", { detail: { pendingWithdrawals: count } })
  );
}

function ArenaProvider({ children, actor, canAccessWithdrawals }) {
  const [pendingWithdrawals, setPendingCountState] = useState(0);
  const listenersRef = useRef(new Set());

  const setPendingWithdrawals = useCallback((count) => {
    const safeCount = Math.max(0, Number(count) || 0);
    setPendingCountState(safeCount);
    broadcastPendingCount(safeCount);
  }, []);

  const refreshPendingWithdrawals = useCallback(async () => {
    if (!canAccessWithdrawals) return null;
    try {
      const data = await getWithdrawals({ status_filter: "PENDING", page: 1, limit: 1 });
      const { total } = extractListData(data);
      setPendingWithdrawals(total);
      return total;
    } catch {
      // Keep previous badge count when background sync fails
      return null;
    }
  }, [canAccessWithdrawals, setPendingWithdrawals]);

  useEffect(() => {
    if (canAccessWithdrawals) {
      refreshPendingWithdrawals();
    }
  }, [canAccessWithdrawals, refreshPendingWithdrawals]);

  const handleWsEvent = useCallback(
    (eventName, payload) => {
      if (
        canAccessWithdrawals &&
        (eventName === "withdrawal_approved" || eventName === "withdrawal_rejected")
      ) {
        refreshPendingWithdrawals();
      }
      listenersRef.current.forEach((listener) => {
        try {
          listener(eventName, payload);
        } catch {
          // Never let a single subscriber break notification dispatch
        }
      });
    },
    [canAccessWithdrawals, refreshPendingWithdrawals]
  );

  const { connected: wsConnected } = useTournamentNotifications({
    enabled: true,
    onEvent: handleWsEvent,
  });

  const subscribe = useCallback((listener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const value = useMemo(
    () => ({
      actor,
      wsConnected,
      canAccessWithdrawals,
      pendingWithdrawals,
      setPendingWithdrawals,
      refreshPendingWithdrawals,
      subscribe,
    }),
    [
      actor,
      wsConnected,
      canAccessWithdrawals,
      pendingWithdrawals,
      setPendingWithdrawals,
      refreshPendingWithdrawals,
      subscribe,
    ]
  );

  return (
    <main className={styles.arena}>
      <ArenaContext.Provider value={value}>{children}</ArenaContext.Provider>
    </main>
  );
}

export default function ArenaLayout({ children }) {
  const allowedTournament = useHasPermission("tournament");
  const allowedSetting = useHasPermission("setting");
  const allowedSettings = useHasPermission("settings");
  const canAccessWithdrawals = allowedSetting || allowedSettings;
  const { permissions, user } = useSelector((state) => state.auth);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || permissions === null) {
    return (
      <div className={styles.arena} role="status" aria-label="Loading Lunar Arena">
        <div className={styles.skeleton}>
          <div className={styles.skeletonHeader} />
          <div className={styles.skeletonCard}>
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>
    );
  }

  if (!allowedTournament && !canAccessWithdrawals) return null;

  const actor =
    user?.first_name && user?.last_name
      ? `${user.first_name} ${user.last_name}`
      : user?.name || user?.email || "Admin";

  return (
    <ArenaProvider actor={actor} canAccessWithdrawals={canAccessWithdrawals}>
      {children}
    </ArenaProvider>
  );
}
