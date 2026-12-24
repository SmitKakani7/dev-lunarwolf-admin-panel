"use client";

import React, { useEffect } from "react";
import actionStyles from "@/components/button/actions.module.scss";

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error("Route error:", error);
  }, [error]);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "60vh",
        padding: 24,
      }}
    >
      <div
        style={{
          maxWidth: 440,
          width: "100%",
          background: "var(--bg-surface)",
          border: "1px solid var(--border-light)",
          borderRadius: "var(--dialog-radius)",
          padding: 28,
          textAlign: "center",
          boxShadow: "var(--popup-shadow)",
        }}
      >
        <h3 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 700, color: "var(--text-main)" }}>
          Unable to load this section
        </h3>
        <p style={{ margin: "0 0 20px", fontSize: 13, color: "var(--text-muted)", lineHeight: 1.5 }}>
          An error occurred while rendering this page component.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <button
            onClick={() => reset()}
            className={actionStyles.primary}
            style={{ padding: "9px 20px", fontSize: 13 }}
          >
            Retry
          </button>
          <button
            onClick={() => window.location.reload()}
            className={actionStyles.secondary}
            style={{ padding: "9px 20px", fontSize: 13 }}
          >
            Reload
          </button>
        </div>
      </div>
    </div>
  );
}
