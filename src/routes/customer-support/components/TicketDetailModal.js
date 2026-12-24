"use client";
import React, { useState } from "react";
import { X } from "lucide-react";
import Button from "@/components/button";
import styles from "../tickets.module.scss";

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return "—";
  }
}

export default function TicketDetailModal({
  ticket,
  statuses = [],
  canUpdate = false,
  onClose,
  onSubmit,
  isLoading,
}) {
  const [status, setStatus] = useState(ticket?.status || "OPEN");
  const [adminNotes, setAdminNotes] = useState(ticket?.admin_notes || "");
  const [imageFile, setImageFile] = useState(null);

  const isClosed = String(ticket?.status || "").toUpperCase() === "CLOSED";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canUpdate) return;
    await onSubmit({
      status: isClosed ? ticket.status : status,
      admin_notes: adminNotes,
      image: imageFile || undefined,
    });
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2>{ticket?.ticket_id || "Ticket details"}</h2>
          <button className={styles.closeBtn} onClick={onClose} type="button" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className={styles.modalBody}>
            <div className={styles.detailGrid}>
              <div className={styles.detailItem}>
                <span>Name</span>
                <strong>{ticket?.name || "—"}</strong>
              </div>
              <div className={styles.detailItem}>
                <span>Email</span>
                <strong>{ticket?.email || "—"}</strong>
              </div>
              <div className={styles.detailItem}>
                <span>Contact</span>
                <strong>{ticket?.contact_no || "—"}</strong>
              </div>
              <div className={styles.detailItem}>
                <span>Assigned to</span>
                <strong>{ticket?.assigned_to_name || "Unassigned"}</strong>
              </div>
              <div className={styles.detailItem}>
                <span>Created</span>
                <strong>{formatDate(ticket?.created_at)}</strong>
              </div>
              <div className={styles.detailItem}>
                <span>Accepted</span>
                <strong>{formatDate(ticket?.accepted_at)}</strong>
              </div>
              <div className={`${styles.detailItem} ${styles.fullWidth}`}>
                <span>Description</span>
                <strong>{ticket?.description || "—"}</strong>
              </div>
            </div>

            {ticket?.image_url && (
              <div className={styles.attachment}>
                <span className={styles.fieldLabel}>Attachment</span>
                <img src={ticket.image_url} alt="Ticket attachment" />
                <a href={ticket.image_url} target="_blank" rel="noreferrer">
                  Open original
                </a>
              </div>
            )}

            {canUpdate && (
              <>
                <div>
                  <div className={styles.statusLabelRow}>
                    <label className={styles.fieldLabel} style={{ marginBottom: 0 }}>Status</label>
                    {isClosed && (
                      <span className={styles.lockedHint}>
                        Closed ticket (Status locked)
                      </span>
                    )}
                  </div>
                  <select
                    className={styles.sel}
                    style={{ width: "100%" }}
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    disabled={isLoading || isClosed}
                    title={isClosed ? "Status cannot be changed for closed tickets" : undefined}
                  >
                    {statuses.map((s) => (
                      <option key={s.name} value={s.name}>
                        {s.label || s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={styles.fieldLabel}>Internal notes</label>
                  <textarea
                    className={styles.textarea}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Internal staff notes (not shown as employee identity to the customer)"
                    disabled={isLoading}
                  />
                </div>
                <div>
                  <label className={styles.fieldLabel}>Replace attachment (optional)</label>
                  <input
                    className={styles.fileInput}
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    disabled={isLoading}
                  />
                </div>
              </>
            )}
          </div>
          <div className={styles.modalFooter}>
            <button type="button" className={`${styles.btn} ${styles.ghost}`} onClick={onClose} disabled={isLoading}>
              Close
            </button>
            {canUpdate && (
              <Button text="Save changes" type="submit" isLoading={isLoading} disabled={isLoading} />
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
