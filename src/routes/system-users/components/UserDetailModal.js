"use client";
import React from "react";
import styles from "../systemUsers.module.scss";
import ModalHeader from "@/components/modalHeader";
import TableSkeleton from "@/components/tableSkeleton";
import NoDataFound from "@/components/noDataFound";
import PhoneCallLink from "@/components/PhoneCallLink";

export default function UserDetailModal({
  user,
  userCredits,
  creditsLoading,
  onClose,
  loading,
  numberMaskingActive = true,
}) {
  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.detailModal} onClick={(e) => e.stopPropagation()}>
        <ModalHeader title="User Details" onClose={onClose} />

        {loading ? (
          <div className={styles.modalBody}>
            <TableSkeleton rows={6} columns={3} />
          </div>
        ) : !user ? (
          <div className={styles.modalBody}>
            <NoDataFound message="User not found" description="" />
          </div>
        ) : (
          <div className={styles.modalBody}>
            <div className={styles.userSummary}>
              <div className={styles.avatarLg}>
                {(user.first_name?.[0] || "U").toUpperCase()}
              </div>
              <div className={styles.summaryInfo}>
                <h3>
                  {user.first_name} {user.last_name}
                </h3>
                <p>{user.email}</p>
                <div className={styles.summaryBadges}>
                  <span
                    className={`${styles.approvalBadge} ${styles[user.approval_status] || ""}`}
                  >
                    {user.approval_status || "—"}
                  </span>
                  <span
                    className={`${styles.statusBadge} ${
                      user.is_active ? styles.active : styles.inactive
                    }`}
                  >
                    <span className={styles.dot} />
                    {user.is_active ? "Active" : "Inactive"}
                  </span>
                  {user.is_email_verified && (
                    <span className={styles.verifiedBadge}>✓ Verified</span>
                  )}
                </div>
              </div>
            </div>

            <div className={styles.profileGrid}>
              <Field
                label="Phone"
                value={
                  <PhoneCallLink
                    phoneNumber={user.phone_number}
                    mask={numberMaskingActive}
                  />
                }
              />
              <Field label="Role" value={user.roles?.name || "—"} />
              <Field label="Active" value={user.is_active ? "Yes" : "No"} />
              <Field
                label="Languages"
                value={
                  user.languages && user.languages.length > 0
                    ? user.languages.join(", ")
                    : "—"
                }
              />
              <Field
                label="Departments"
                value={
                  user.departments && user.departments.length > 0
                    ? user.departments.join(", ")
                    : "—"
                }
              />
              <Field
                label="Joined"
                value={user.created_at ? new Date(user.created_at).toLocaleString() : "—"}
              />
              <Field
                label="Last Updated"
                value={user.updated_at ? new Date(user.updated_at).toLocaleString() : "—"}
              />
            </div>

            {user.roles?.name?.toLowerCase().trim() === "user" && (
              <div className={styles.detailSection}>
                <span className={styles.sectionTitle}>Credits</span>
                {creditsLoading ? (
                  <TableSkeleton rows={2} columns={2} />
                ) : !userCredits ? (
                  <p className={styles.emptyNote}>No credits assigned yet</p>
                ) : (
                  <div className={styles.profileGrid}>
                    <Field
                      label="Available Credits"
                      value={userCredits.available_credits ?? 0}
                    />
                    <Field
                      label="Total Credits (Lifetime)"
                      value={userCredits.total_credits ?? 0}
                    />
                  </div>
                )}
              </div>
            )}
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
