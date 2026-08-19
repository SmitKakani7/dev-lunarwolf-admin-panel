import React from "react";
import Link from "next/link";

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
      }}
    >
      <div
        style={{
          maxWidth: 440,
          background: "#111625",
          border: "1px solid #1e293b",
          borderRadius: 16,
          padding: 36,
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.4)",
        }}
      >
        <h1
          style={{
            fontSize: 64,
            fontWeight: 900,
            color: "#60a5fa",
            margin: "0 0 12px",
            lineHeight: 1,
          }}
        >
          404
        </h1>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: "#f8fafc", margin: "0 0 8px" }}>
          Page Not Found
        </h2>
        <p style={{ fontSize: 13, color: "#94a3b8", margin: "0 0 24px" }}>
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/dashboard"
          style={{
            display: "inline-flex",
            alignItems: "center",
            padding: "10px 20px",
            background: "#2563eb",
            color: "#fff",
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
