"use client";
import React, { useState, useEffect } from "react";
import styles from "../roleManagement.module.scss";
import ModalHeader from "@/components/modalHeader";
import Button from "@/components/button";
import OutlineButton from "@/components/outlineButton";
import Input from "@/components/input";
import Textarea from "@/components/textarea";
import { fetchAllPermissions } from "@/api/supabaseRoles";
import { cleanFormData } from "@/utils/validation";
import { getPermissionModule, getPermissionLabel } from "@/config/permissions";


export default function RoleFormModal({ role, onClose, onSubmit, isLoading }) {
  const isEdit = !!role;

  const [name, setName] = useState(role?.name || "");
  const [description, setDescription] = useState(role?.description || "");
  const [allPermissions, setAllPermissions] = useState([]);
  const [selected, setSelected] = useState([]);
  const [permLoading, setPermLoading] = useState(true);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setName(role?.name || "");
    setDescription(role?.description || "");
    setErrors({});
    const existing = role?.permissions || [];
    setSelected(existing.map((p) => (typeof p === "string" ? p : p.id)));
  }, [role]);

  useEffect(() => {
    fetchAllPermissions()
      .then(setAllPermissions)
      .catch(() => { })
      .finally(() => setPermLoading(false));
  }, []);

  const tree = React.useMemo(() => {
    const modulesMap = {
      dashboard: { name: "dashboard", label: "Dashboard Module", description: "Access to the main Dashboard page and views", children: [] },
      user: { name: "user", label: "User Management Module", description: "Access to User list page and view users", children: [] },
      crm: { name: "crm", label: "CRM Module", description: "Access to CRM dashboards and leads list", children: [] },
      hrms: { name: "hrms", label: "HRMS Module", description: "Access to employee attendance, leaves, and salary", children: [] },
      history: { name: "history", label: "History Log Module", description: "Access to activity logs and history data", children: [] },
      referrals: { name: "referrals", label: "Referrals Module", description: "Access to viewing and searching user referrals", children: [] },
      support_tickets: { name: "support_tickets", label: "Customer Support", description: "Access to customer support ticket queue and management", children: [] },
      setting: { name: "setting", label: "Settings Module", description: "Access to core Settings (credits, lookups, projects)", children: [] },
      other: { name: "other", label: "Other Permissions", description: "Custom and platform-specific permissions", children: [] },
    };

    allPermissions.forEach((p) => {
      const mod = getPermissionModule(p.name);
      if (!modulesMap[mod.name]) {
        modulesMap[mod.name] = {
          name: mod.name,
          label: mod.label || mod.name,
          description: mod.description || "",
          children: [],
        };
      }
      const isParent = p.name.toLowerCase().trim() === mod.name;
      
      if (isParent) {
        modulesMap[mod.name].id = p.id;
        modulesMap[mod.name].description = p.description || modulesMap[mod.name].description;
      } else {
        if (mod.name === "expenses" || mod.name === "newsletter" || mod.name === "referrals") {
          return;
        }
        modulesMap[mod.name].children.push({
          id: p.id,
          name: p.name,
          label: getPermissionLabel(p.name),
          description: p.description,
        });
      }
    });

    return Object.values(modulesMap)
      .filter((m) => m.id || m.children.length > 0)
      .map((m) => {
        m.children.sort((a, b) => (a.label || a.name).localeCompare(b.label || b.name));
        return m;
      });
  }, [allPermissions]);

  const togglePermission = (id, isParent = false, childrenIds = []) => {
    if (!id) return;
    setSelected((prev) => {
      const isChecked = prev.includes(id);
      const adminDashPerm = allPermissions.find(p => p.name === "view_admin_dashboard");
      const salesDashPerm = allPermissions.find(p => p.name === "view_sales_dashboard");
      const empDashPerm = allPermissions.find(p => p.name === "view_employee_dashboard");
      const dashboardParent = allPermissions.find(p => p.name === "dashboard");

      let next = isChecked
        ? prev.filter((x) => x !== id)
        : [...prev, id];

      if (isParent) {
        if (isChecked) {
          return next.filter((x) => x !== id && !childrenIds.includes(x));
        } else {
          if (id === dashboardParent?.id) {
            // Check only admin dashboard by default to avoid checking all exclusive views
            const toAdd = childrenIds.filter((cid) => cid && cid === adminDashPerm?.id && !prev.includes(cid));
            return [...next.filter(x => x !== salesDashPerm?.id && x !== empDashPerm?.id), ...toAdd];
          } else {
            const toAdd = childrenIds.filter((cid) => cid && !prev.includes(cid));
            return [...next, ...toAdd];
          }
        }
      } else {
        if (isChecked) {
          // If we uncheck a child, check if any other children under the same parent are checked
          const parentItem = tree.find((p) => p.children.some((c) => c.id === id));
          if (parentItem) {
            const hasCheckedSibling = parentItem.children.some(c => c.id !== id && next.includes(c.id));
            if (!hasCheckedSibling && parentItem.id) {
              next = next.filter(x => x !== parentItem.id);
            }
          }
        } else {
          // Exclusivity for dashboard views
          if (id === adminDashPerm?.id) {
            next = next.filter(x => x !== salesDashPerm?.id && x !== empDashPerm?.id);
          } else if (id === salesDashPerm?.id) {
            next = next.filter(x => x !== adminDashPerm?.id && x !== empDashPerm?.id);
          } else if (id === empDashPerm?.id) {
            next = next.filter(x => x !== adminDashPerm?.id && x !== salesDashPerm?.id);
          }

          const parentItem = tree.find((p) => p.children.some((c) => c.id === id));
          if (parentItem && parentItem.id && !next.includes(parentItem.id)) {
            next.push(parentItem.id);
          }
        }
      }
      return next;
    });
  };

  const toggleAll = () => {
    const allIds = allPermissions.map((p) => p.id).filter(Boolean);
    setSelected(
      selected.length === allIds.length ? [] : allIds
    );
  };

  const validate = () => {
    const errs = {};
    if (!name.trim()) errs.name = "Role name is required";
    else if (name.trim().length < 2) errs.name = "Role name must be at least 2 characters";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    const permObjects = allPermissions
      .filter((p) => selected.includes(p.id))
      .map((p) => ({ id: p.id, name: p.name, description: p.description || null }));
    const cleaned = cleanFormData({ name, description });
    await onSubmit({ ...cleaned, permissions: permObjects });
  };

  const roleIcon = (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.wideFormModal} onClick={(e) => e.stopPropagation()}>

        <ModalHeader title={isEdit ? "Edit Role" : "Add Role"} onClose={onClose} icon={roleIcon} />

        <form onSubmit={handleSubmit} className={styles.roleForm}>
          <div className={styles.roleFormBody}>
            <div className={styles.formField}>
              <Input
                label="Role Name *"
                placeholder="e.g. Admin, Moderator, Viewer"
                value={name}
                onChange={(e) => setName(e.target.value.trimStart())}
                error={errors.name}
                maxLength={50}
              />
            </div>

            <div className={styles.formField}>
              <Textarea
                label="Description (optional)"
                placeholder="Describe what this role can do..."
                value={description}
                onChange={(e) => setDescription(e.target.value.trimStart())}
                rows={2}
                maxLength={200}
              />
            </div>

            <div className={styles.permSection}>
              <div className={styles.permHeader}>
                <span className={styles.permTitle}>
                  Permissions
                  {selected.length > 0 && (
                    <span className={styles.permCountBadge}>{selected.length}</span>
                  )}
                </span>
                {!permLoading && allPermissions.length > 0 && (
                  <button type="button" className={styles.selectAllBtn} onClick={toggleAll}>
                    {selected.length === allPermissions.length ? "Deselect All" : "Select All"}
                  </button>
                )}
              </div>

              {permLoading ? (
                <p className={styles.permLoading}>Loading permissions...</p>
              ) : allPermissions.length === 0 ? (
                <p className={styles.permEmpty}>
                  No permissions found. Add rows to the permissions table first.
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  {tree.map((parent) => {
                    const childrenIds = parent.children.map((c) => c.id).filter(Boolean);
                    const isParentChecked = parent.id ? selected.includes(parent.id) : false;
                    return (
                      <div key={parent.name} style={{ display: "flex", flexDirection: "column" }}>
                        <label
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "10px",
                            cursor: parent.id ? "pointer" : "not-allowed",
                            padding: "8px 12px",
                            background: isParentChecked ? "rgba(11, 86, 219, 0.04)" : "#f8fafc",
                            border: "1px solid #e2e8f0",
                            transition: "all 0.2s",
                            opacity: parent.id ? 1 : 0.6
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isParentChecked}
                            disabled={!parent.id}
                            onChange={() => togglePermission(parent.id, true, childrenIds)}
                            style={{ marginTop: "3px", width: "15px", height: "15px", accentColor: "var(--primary)", cursor: parent.id ? "pointer" : "not-allowed" }}
                          />
                          <div>
                            <span style={{ display: "block", fontSize: "13px", fontWeight: "700", color: "#1a1a1a", textTransform: "none", letterSpacing: "0.3px" }}>
                              {parent.label || getPermissionLabel(parent.name)}
                            </span>
                            {parent.description && (
                              <span style={{ display: "block", fontSize: "11.5px", color: "#64748b", marginTop: "2px" }}>
                                {parent.description}
                              </span>
                            )}
                          </div>
                        </label>
                        {parent.children.length > 0 && (
                          <div
                            style={{
                              paddingLeft: "28px",
                              borderLeft: "1px dashed #cbd5e1",
                              marginLeft: "19px",
                              marginTop: "8px",
                              display: "flex",
                              flexDirection: "column",
                              gap: "8px"
                            }}
                          >
                            {parent.children.map((child) => {
                              const isChildChecked = child.id ? selected.includes(child.id) : false;
                              return (
                                <label
                                  key={child.name}
                                  style={{
                                    display: "flex",
                                    alignItems: "flex-start",
                                    gap: "10px",
                                    cursor: child.id ? "pointer" : "not-allowed",
                                    padding: "6px 10px",
                                    background: isChildChecked ? "rgba(11, 86, 219, 0.02)" : "transparent",
                                    transition: "all 0.2s",
                                    opacity: child.id ? 1 : 0.6
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChildChecked}
                                    disabled={!child.id}
                                    onChange={() => togglePermission(child.id, false)}
                                    style={{ marginTop: "3px", width: "15px", height: "15px", accentColor: "var(--primary)", cursor: child.id ? "pointer" : "not-allowed" }}
                                  />
                                  <div>
                                    <span style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155" }}>
                                      {child.label || getPermissionLabel(child.name)}
                                    </span>
                                    {child.description && (
                                      <span style={{ display: "block", fontSize: "11.5px", color: "#64748b", marginTop: "1px" }}>
                                        {child.description}
                                      </span>
                                    )}
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className={styles.roleFormFooter}>
            <OutlineButton type="button" onClick={onClose} disabled={isLoading}>
              Cancel
            </OutlineButton>
            <Button type="submit" isLoading={isLoading}>
              {isEdit ? "Save Changes" : "Create Role"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
