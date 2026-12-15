import React from "react";
import Link from "next/link";
import actionStyles from "@/components/button/actions.module.scss";

export default function NotFound() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "70vh",
        padding: 24,
        textAlign: "center",
        background: "var(--bg-page)",
      }}
    >
      <div
        style={{
          maxWidth: 440,
          background: "var(--bg-surface)",
          border: "1px solid var(--border-light)",
          borderRadius: "var(--dialog-radius)",
          padding: 36,
          boxShadow: "var(--popup-shadow)",
        }}
      >
        <h1
          style={{
            fontSize: 64,
            fontWeight: 900,
            color: "var(--primary)",
            margin: "0 0 12px",
            lineHeight: 1,
            textShadow: "0 0 20px rgba(var(--primary-rgb), 0.4)",
          }}
        >
          404
        </h1>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: "var(--text-main)", margin: "0 0 8px" }}>
          Page Not Found
        </h2>
        <p style={{ fontSize: 13, color: "var(--text-muted)", margin: "0 0 24px" }}>
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/dashboard"
          className={actionStyles.primary}
          style={{
            display: "inline-flex",
            alignItems: "center",
            padding: "10px 24px",
            fontSize: 13,
          }}
        >
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
