"use client";

import React, { useEffect } from "react";
import "./theme.css";
import actionStyles from "@/components/button/actions.module.scss";

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error("Global application error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          padding: 0,
          background: "var(--bg-page)",
          color: "var(--text-main)",
          fontFamily: "system-ui, sans-serif",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
        }}
      >
        <div
          style={{
            maxWidth: 480,
            width: "90%",
            background: "var(--bg-surface)",
            border: "1px solid var(--border-light)",
            borderRadius: "var(--dialog-radius)",
            padding: 32,
            textAlign: "center",
            boxShadow: "var(--popup-shadow)",
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              background: "rgba(239, 68, 68, 0.15)",
              color: "#f87171",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 24,
              fontWeight: 700,
              margin: "0 auto 16px",
            }}
          >
            !
          </div>
          <h2 style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 700, color: "var(--text-main)" }}>
            Something went wrong
          </h2>
          <p style={{ margin: "0 0 24px", fontSize: 13, color: "var(--text-muted)", lineHeight: 1.5 }}>
            A temporary client or network error occurred. Please refresh or try again.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <button
              onClick={() => reset()}
              className={actionStyles.primary}
              style={{ padding: "10px 24px", fontSize: 13 }}
            >
              Try Again
            </button>
            <button
              onClick={() => window.location.reload()}
              className={actionStyles.secondary}
              style={{ padding: "10px 24px", fontSize: 13 }}
            >
              Reload Page
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
