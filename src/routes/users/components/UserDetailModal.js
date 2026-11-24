"use client";
import React from "react";
import styles from "../users.module.scss";
import ModalHeader from "@/components/modalHeader";
import TableSkeleton from "@/components/tableSkeleton";
import NoDataFound from "@/components/noDataFound";
import PhoneCallLink from "@/components/PhoneCallLink";
import { useRouter } from "next/navigation";
import { Clock, Network } from "lucide-react";
import { downloadReferralTree } from "@/services/adminAffiliateService";

export default function UserDetailModal({
  user,
  userCredits,
  creditsLoading,
  onClose,
  loading,
  maskPhoneNumber = true,
}) {
  const router = useRouter();
  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.detailModal} onClick={(e) => e.stopPropagation()}>

        <ModalHeader title="User Details" onClose={onClose} />

        {loading ? (
          <div className={styles.modalBody}><TableSkeleton rows={6} columns={3} /></div>
        ) : !user ? (
          <div className={styles.modalBody}><NoDataFound message="User not found" description="" /></div>
        ) : (
          <div className={styles.modalBody}>

            {/* Avatar + name */}
            <div className={styles.userSummary}>
              <div className={styles.avatarLg}>
                {(user.first_name?.[0] || "U").toUpperCase()}
              </div>
              <div className={styles.summaryInfo}>
                <h3>{user.first_name} {user.last_name}</h3>
                <p>{user.email}</p>
                <div className={styles.summaryBadges}>
                  <span className={`${styles.approvalBadge} ${styles[user.approval_status]}`}>
                    {user.approval_status}
                  </span>
                  <span className={`${styles.statusBadge} ${user.is_active ? styles.active : styles.inactive}`}>
                    <svg width="7" height="7" viewBox="0 0 8 8" fill="currentColor" style={{ flexShrink: 0, display: "inline-block" }}>
                      <circle cx="4" cy="4" r="3.5" />
                    </svg>
                    {user.is_active ? "Active" : "Inactive"}
                  </span>
                  {user.is_email_verified && (
                    <span className={styles.verifiedBadge}>✓ Email Verified</span>
                  )}
                  {user.is_phone_verified && (
                    <span className={styles.verifiedBadge}>✓ Phone Verified</span>
                  )}
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                {user.roles?.name?.toLowerCase().trim() === "user" && (
                  <button
                    className={styles.viewHistoryBtn}
                    onClick={() => {
                      onClose();
                      router.push(`/history?userId=${user.id}`);
                    }}
                  >
                    View History
                  </button>
                )}
                <button
                  className={styles.viewHistoryBtn}
                  onClick={() => {
                    downloadReferralTree(user.id, `${user.first_name || ""} ${user.last_name || ""}`.trim());
                  }}
                  title="Download User Referral Tree JSON"
                  style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                >
                  <Network size={14} />
                  <span>Referral Tree</span>
                </button>
              </div>
            </div>

            {/* All fields */}
            <div className={styles.profileGrid}>              
              <Field
                label="Phone"
                value={
                  <PhoneCallLink
                    phoneNumber={user.phone_number}
                    mask={maskPhoneNumber}
                  />
                }
              />
              <Field label="Phone Status" value={user.is_phone_verified ? "Verified" : "Unverified"} />
              <Field label="Active" value={user.is_active ? "Yes" : "No"} />
              <Field label="Current Stage" value={user.current_stage || "—"} />
              <Field label="Languages" value={user.languages && user.languages.length > 0 ? user.languages.join(", ") : "—"} />
              <Field label="Departments" value={user.departments && user.departments.length > 0 ? user.departments.join(", ") : "—"} />
              <Field label="Joined" value={user.created_at ? new Date(user.created_at).toLocaleString() : "—"} />
              <Field label="Last Updated" value={user.updated_at ? new Date(user.updated_at).toLocaleString() : "—"} />
              <Field label="UTM Source" value={user.utm_source || "—"} />
              <Field label="UTM Medium" value={user.utm_medium || "—"} />
              <Field label="UTM Campaign" value={user.utm_campaign || "—"} />
              <Field label="UTM ID" value={user.utm_id || "—"} />
              <Field label="UTM Term" value={user.utm_term || "—"} />
              <Field label="UTM Content" value={user.utm_content || "—"} />
            </div>

            {/* Credits */}
            {user.roles?.name?.toLowerCase().trim() === "user" && (
              <div className={styles.detailSection}>
                <span className={styles.sectionTitle}>Credits</span>
                {creditsLoading ? (
                  <TableSkeleton rows={2} columns={2} />
                ) : !userCredits ? (
                  <p className={styles.emptyNote}>No credits assigned yet</p>
                ) : (
                  <div className={styles.profileGrid}>
                    <Field label="Available Credits" value={userCredits.available_credits ?? 0} />
                    <Field label="Total Credits (Lifetime)" value={userCredits.total_credits ?? 0} />
                  </div>
                )}
              </div>
            )}

            {/* Recent Login History */}
            {(() => {
              const rawLogins =
                user?.last_logins ??
                user?.last_login ??
                user?.lastlogins ??
                user?.last_login_at;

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
        )}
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
