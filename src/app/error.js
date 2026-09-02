"use client";

import React, { useEffect } from "react";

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
          background: "#0a0a0a",
          border: "1px solid #222222",
          borderRadius: 16,
          padding: 28,
          textAlign: "center",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.95), 0 0 25px rgba(24, 201, 139, 0.15)",
        }}
      >
        <h3 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 700, color: "#FFFFFF" }}>
          Unable to load this section
        </h3>
        <p style={{ margin: "0 0 20px", fontSize: 13, color: "#A1A1AA", lineHeight: 1.5 }}>
          An error occurred while rendering this page component.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <button
            onClick={() => reset()}
            style={{
              padding: "9px 20px",
              background: "linear-gradient(135deg, #20DF9A 0%, #18C98B 50%, #129A6A 100%)",
              color: "#000000",
              border: "1px solid #20DF9A",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
              boxShadow: "0 4px 14px rgba(24, 201, 139, 0.4)",
            }}
          >
            Retry
          </button>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: "9px 20px",
              background: "#141414",
              color: "#D4D4D8",
              border: "1px solid #262626",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reload
          </button>
        </div>
      </div>
    </div>
  );
}
