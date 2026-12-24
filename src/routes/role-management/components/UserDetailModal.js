"use client";
import React from "react";
import styles from "../roleManagement.module.scss";
import ModalHeader from "@/components/modalHeader";
import PhoneCallLink from "@/components/PhoneCallLink";
import { Clock } from "lucide-react";

export default function UserDetailModal({ user, onClose }) {
  if (!user) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.detailModal} onClick={(e) => e.stopPropagation()}>
        <ModalHeader title="User Details" onClose={onClose} />

        <div className={styles.modalBody}>
          {/* Avatar + name */}
          <div className={styles.userSummary}>
            <div className={styles.avatarLg}>
              {(user.first_name?.[0] || "U").toUpperCase()}
            </div>
            <div className={styles.summaryInfo}>
              <h3>
                {user.first_name} {user.last_name}
              </h3>
              <p>{user.email || "—"}</p>
              <div className={styles.summaryBadges}>
                <span
                  className={`${styles.statusBadge} ${
                    user.is_active ? styles.active : styles.inactive
                  }`}
                >
                  <span className={styles.dot} />
                  {user.is_active ? "Active" : "Inactive"}
                </span>
                {user.roles?.name && (
                  <span className={styles.roleBadge}>{user.roles.name}</span>
                )}
              </div>
            </div>
          </div>

          {/* All fields */}
          <div className={styles.profileGrid}>
            <Field label="Phone" value={<PhoneCallLink phoneNumber={user.phone_number} mask={true} />} />
            <Field label="Phone Status" value={user.is_phone_verified ? "Verified" : "Unverified"} />
            <Field label="Role" value={user.roles?.name || "No role"} />
            <Field label="Current Stage" value={user.current_stage || "—"} />
            <Field label="Referral Code" value={user.referral_code || "—"} />
            <Field label="Referrer Email" value={user.referred_by?.email || "—"} />
            <Field label="Languages" value={user.languages && user.languages.length > 0 ? user.languages.join(", ") : "—"} />
            <Field label="Departments" value={user.departments && user.departments.length > 0 ? user.departments.join(", ") : "—"} />
            <Field
              label="Joined"
              value={user.created_at ? new Date(user.created_at).toLocaleString() : "—"}
            />
          </div>

          {/* Available Credits */}
          {user.roles?.name?.toLowerCase().trim() === "user" && (
            <div className={styles.detailSection}>
              <span className={styles.sectionTitle}>Credits Info</span>
              <div className={styles.profileGrid}>
                <Field label="Available Credits" value={user.credits ?? 0} />
              </div>
            </div>
          )}

          {/* Recent Login History */}
          {(() => {
            const rawLogins =
              user?.last_logins   
         

            let loginsList = [];
            if (Array.isArray(rawLogins)) {
              loginsList = rawLogins;
            } else if (typeof rawLogins === "string") {
              const trimmed = rawLogins.trim();
              if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
                try {
                  loginsList = JSON.parse(trimmed);
                } catch (e) {
                  loginsList = [trimmed];
                }
              } else if (trimmed) {
                loginsList = [trimmed];
              }
            }
            const sortedLogins = Array.isArray(loginsList) ? [...loginsList].reverse() : [];

            return (
              <div className={styles.detailSection} style={{ marginTop: "20px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                  <span className={styles.sectionTitle} style={{ fontWeight: 700, fontSize: "14px", display: "flex", alignItems: "center", gap: "6px" }}>
                    <Clock size={16} color="#3b82f6" /> Recent Login History (Last 5 Logins)
                  </span>
           
                </div>

                {sortedLogins.length === 0 ? (
                  <div style={{ padding: "16px", background: "var(--bg-light-grey, #f8fafc)", borderRadius: "10px", fontSize: "13px", color: "#64748b", textAlign: "center", border: "1px solid var(--border-light, #e2e8f0)" }}>
                    No recent login activity recorded.
                  </div>
                ) : (
                  <div className={styles.loginTimelineList}>
                    {sortedLogins.map((timestamp, index) => {
                      const dateObj = new Date(timestamp);
                      const isValidDate = !isNaN(dateObj.getTime());
                      const formattedDate = isValidDate
                        ? dateObj.toLocaleString("en-US", {
                            weekday: "short",
                            month: "short",
                            day: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                            hour12: true,
                          })
                        : String(timestamp);

                      const isLatest = index === 0;

                      return (
                        <div key={index} className={styles.loginTimelineRow}>
                          <div className={styles.loginRowLeft}>
                            <span className={`${styles.loginStatusDot} ${isLatest ? styles.latestDot : ""}`} />
                            <div>
                              <div className={styles.loginFormattedTime}>{formattedDate}</div>
                              <div className={styles.loginIsoSnippet}>{timestamp}</div>
                            </div>
                          </div>
                          <div>
                            {isLatest ? (
                              <span className={styles.activeSessionBadge}>Most Recent Session</span>
                            ) : (
                              <span className={styles.pastSessionBadge}>Past Session #{sortedLogins.length - index}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div className={styles.profileField}>
      <span className={styles.fieldLabel}>{label}</span>
      <span className={styles.fieldValue}>{value}</span>
    </div>
  );
}
