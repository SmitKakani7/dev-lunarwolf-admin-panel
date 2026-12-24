"use client";
import React, { useState } from "react";
import styles from "../emails.module.scss";
import { X, Mail, Copy, Check, Users } from "lucide-react";
import { toast } from "sonner";

export default function DirectEmailsModal({ log, onClose }) {
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);

  if (!log) return null;

  const emailsList = React.useMemo(() => {
    if (!log?.to_emails) return [];
    if (Array.isArray(log.to_emails)) {
      return log.to_emails
        .flatMap((e) => (typeof e === "string" ? e.split(",") : [e]))
        .map((e) => String(e).replace(/[\[\]"']/g, "").trim())
        .filter((e) => Boolean(e) && e.includes("@"));
    }
    if (typeof log.to_emails === "string") {
      return log.to_emails
        .replace(/[\[\]"']/g, "")
        .split(",")
        .map((e) => e.trim())
        .filter((e) => Boolean(e) && e.includes("@"));
    }
    return [];
  }, [log?.to_emails]);

  const handleCopyAll = () => {
    if (emailsList.length > 0) {
      navigator.clipboard.writeText(emailsList.join(", "));
      setCopiedAll(true);
      toast.success("All recipient emails copied to clipboard!");
      setTimeout(() => setCopiedAll(false), 2000);
    }
  };

  const handleCopySingle = (email, idx) => {
    navigator.clipboard.writeText(email);
    setCopiedIdx(idx);
    toast.success(`Copied: ${email}`);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const formattedDate = log.created_at
    ? new Date(log.created_at).toLocaleString("en-GB")
    : "—";

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.uploadModalContainer} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.uploadModalHeader}>
          <div className={styles.headerLeft}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <Mail size={20} color="var(--primary)" />
              <h2>Direct Email Recipients</h2>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className={styles.uploadModalBody}>
          {/* Metadata Card */}
          <div
            style={{
              background: "#141414",
              border: "1px solid #262626",
              borderRadius: "8px",
              padding: "14px 18px",
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "12px",
              fontSize: "13px"
            }}
          >
            <div>
              <span style={{ color: "#9CA3AF", fontSize: "11px", fontWeight: 600, display: "block", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Template Name
              </span>
              <strong style={{ color: "#FFFFFF" }}>{log.template_name || "Custom Email"}</strong>
            </div>
            <div>
              <span style={{ color: "#9CA3AF", fontSize: "11px", fontWeight: 600, display: "block", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Dispatched At
              </span>
              <strong style={{ color: "#FFFFFF" }}>{formattedDate}</strong>
            </div>
            <div style={{ gridColumn: "span 2" }}>
              <span style={{ color: "#9CA3AF", fontSize: "11px", fontWeight: 600, display: "block", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Subject
              </span>
              <strong style={{ color: "#FFFFFF" }}>{log.subject || "—"}</strong>
            </div>
          </div>

          {/* Subheader with Count & Copy All */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "6px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: 700, color: "#FFFFFF" }}>
              <Users size={16} color="var(--primary)" />
              <span>Recipient Email List ({emailsList.length})</span>
            </div>

            {emailsList.length > 0 && (
              <button
                type="button"
                onClick={handleCopyAll}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "var(--primary)",
                  background: "rgba(var(--primary-rgb), 0.12)",
                  border: "1px solid rgba(var(--primary-rgb), 0.35)",
                  borderRadius: "6px",
                  padding: "5px 12px",
                  cursor: "pointer",
                  transition: "all 0.2s ease"
                }}
              >
                {copiedAll ? <Check size={13} color="var(--success)" /> : <Copy size={13} />}
                <span>{copiedAll ? "Copied All" : "Copy All"}</span>
              </button>
            )}
          </div>

          {/* List of Email Addresses */}
          <div
            style={{
              maxHeight: "280px",
              overflowY: "auto",
              border: "1px solid #262626",
              borderRadius: "8px",
              background: "#141414"
            }}
          >
            {emailsList.length > 0 ? (
              emailsList.map((email, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 14px",
                    borderBottom: idx < emailsList.length - 1 ? "1px solid #1f1f1f" : "none",
                    fontSize: "13px"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontSize: "11px", fontWeight: 700, color: "#71717A", minWidth: "24px" }}>
                      #{idx + 1}
                    </span>
                    <span style={{ fontWeight: 500, color: "#FFFFFF" }}>{email}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopySingle(email, idx)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: "4px",
                      color: "#9CA3AF",
                      display: "flex",
                      alignItems: "center",
                      transition: "color 0.2s ease"
                    }}
                    title="Copy email address"
                  >
                    {copiedIdx === idx ? <Check size={14} color="var(--success)" /> : <Copy size={14} />}
                  </button>
                </div>
              ))
            ) : (
              <div style={{ padding: "28px", textAlign: "center", color: "#71717A", fontSize: "13px" }}>
                No recipient email addresses recorded in this log entry.
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className={styles.composeFormFooter} style={{ padding: "16px 24px", justifyContent: "flex-end" }}>
          <button type="button" className={styles.outlineActionBtn} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
