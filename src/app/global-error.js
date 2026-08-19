"use client";

import React, { useEffect } from "react";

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
          background: "#000000",
          color: "#FFFFFF",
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
            background: "#0a0a0a",
            border: "1px solid #222222",
            borderRadius: 16,
            padding: 32,
            textAlign: "center",
            boxShadow: "0 20px 60px rgba(0, 0, 0, 0.95), 0 0 25px rgba(229, 184, 11, 0.15)",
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
          <h2 style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 700, color: "#FFFFFF" }}>
            Something went wrong
          </h2>
          <p style={{ margin: "0 0 24px", fontSize: 13, color: "#A1A1AA", lineHeight: 1.5 }}>
            A temporary client or network error occurred. Please refresh or try again.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <button
              onClick={() => reset()}
              style={{
                padding: "10px 24px",
                background: "linear-gradient(135deg, #F3C74D 0%, #E5B80B 50%, #C8960C 100%)",
                color: "#000000",
                border: "1px solid #F3C74D",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 800,
                cursor: "pointer",
                boxShadow: "0 4px 14px rgba(229, 184, 11, 0.4)",
              }}
            >
              Try Again
            </button>
            <button
              onClick={() => window.location.reload()}
              style={{
                padding: "10px 24px",
                background: "#141414",
                color: "#D4D4D8",
                border: "1px solid #262626",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Reload Page
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
