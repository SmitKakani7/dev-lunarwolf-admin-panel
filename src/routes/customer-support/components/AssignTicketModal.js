"use client";
import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import Button from "@/components/button";
import StyledSelect from "@/components/styledSelect";
import styles from "../tickets.module.scss";

export default function AssignTicketModal({ ticket, onClose, onSubmit, isLoading }) {
  const [userOptions, setUserOptions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [adminNotes, setAdminNotes] = useState(ticket?.admin_notes || "");
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase
      .from("users")
      .select("id, first_name, last_name, email, roles!users_role_id_fkey(id, name)")
      .order("first_name", { ascending: true })
      .limit(1000)
      .then(({ data, error: fetchErr }) => {
        if (!fetchErr && data) {
          const opts = data
            .filter((u) => {
              const roleName = (u.roles?.name || "").toLowerCase().trim();
              const normalized = roleName.replace(/[\s_-]+/g, "");
              return normalized !== "user";
            })
            .map((u) => {
              const userName = `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email;
              const roleName = u.roles?.name || "";
              return {
                value: u.id,
                label: roleName ? `${userName} (${roleName})` : userName,
                name: userName,
              };
            });
          setUserOptions(opts);
          if (ticket?.assigned_to) {
            setSelected(opts.find((o) => o.value === ticket.assigned_to) || null);
          }
        }
      })
      .finally(() => setFetching(false));
  }, [ticket]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selected) {
      setError("Please select an employee");
      return;
    }
    setError("");
    await onSubmit({
      employeeId: selected.value,
      employeeName: selected.name,
      adminNotes: adminNotes.trim(),
    });
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
        <div className={styles.modalHeader}>
          <h2>Assign {ticket?.ticket_id || "Ticket"}</h2>
          <button className={styles.closeBtn} onClick={onClose} type="button" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className={styles.modalBody}>
            <div>
              <label className={styles.fieldLabel}>Assign To *</label>
              <StyledSelect
                size="small"
                options={userOptions}
                value={selected}
                onChange={(opt) => {
                  setSelected(opt);
                  setError("");
                }}
                placeholder={fetching ? "Loading employees..." : "Select an employee..."}
                isDisabled={fetching || isLoading}
              />
              {error && <span className={styles.fieldError}>{error}</span>}
            </div>
            <div>
              <label className={styles.fieldLabel}>Internal notes (optional)</label>
              <textarea
                className={styles.textarea}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Assignment notes for the team"
                disabled={isLoading}
              />
            </div>
          </div>
          <div className={styles.modalFooter}>
            <button type="button" className={`${styles.btn} ${styles.ghost}`} onClick={onClose} disabled={isLoading}>
              Cancel
            </button>
            <Button text="Assign Ticket" type="submit" isLoading={isLoading} disabled={isLoading} />
          </div>
        </form>
      </div>
    </div>
  );
}
