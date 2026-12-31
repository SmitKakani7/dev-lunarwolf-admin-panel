"use client";
import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import styles from "../systemUsers.module.scss";
import ModalHeader from "@/components/modalHeader";
import Button from "@/components/button";
import OutlineButton from "@/components/outlineButton";
import StyledSelect from "@/components/styledSelect";
import { fetchAllRoles } from "@/api/supabaseRoles";
import { filterRolesForUser } from "@/utils/roleUtils";

export default function AssignRoleModal({ user, onClose, onSubmit, isLoading }) {
  const authState = useSelector((state) => state.auth);
  const currentUser = authState?.user;
  const currentUserRoleName =
    currentUser?.trader_master_role ||
    currentUser?.role ||
    currentUser?.roles?.name ||
    authState?.allRoles?.[currentUser?.role_id] ||
    "";

  const [roleOptions, setRoleOptions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    fetchAllRoles()
      .then((roles) => {
        const filteredRoles = filterRolesForUser(currentUserRoleName, roles);
        const opts = filteredRoles.map((r) => ({ value: r.id, label: r.name }));
        setRoleOptions(opts);
        if (user?.role_id) {
          setSelected(
            opts.find((o) => o.value === user.role_id) ||
              (opts.length === 1 ? opts[0] : null)
          );
        } else if (opts.length === 1) {
          setSelected(opts[0]);
        }
      })
      .catch(() => {})
      .finally(() => setFetching(false));
  }, [user, currentUserRoleName]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selected) {
      setError("Please select a role");
      return;
    }
    setError("");
    await onSubmit(selected.value);
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.statusModal} onClick={(e) => e.stopPropagation()}>
        <ModalHeader title="Assign Role" onClose={onClose} />

        <div className={styles.statusModalUser}>
          <div className={styles.statusModalAvatar}>
            {(user?.first_name?.[0] || "U").toUpperCase()}
          </div>
          <div>
            <p className={styles.statusModalName}>
              {user?.first_name} {user?.last_name}
            </p>
            <p className={styles.statusModalEmail}>{user?.email}</p>
          </div>
        </div>

        <form className={styles.statusModalBody} onSubmit={handleSubmit}>
          <span className={styles.statusModalLabel}>Select Role</span>
          <StyledSelect
            options={roleOptions}
            value={selected}
            onChange={(opt) => {
              setSelected(opt);
              setError("");
            }}
            placeholder={fetching ? "Loading roles..." : "Choose a role..."}
            isDisabled={fetching || isLoading}
          />
          {error && <span className={styles.statusModalError}>{error}</span>}

          <div className={styles.statusModalActions}>
            <OutlineButton text="Cancel" onClick={onClose} disabled={isLoading} />
            <Button text="Assign Role" type="submit" isLoading={isLoading} />
          </div>
        </form>
      </div>
    </div>
  );
}
