"use client";

import { useEffect, useRef, useState } from "react";

export const TOURNAMENT_WS_EVENTS = new Set([
  "entry_confirmed",
  "entry_failed",
  "entry_refunded",
  "tournament_started",
  "tournament_ended_early",
  "tournament_completed",
  "tournament_cancelled",
  "account_blocked",
  "account_unblocked",
  "unblock_failed",
  "trading_locked",
  "trading_unlocked",
  "prize_credited",
  "withdrawal_approved",
  "withdrawal_rejected",
]);

function buildNotificationsWsUrl() {
  const configuredWs = (process.env.NEXT_PUBLIC_WS_URL || "").trim().replace(/\/+$/, "");
  let baseUrl = "";

  if (configuredWs) {
    baseUrl = configuredWs.endsWith("/notifications")
      ? configuredWs
      : `${configuredWs}/notifications`;
  } else {
    const backend = (process.env.NEXT_PUBLIC_BACKEND_URL || "").trim().replace(/\/+$/, "");
    if (!backend) return null;
    const wsBase = backend.replace(/^http/i, "ws");
    const withApiPrefix = wsBase.endsWith("/api/v1") ? wsBase : `${wsBase}/api/v1`;
    baseUrl = `${withApiPrefix}/ws/notifications`;
  }

  if (typeof window === "undefined") return baseUrl;
  const token = localStorage.getItem("token") || localStorage.getItem("accessToken") || "";
  if (!token) return baseUrl;
  const sep = baseUrl.includes("?") ? "&" : "?";
  return `${baseUrl}${sep}token=${encodeURIComponent(token)}`;
}

function parseNotificationEvent(raw) {
  if (!raw || typeof raw !== "object") return null;

  const category = String(raw.category || raw.data?.category || "").toLowerCase();
  const eventName = String(
    raw.event ||
      raw.event_type ||
      raw.type ||
      raw.data?.event ||
      raw.data?.event_type ||
      raw.data?.type ||
      ""
  ).toLowerCase();

  if (eventName && TOURNAMENT_WS_EVENTS.has(eventName)) {
    return { event: eventName, category: category || "tournament", payload: raw.data || raw };
  }
  if (category === "tournament" && eventName) {
    return { event: eventName, category, payload: raw.data || raw };
  }
  return null;
}

/**
 * Connects to `/api/v1/ws/notifications` and listens for tournament-category events.
 * Events should always be treated as a prompt to refetch API state (polling remains active).
 */
export function useTournamentNotifications({ enabled = true, onEvent } = {}) {
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState(null);
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return undefined;

    let socket = null;
    let reconnectTimer = null;
    let attempt = 0;
    let closedByUs = false;

    const connect = () => {
      if (closedByUs) return;
      const url = buildNotificationsWsUrl();
      if (!url) return;

      try {
        socket = new WebSocket(url);
      } catch {
        scheduleReconnect();
        return;
      }

      socket.onopen = () => {
        attempt = 0;
        setConnected(true);
      };

      socket.onmessage = (message) => {
        try {
          const parsed = JSON.parse(message.data);
          const evt = parseNotificationEvent(parsed);
          if (evt) {
            const record = { ...evt, receivedAt: Date.now() };
            setLastEvent(record);
            onEventRef.current?.(evt.event, evt.payload);
          }
        } catch {
          // Ignore non-JSON frames (e.g., heartbeats / pings)
        }
      };

      socket.onerror = () => {
        // Close handler manages reconnect cleanly
      };

      socket.onclose = () => {
        setConnected(false);
        if (!closedByUs) {
          scheduleReconnect();
        }
      };
    };

    const scheduleReconnect = () => {
      if (closedByUs || reconnectTimer) return;
      const delay = Math.min(30000, 2000 * 2 ** Math.min(attempt, 4));
      attempt += 1;
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connect();
      }, delay);
    };

    connect();

    return () => {
      closedByUs = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
        try {
          socket.close();
        } catch {
          // Ignore close errors during cleanup
        }
      }
      setConnected(false);
    };
  }, [enabled]);

  return { connected, lastEvent };
}
