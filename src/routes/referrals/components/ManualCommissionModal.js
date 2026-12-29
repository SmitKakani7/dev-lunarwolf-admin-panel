"use client";

import React, { useState, useEffect } from "react";
import styles from "../referrals.module.scss";
import { X, DollarSign, User, FileText, CheckCircle, Search, AlertCircle } from "lucide-react";
import { addManualCommission } from "@/services/adminAffiliateService";
import { fetchUsersForSelect } from "@/api/supabaseUsers";
import { toast } from "sonner";

export default function ManualCommissionModal({
  isOpen,
  onClose,
  onSuccess,
  initialUser = null,
}) {
  const [userId, setUserId] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [userList, setUserList] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Pre-fill user if passed
  useEffect(() => {
    if (isOpen && initialUser) {
      setSelectedUser(initialUser);
      setUserId(initialUser.id || initialUser.user_id || "");
      setUserSearch(`${initialUser.first_name || ""} ${initialUser.last_name || ""}`.trim() || initialUser.email || "");
    }
  }, [isOpen, initialUser]);

  // Load user candidates when search query changes
  useEffect(() => {
    if (!isOpen) return;
    if (selectedUser && userSearch === (`${selectedUser.first_name || ""} ${selectedUser.last_name || ""}`.trim() || selectedUser.email)) {
      return;
    }
    const timer = setTimeout(async () => {
      setLoadingUsers(true);
      try {
        const users = await fetchUsersForSelect(userSearch);
        setUserList(users || []);
      } catch (err) {
        console.error("Failed to search users:", err);
      } finally {
        setLoadingUsers(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [isOpen, userSearch, selectedUser]);

  if (!isOpen) return null;

  const handleSelectUser = (u) => {
    setSelectedUser(u);
    setUserId(u.id);
    setUserSearch(`${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email);
    setUserList([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const targetUserId = (userId || "").trim();
    if (!targetUserId) {
      setError("Please select an affiliate user.");
      return;
    }
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError("Please enter a valid positive commission amount.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await addManualCommission({
        user_id: targetUserId,
        amount: numAmount,
        description: description.trim() || "Manual Extra Commission",
      });
      toast.success("Extra commission awarded successfully!");
      if (onSuccess) onSuccess();
      handleClose();
    } catch (err) {
      console.error("Failed to add manual commission:", err);
      setError(err?.message || "Failed to grant manual commission.");
      toast.error(err?.message || "Failed to grant manual commission.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setUserId("");
    setUserSearch("");
    setSelectedUser(null);
    setUserList([]);
    setAmount("");
    setDescription("");
    setError("");
    onClose();
  };

  return (
    <div className={styles.modalOverlay} onClick={handleClose}>
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()} style={{ maxWidth: "540px" }}>
        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div className={styles.modalHeaderTitle}>
            <div className={styles.approveIconWrap} style={{ background: "rgba(var(--success-rgb), 0.15)", color: "var(--success)" }}>
              <DollarSign size={22} />
            </div>
            <div>
              <h3>Give Extra Commission</h3>
              <p>Credit manual affiliate commission or bonus directly to a user account</p>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={handleClose} disabled={submitting}>
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className={styles.refundNoticeBox} style={{ background: "rgba(239, 68, 68, 0.1)", borderColor: "rgba(239, 68, 68, 0.3)", color: "#ef4444" }}>
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* User Search & Selection */}
          <div className={styles.formGroup} style={{ position: "relative" }}>
            <label className={styles.fieldLabel}>
              <User size={14} /> Affiliate User *
            </label>
            <div style={{ position: "relative" }}>
              <input
                type="text"
                className={styles.inputField}
                placeholder="Type name or email to search..."
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUserId(e.target.value);
                  if (selectedUser) setSelectedUser(null);
                }}
                disabled={submitting}
              />
              {loadingUsers && (
                <span style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", fontSize: "11px", color: "#71717a" }}>
                  Searching...
                </span>
              )}
            </div>

            {/* Dropdown Candidate Results */}
            {userList.length > 0 && !selectedUser && (
              <div
                style={{
                  position: "absolute",
                  top: "100%",
                  left: 0,
                  right: 0,
                  zIndex: 20,
                  background: "#141414",
                  border: "1px solid #27272a",
                  borderRadius: "8px",
                  maxHeight: "180px",
                  overflowY: "auto",
                  marginTop: "4px",
                  boxShadow: "0 10px 25px rgba(0,0,0,0.5)",
                }}
              >
                {userList.map((u) => (
                  <div
                    key={u.id}
                    onClick={() => handleSelectUser(u)}
                    style={{
                      padding: "8px 12px",
                      cursor: "pointer",
                      borderBottom: "1px solid #1f1f1f",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: "12.5px",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "#222")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: "#fff" }}>
                        {`${u.first_name || ""} ${u.last_name || ""}`.trim() || "User"}
                      </div>
                      <div style={{ color: "#71717a", fontSize: "11.5px" }}>{u.email}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {selectedUser && (
              <div style={{ fontSize: "11.5px", color: "var(--success)", display: "flex", alignItems: "center", gap: "6px" }}>
                <CheckCircle size={13} /> Selected: {selectedUser.first_name} {selectedUser.last_name} ({selectedUser.email})
              </div>
            )}
          </div>

          {/* Amount */}
          <div className={styles.formGroup}>
            <label className={styles.fieldLabel}>
              <DollarSign size={14} /> Commission Amount (USDT) *
            </label>
            <input
              type="number"
              step="any"
              min="0.01"
              className={styles.inputField}
              placeholder="e.g. 100.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          {/* Description */}
          <div className={styles.formGroup}>
            <label className={styles.fieldLabel}>
              <FileText size={14} /> Description / Reason *
            </label>
            <textarea
              className={styles.textareaField}
              rows={3}
              placeholder="e.g. Network commission - Nov 2026"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={submitting}
              maxLength={200}
              required
            />
            <small style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
              The amount goes into the user&apos;s wallet. The user sees this text in their wallet history.
            </small>
          </div>

          {/* Action Buttons */}
          <div className={styles.modalActions} style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "8px" }}>
            <button type="button" className={styles.cancelBtn} onClick={handleClose} disabled={submitting}>
              Cancel
            </button>
            <button
              type="submit"
              className={styles.approveSubmitBtn}
              disabled={submitting}
            >
              {submitting ? "Processing..." : "Grant Commission"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
