"use client";
import React, { useState } from "react";
import styles from "../crm.module.scss";
import CloseIcon from "@/icons/closeIcon";
import TableSkeleton from "@/components/tableSkeleton";
import MeetingFormModal from "./MeetingFormModal";
import MomFormModal from "./MomFormModal";
import FollowUpFormModal from "./FollowUpFormModal";
import UpdateLeadStatusModal, { LEAD_STATUSES } from "./UpdateLeadStatusModal";
import AssignLeadModal from "./AssignLeadModal";

// ── Field helper ──────────────────────────────────────────────────────────────
function Field({ label, value }) {
  return (
    <div className={styles.infoField}>
      <span className={styles.infoLabel}>{label}</span>
      <span className={styles.infoValue}>{value || "—"}</span>
    </div>
  );
}

// ── Main modal ────────────────────────────────────────────────────────────────
export default function LeadDetailModal({
  data, loading, onClose,
  onAddMeeting, onSaveMom, onAddFollowUp, onUpdateStatus, onAssign,
  meetingLoading, momLoading, followUpLoading, statusLoading, assignLoading,
  statusOptions = LEAD_STATUSES,
  canAssignLead = false,
}) {
  const [meetingOpen, setMeetingOpen] = useState(false);
  const [momTarget, setMomTarget] = useState(null);
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignedName, setAssignedName] = useState(null);

  const lead = data?.lead;
  const activities = data?.activities || [];
  const meetings = data?.meetings || [];
  const followUps = data?.follow_ups || [];

  const statusLabel = statusOptions.find((s) => s.value === lead?.status)?.label || lead?.status;

  // Resolve assigned_to UUID → name
  React.useEffect(() => {
    if (!lead?.assigned_to) { setAssignedName(null); return; }
    import("@/api/supabaseRoles").then(({ fetchUsersWithRoles }) => {
      fetchUsersWithRoles({ page: 1, limit: 500 })
        .then((res) => {
          const match = (res.data || []).find((u) => u.id === lead.assigned_to);
          setAssignedName(
            match
              ? `${match.first_name} ${match.last_name}`.trim() || match.email
              : lead.assigned_to
          );
        })
        .catch(() => setAssignedName(lead.assigned_to));
    });
  }, [lead?.assigned_to]);

  return (
    <>
      <div className={styles.modalOverlay} onClick={onClose}>
        <div className={styles.detailModal} onClick={(e) => e.stopPropagation()}>

          {/* Header */}
          <div className={styles.detailHeader}>
            <h2>Lead Details</h2>
            <div className={styles.closeIcon} onClick={onClose}><CloseIcon color="#fff" /></div>
          </div>

          {loading ? (
            <div style={{ padding: 24 }}><TableSkeleton rows={6} columns={3} /></div>
          ) : !lead ? (
            <div style={{ padding: 24, textAlign: "center", color: "var(--text-muted)" }}>Lead not found</div>
          ) : (
            <div className={styles.detailBody}>

              {/* Summary */}
              <div className={styles.leadSummary}>
                <div className={styles.avatarLg}>{(lead.name?.[0] || "L").toUpperCase()}</div>
                <div className={styles.summaryInfo}>
                  <h3>{lead.name}</h3>
                  <p>{lead.email || lead.phone_number}</p>
                </div>
                <div className={styles.summaryActions}>
                  <button className={styles.sectionAddBtn} type="button" onClick={() => setStatusOpen(true)}>
                    Update Status
                  </button>
                  {canAssignLead && (
                    <button className={styles.sectionAddBtn} type="button" onClick={() => setAssignOpen(true)}>
                      Assign
                    </button>
                  )}
                </div>
              </div>

              {/* Info grid */}
              <div className={styles.infoGrid}>
                {lead.phone_number && <Field label="Phone" value={lead.phone_number} />}
                {lead.source && <Field label="Source" value={lead.source} />}
                {lead.project && <Field label="Project" value={lead.project} />}
                <Field label="Status" value={statusLabel} />
                {assignedName && <Field label="Assigned To" value={assignedName} />}
                <Field label="Created" value={lead.created_at ? new Date(lead.created_at).toLocaleString() : "—"} />
                {lead.description && (
                  <div className={styles.infoField} style={{ gridColumn: "1 / -1" }}>
                    <span className={styles.infoLabel}>Description</span>
                    <span className={styles.infoValue}>{lead.description}</span>
                  </div>
                )}
              </div>

              {/* Meetings */}
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <span className={styles.sectionTitle}>Meetings ({meetings.length})</span>
                  <button className={styles.sectionAddBtn} type="button" onClick={() => setMeetingOpen(true)}>+ Schedule</button>
                </div>
                {meetings.length === 0
                  ? <div className={styles.emptyCard}>No meetings yet</div>
                  : meetings.map((m) => (
                    <div key={m.id} className={styles.card}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span className={styles.cardTitle}>{m.title}</span>
                        <span className={`${styles.meetingStatus} ${styles[m.status]}`}>{m.status}</span>
                      </div>
                      <span className={styles.cardMeta}>{new Date(m.scheduled_at).toLocaleString()}</span>
                      {m.mom && <p className={styles.cardDesc}><strong>MoM:</strong> {m.mom}</p>}
                      {m.status !== "COMPLETED" && (
                        <div className={styles.cardActions}>
                          <button className={styles.momBtn} type="button" onClick={() => setMomTarget(m)}>
                            {m.mom ? "Edit MoM" : "Add MoM"}
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                }
              </div>

              {/* Follow-ups */}
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <span className={styles.sectionTitle}>Follow-ups ({followUps.length})</span>
                  <button className={styles.sectionAddBtn} type="button" onClick={() => setFollowUpOpen(true)}>+ Add</button>
                </div>
                {followUps.length === 0
                  ? <div className={styles.emptyCard}>No follow-ups yet</div>
                  : followUps.map((f) => (
                    <div key={f.id} className={styles.card}>
                      <span className={styles.cardMeta}>Reminder: {new Date(f.reminder_at).toLocaleString()}</span>
                      {f.note && <p className={styles.cardDesc}>{f.note}</p>}
                      <span className={styles.cardMeta}>{f.is_notified ? "✓ Notified" : "Pending"}</span>
                    </div>
                  ))
                }
              </div>

              {/* Activities */}
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <span className={styles.sectionTitle}>Activity Log ({activities.length})</span>
                </div>
                {activities.length === 0
                  ? <div className={styles.emptyCard}>No activity yet</div>
                  : activities.map((a) => (
                    <div key={a.id} className={styles.card}>
                      <span className={styles.cardTitle}>{a.activity_type?.replace(/_/g, " ")}</span>
                      <p className={styles.cardDesc}>{a.description}</p>
                      <span className={styles.cardMeta}>{new Date(a.created_at).toLocaleString()}</span>
                    </div>
                  ))
                }
              </div>

            </div>
          )}
        </div>
      </div>

      {meetingOpen && (
        <MeetingFormModal
          lead={lead}
          onSubmit={onAddMeeting}
          onClose={() => setMeetingOpen(false)}
          isLoading={meetingLoading}
        />
      )}

      {momTarget && (
        <MomFormModal
          meeting={momTarget}
          onSubmit={onSaveMom}
          onClose={() => setMomTarget(null)}
          isLoading={momLoading}
        />
      )}

      {followUpOpen && (
        <FollowUpFormModal
          lead={lead}
          onSubmit={onAddFollowUp}
          onClose={() => setFollowUpOpen(false)}
          isLoading={followUpLoading}
        />
      )}

      {statusOpen && (
        <UpdateLeadStatusModal
          lead={lead}
          onSubmit={async (status) => { await onUpdateStatus(lead.id, status); setStatusOpen(false); }}
          onClose={() => setStatusOpen(false)}
          isLoading={statusLoading}
          statusOptions={statusOptions}
        />
      )}

      {assignOpen && (
        <AssignLeadModal
          lead={lead}
          onSubmit={async (userId) => { await onAssign(lead.id, userId); setAssignOpen(false); }}
          onClose={() => setAssignOpen(false)}
          isLoading={assignLoading}
        />
      )}
    </>
  );
}
