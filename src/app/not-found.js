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
        background: "#000000",
      }}
    >
      <div
        style={{
          maxWidth: 440,
          background: "#0a0a0a",
          border: "1px solid #222222",
          borderRadius: 16,
          padding: 36,
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.95), 0 0 25px rgba(24, 201, 139, 0.15)",
        }}
      >
        <h1
          style={{
            fontSize: 64,
            fontWeight: 900,
            color: "#18C98B",
            margin: "0 0 12px",
            lineHeight: 1,
            textShadow: "0 0 20px rgba(24, 201, 139, 0.4)",
          }}
        >
          404
        </h1>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: "#FFFFFF", margin: "0 0 8px" }}>
          Page Not Found
        </h2>
        <p style={{ fontSize: 13, color: "#A1A1AA", margin: "0 0 24px" }}>
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/dashboard"
          style={{
            display: "inline-flex",
            alignItems: "center",
            padding: "10px 24px",
            background: "linear-gradient(135deg, #20DF9A 0%, #18C98B 50%, #129A6A 100%)",
            color: "#000000",
            border: "1px solid #20DF9A",
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 800,
            textDecoration: "none",
            boxShadow: "0 4px 14px rgba(24, 201, 139, 0.4)",
          }}
        >
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
