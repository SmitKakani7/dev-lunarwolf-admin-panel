"use client";
import React, { useState, useEffect } from "react";
import styles from "../crm.module.scss";
import CloseIcon from "@/icons/closeIcon";
import Button from "@/components/button";
import OutlineButton from "@/components/outlineButton";
import StyledSelect from "@/components/styledSelect";
import { fetchUsersWithRoles } from "@/api/supabaseRoles";

const CloseImg = "/assets/icons/close.svg";

export default function AssignLeadModal({ lead, onClose, onSubmit, isLoading }) {
  const [userOptions, setUserOptions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchUsersWithRoles({ page: 1, limit: 200, permission_name: "crm_leads" })
      .then((res) => {
        const filtered = (res.data || []).filter((u) => {
          const roleName = u.roles?.name?.toLowerCase().trim() || "";
          return roleName === "sales" || roleName === "marketing";
        });
        const opts = filtered.map((u) => ({
          value: u.id,
          label: `${u.first_name} ${u.last_name}`.trim() || u.email,
        }));
        setUserOptions(opts);
        if (lead?.assigned_to) {
          setSelected(opts.find((o) => o.value === lead.assigned_to) || null);
        }
      })
      .catch(() => { })
      .finally(() => setFetching(false));
  }, [lead]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selected) { setError("Please select a user"); return; }
    setError("");
    await onSubmit(selected.value);
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.smallModal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.smallModalHeader}>
          <h2>Assign Lead</h2>
          <div className={styles.closeIcon} onClick={onClose}><CloseIcon color="#fff" /></div>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.smallModalBody}>
            <div className={styles.formField}>
              <label className={styles.fieldLabel}>Assign To *</label>
              <StyledSelect
                options={userOptions}
                value={selected}
                onChange={(opt) => { setSelected(opt); setError(""); }}
                placeholder={fetching ? "Loading users..." : "Select a user..."}
                isDisabled={fetching || isLoading}
              />
              {error && <span className={styles.fieldError}>{error}</span>}
            </div>
          </div>
          <div className={styles.smallModalFooter}>
            <OutlineButton text="Cancel" icon={CloseImg} type="button" onClick={onClose} disabled={isLoading} />
            <Button text="Assign" type="submit" isLoading={isLoading} />
          </div>
        </form>
      </div>
    </div>
  );
}
