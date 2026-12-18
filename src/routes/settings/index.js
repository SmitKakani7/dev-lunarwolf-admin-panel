"use client";

import React, { useMemo, useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useSelector } from "react-redux";
import styles from "./settings.module.scss";
import { getSettings, updateSettings } from "@/api/settings";
import Input from "@/components/input";
import Button from "@/components/button";
import { toast } from "sonner";
import {
  fetchLookupItems,
  createLookupItem,
  updateLookupItem,
  deleteLookupItem,
} from "@/api/supabaseLookups";
import {
  getLanguages,
  createLanguage,
  updateLanguage,
  deleteLanguage,
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from "@/api/crm";
import {
  fetchRolesFromSupabase,
  createRole,
  updateRole,
  deleteRoleFromSupabase,
  fetchPermissionsApi,
  assignPermissionsToRole,
} from "@/api/supabaseRoles";
import { useHeaderContent } from "@/hooks/useHeaderContent";
import { getPermissionModule, getPermissionLabel } from "@/config/permissions";
import DeleteModal from "@/components/deleteModal";
import PagePagination from "@/components/pagePagination";
import { getReferrals } from "@/api/referrals";
import { fetchUsersForSelect } from "@/api/supabaseUsers";
import StyledSelect from "@/components/styledSelect";
import {
  getAllDashboardTabsAdmin,
  toggleDashboardTabVisibility,
  addDashboardTab,
} from "@/api/dashboardTabs";
import MaintenanceSetting from "./MaintenanceSetting";
import SocialLinksSetting from "./SocialLinksSetting";
import WebsiteUpdatesSetting from "./WebsiteUpdatesSetting";
import TelegramSetting from "./TelegramSetting";

const LOOKUP_CONFIG = {
  projects: {
    table: "projects",
    title: "Projects",
    description: "Manage available projects used in CRM lead forms and filters.",
    placeholder: "e.g. AlgoMatic BOT",
    singular: "Project",
  },
  sources: {
    table: "lead_sources",
    title: "Lead Sources",
    description: "Manage lead source options used while creating and filtering leads.",
    placeholder: "e.g. WhatsApp",
    singular: "Source",
  },
  statuses: {
    table: "lead_statuses",
    title: "Lead Status",
    description: "Manage lead status options used across CRM workflow.",
    placeholder: "e.g. In Closing",
    singular: "Status",
  },
  languages: {
    title: "Languages",
    description: "Manage CRM languages using backend REST APIs.",
    placeholder: "e.g. English",
    singular: "Language",
  },
  departments: {
    title: "Departments",
    description: "Manage CRM departments using backend REST APIs.",
    placeholder: "e.g. Sales",
    singular: "Department",
  },
};

const ITEMS_PER_PAGE = 10;

// ── Reusable Table Skeleton Loader ───────────────────────────────────────────
function TableSkeleton({ cols = 3, rows = 5 }) {
  return (
    <div className={styles.lookupTableWrap}>
      <table className={styles.lookupTable}>
        <thead>
          <tr>
            {Array.from({ length: cols }).map((_, i) => (
              <th key={i}>
                <div className={styles.skeletonBlock} style={{ height: 12, width: i === 0 ? 30 : "60%" }} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, rIdx) => (
            <tr key={rIdx}>
              {Array.from({ length: cols }).map((_, cIdx) => (
                <td key={cIdx}>
                  <div className={styles.skeletonBlock} style={{ height: 14, width: cIdx === 0 ? 20 : cIdx === cols - 1 ? 80 : "80%" }} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Lookup add/edit modal ─────────────────────────────────────────────────────
function LookupFormModal({ meta, item, onClose, onSave, saving }) {
  const [label, setLabel] = useState(item?.label || "");
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!label.trim()) { toast.error("Label is required."); return; }
    onSave(label.trim(), item?.id);
  };
  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.formModal} onClick={(e) => e.stopPropagation()}>
        <h3>{item ? `Edit ${meta.singular}` : `Add ${meta.singular}`}</h3>
        <form onSubmit={handleSubmit}>
          <Input label="Label *" placeholder={meta.placeholder} value={label}
            onChange={(e) => setLabel(e.target.value.trimStart())} autoFocus maxLength={50} />
          <div className={styles.modalActions}>
            <button type="button" className={styles.rowBtnGhost} onClick={onClose} disabled={saving}>Cancel</button>
            <Button type="submit" text={item ? "Save Changes" : `Add ${meta.singular}`} isLoading={saving} disabled={saving} />
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Role add/edit modal ───────────────────────────────────────────────────────
function RoleFormModal({ role, onClose, onSave, saving }) {
  const [name, setName] = useState(role?.name || "");
  const [desc, setDesc] = useState(role?.description || "");
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) { toast.error("Role name is required."); return; }
    onSave({ name: name.trim(), description: desc.trim() || null }, role?.id);
  };
  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.formModal} onClick={(e) => e.stopPropagation()}>
        <h3>{role ? "Edit Role" : "Add Role"}</h3>
        <form onSubmit={handleSubmit}>
          <div className={styles.modalFormFields}>
            <Input label="Role Name *" placeholder="e.g. Support Agent" value={name}
              onChange={(e) => setName(e.target.value.trimStart())} autoFocus maxLength={50} />
            <Input label="Description (optional)" placeholder="Brief description..." value={desc}
              onChange={(e) => setDesc(e.target.value.trimStart())} maxLength={200} />
          </div>
          <div className={styles.modalActions}>
            <button type="button" className={styles.rowBtnGhost} onClick={onClose} disabled={saving}>Cancel</button>
            <Button type="submit" text={role ? "Save Changes" : "Add Role"} isLoading={saving} disabled={saving} />
          </div>
        </form>
      </div>
    </div>
  );
}



// ── Role Permissions assignment modal ─────────────────────────────────────────
// ── Role Permissions assignment modal ─────────────────────────────────────────
function RolePermissionsModal({ role, allPermissions, onClose, onSave, saving }) {
  // role.permissions is array of permission IDs (strings) stored in roles.permissions jsonb
  const currentIds = useMemo(() => {
    if (!role?.permissions) return new Set();
    return new Set(role.permissions.map((p) => (typeof p === "string" ? p : p?.id)).filter(Boolean));
  }, [role]);

  const [selected, setSelected] = useState(currentIds);

  const tree = useMemo(() => {
    const modulesMap = {
      dashboard: { name: "dashboard", label: "Dashboard Module", description: "Access to the main Dashboard page and views", children: [] },
      user: { name: "user", label: "User Management Module", description: "Access to User list page and view users", children: [] },
      crm: { name: "crm", label: "CRM Module", description: "Access to CRM dashboards and leads list", children: [] },
      hrms: { name: "hrms", label: "HRMS Module", description: "Access to employee attendance, leaves, and salary", children: [] },
      expenses: { name: "expenses", label: "Expenses Module", description: "Access to employee and company expenses", children: [] },
      newsletter: { name: "newsletter", label: "Newsletter Module", description: "Access to manage newsletter subscribers", children: [] },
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

  const toggle = (id, isParent, childrenIds = []) => {
    if (!id) return;
    setSelected((prev) => {
      const next = new Set(prev);
      const adminDashPerm = allPermissions.find(p => p.name === "view_admin_dashboard");
      const salesDashPerm = allPermissions.find(p => p.name === "view_sales_dashboard");
      const empDashPerm = allPermissions.find(p => p.name === "view_employee_dashboard");
      const dashboardParent = allPermissions.find(p => p.name === "dashboard");

      if (isParent) {
        if (next.has(id)) {
          next.delete(id);
          childrenIds.forEach((childId) => { if (childId) next.delete(childId); });
        } else {
          next.add(id);
          if (id === dashboardParent?.id) {
            // Check only admin dashboard by default to avoid checking all exclusive views
            if (adminDashPerm?.id) next.add(adminDashPerm.id);
            if (salesDashPerm?.id) next.delete(salesDashPerm.id);
            if (empDashPerm?.id) next.delete(empDashPerm.id);
          } else {
            childrenIds.forEach((childId) => { if (childId) next.add(childId); });
          }
        }
      } else {
        if (next.has(id)) {
          next.delete(id);
          // If we uncheck a child, check if any other children under the same parent are checked
          const parentItem = tree.find((p) => p.children.some((c) => c.id === id));
          if (parentItem) {
            const hasCheckedSibling = parentItem.children.some(c => c.id !== id && next.has(c.id));
            if (!hasCheckedSibling && parentItem.id) {
              next.delete(parentItem.id);
            }
          }
        } else {
          // Exclusivity for dashboard views
          if (id === adminDashPerm?.id) {
            if (salesDashPerm?.id) next.delete(salesDashPerm.id);
            if (empDashPerm?.id) next.delete(empDashPerm.id);
          } else if (id === salesDashPerm?.id) {
            if (adminDashPerm?.id) next.delete(adminDashPerm.id);
            if (empDashPerm?.id) next.delete(empDashPerm.id);
          } else if (id === empDashPerm?.id) {
            if (adminDashPerm?.id) next.delete(adminDashPerm.id);
            if (salesDashPerm?.id) next.delete(salesDashPerm.id);
          }

          next.add(id);
          const parentItem = tree.find((p) => p.children.some((c) => c.id === id));
          if (parentItem && parentItem.id) {
            next.add(parentItem.id);
          }
        }
      }
      return next;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(role.id, Array.from(selected));
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.wideFormModal} onClick={(e) => e.stopPropagation()}>
        <h3>Assign Permissions — {role?.name}</h3>
        <p className={styles.modalSubtext}>Select which permissions this role grants access to.</p>
        <form onSubmit={handleSubmit}>
          <div className={styles.permCheckList} style={{ maxHeight: "380px" }}>
            {tree.length === 0 && (
              <p className={styles.muted}>No permissions defined yet.</p>
            )}
            {tree.map((parent) => {
              const childrenIds = parent.children.map((c) => c.id).filter(Boolean);
              const isParentChecked = parent.id ? selected.has(parent.id) : false;
              return (
                <div key={parent.name} className={styles.permTreeItem}>
                  <label className={styles.permParentRow} style={{ cursor: parent.id ? "pointer" : "not-allowed", opacity: parent.id ? 1 : 0.6 }}>
                    <input
                      type="checkbox"
                      checked={isParentChecked}
                      disabled={!parent.id}
                      onChange={() => toggle(parent.id, true, childrenIds)}
                      style={{ marginTop: "3px", accentColor: "var(--primary)" }}
                    />
                    <div>
                      <span className={styles.permName}>
                        {parent.label || getPermissionLabel(parent.name)}
                      </span>
                      {parent.description && <span className={styles.permDesc}>{parent.description}</span>}
                    </div>
                  </label>
                  {parent.children.length > 0 && (
                    <div className={styles.permChildrenContainer}>
                      {parent.children.map((child) => {
                        const isChildChecked = child.id ? selected.has(child.id) : false;
                        return (
                          <label key={child.name} className={styles.nestedPermItem} style={{ cursor: child.id ? "pointer" : "not-allowed", opacity: child.id ? 1 : 0.6 }}>
                            <input
                              type="checkbox"
                              checked={isChildChecked}
                              disabled={!child.id}
                              onChange={() => toggle(child.id, false)}
                              style={{ marginTop: "3px", accentColor: "var(--primary)" }}
                            />
                            <div>
                              <span className={styles.permName} style={{ color: "#334155" }}>
                                {child.label || getPermissionLabel(child.name)}
                              </span>
                              {child.description && <span className={styles.permDesc}>{child.description}</span>}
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
          <div className={styles.modalActions}>
            <button type="button" className={styles.rowBtnGhost} onClick={onClose} disabled={saving}>Cancel</button>
            <Button type="submit" text="Save Permissions" isLoading={saving} disabled={saving} />
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Role Permissions view modal ───────────────────────────────────────────────
function RolePermissionsViewModal({ role, allPermissions, onClose }) {
  const tree = useMemo(() => {
    const modulesMap = {
      dashboard: { name: "dashboard", label: "Dashboard Module", description: "Access to the main Dashboard page and views", children: [] },
      user: { name: "user", label: "User Management Module", description: "Access to User list page and view users", children: [] },
      crm: { name: "crm", label: "CRM Module", description: "Access to CRM dashboards and leads list", children: [] },
      hrms: { name: "hrms", label: "HRMS Module", description: "Access to employee attendance, leaves, and salary", children: [] },
      expenses: { name: "expenses", label: "Expenses Module", description: "Access to employee and company expenses", children: [] },
      newsletter: { name: "newsletter", label: "Newsletter Module", description: "Access to manage newsletter subscribers", children: [] },
      history: { name: "history", label: "History Log Module", description: "Access to activity logs and history data", children: [] },
      support_tickets: { name: "support_tickets", label: "Customer Support", description: "Access to customer support ticket queue and management", children: [] },
      setting: { name: "setting", label: "Settings Module", description: "Access to core Settings (credits, lookups, projects)", children: [] },
      other: { name: "other", label: "Other Permissions", description: "Custom and platform-specific permissions", children: [] },
    };

    const assignedIds = new Set(
      (role?.permissions || []).map((p) => (typeof p === "string" ? p : p?.id)).filter(Boolean)
    );

    allPermissions.forEach((p) => {
      if (!assignedIds.has(p.id)) return;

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
  }, [role, allPermissions]);

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.wideFormModal} onClick={(e) => e.stopPropagation()}>
        <h3>Permissions for — {role?.name}</h3>
        {role?.description && <p className={styles.modalSubtext}>{role.description}</p>}
        
        <div className={styles.permCheckList} style={{ maxHeight: "380px", background: "#f8fafc" }}>
          {tree.length === 0 ? (
            <p className={styles.muted} style={{ padding: "16px", textAlign: "center" }}>No permissions assigned to this role.</p>
          ) : (
            tree.map((parent) => (
              <div key={parent.name} className={styles.permTreeItem} style={{ borderBottom: "1px solid #e2e8f0" }}>
                <div className={styles.permParentRow} style={{ padding: "4px 0" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span className={styles.permName} style={{ color: "var(--primary)", fontWeight: "700" }}>
                      {parent.label || getPermissionLabel(parent.name)}
                    </span>
                  </div>
                  {parent.description && <span className={styles.permDesc} style={{ marginLeft: "4px" }}>— {parent.description}</span>}
                </div>
                {parent.children.length > 0 && (
                  <div className={styles.permChildrenContainer} style={{ borderLeft: "2px solid #cbd5e1" }}>
                    {parent.children.map((child) => (
                      <div key={child.name} className={styles.nestedPermItem} style={{ padding: "2px 0" }}>
                        <div>
                          <span className={styles.permName} style={{ color: "#334155", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                            <span style={{ color: "#10b981", fontSize: "14px" }}>✓</span> {child.label || getPermissionLabel(child.name)}
                          </span>
                          {child.description && <span className={styles.permDesc}>{child.description}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
        
        <div className={styles.modalActions}>
          <button type="button" className={styles.rowBtnGhost} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Dashboard Tab Add Modal ───────────────────────────────────────────────────
function TabFormModal({ onClose, onSave, saving }) {
  const [name, setName] = useState("");
  const [isVisible, setIsVisible] = useState(true);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Tab name is required.");
      return;
    }
    onSave(name.trim(), isVisible);
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.formModal} onClick={(e) => e.stopPropagation()}>
        <h3>Add Dashboard Tab</h3>
        <form onSubmit={handleSubmit}>
          <div className={styles.modalFormFields}>
            <Input
              label="Tab / Feature Name *"
              placeholder="e.g. Referral"
              value={name}
              onChange={(e) => setName(e.target.value.trimStart())}
              autoFocus
              maxLength={50}
            />
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "12px" }}>
              <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-main)" }}>
                Visible by Default:
              </span>
              <label className={styles.toggleSwitch}>
                <input
                  type="checkbox"
                  checked={isVisible}
                  onChange={(e) => setIsVisible(e.target.checked)}
                />
                <span className={styles.slider} />
              </label>
            </div>
          </div>
          <div className={styles.modalActions} style={{ marginTop: "20px" }}>
            <button type="button" className={styles.rowBtnGhost} onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <Button type="submit" text="Add Tab" isLoading={saving} disabled={saving} />
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main settings page ────────────────────────────────────────────────────────
export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsPageInner />
    </Suspense>
  );
}

function SettingsPageInner() {
  const searchParams = useSearchParams();

  const authState = useSelector((state) => state.auth);
  const reduxPermissions = authState?.permissions;

  const currentUserPermissions = useMemo(() => {
    if (reduxPermissions !== null && reduxPermissions !== undefined) return reduxPermissions;
    if (typeof window === "undefined") return null;
    try { return JSON.parse(localStorage.getItem("permissions") || "null"); } catch { return null; }
  }, [reduxPermissions]);

  const reduxUser = authState?.user;
  const userRole = (reduxUser?.roles?.name || authState?.allRoles?.[reduxUser?.role_id] || "").toLowerCase().trim();
  const hasNoRestrictions = userRole === "admin";

  const menuPermissions = useMemo(() => ({
    credits: "credits_management",
    telegram: "credits_management",
    "dashboard-tabs": "credits_management",
    "social-links": "credits_management",
    "website-updates": "credits_management",
    projects: "projects_management",
    sources: "sources_management",
    statuses: "statuses_management",
    roles: "role_management",
    "role-permissions": "role_permissions_management",
    referrals: "referrals_management",
    languages: "languages_management",
    departments: "departments_management",
  }), []);

  const firstAllowedTab = useMemo(() => {
    if (!currentUserPermissions) return "credits";
    if (hasNoRestrictions) return "credits";
    for (const tab of ["credits", "telegram", "dashboard-tabs", "social-links", "website-updates", "projects", "sources", "statuses", "roles", "role-permissions", "referrals", "languages", "departments"]) {
      const perm = menuPermissions[tab];
      if (currentUserPermissions.includes(perm)) return tab;
    }
    return "credits";
  }, [currentUserPermissions, hasNoRestrictions, menuPermissions]);

  const [activeMenu, setActiveMenu] = useState("credits");

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    setActiveMenu(tabParam || "credits");
  }, [searchParams]);

  // ── Dashboard Tabs state ──────────────────────────────────────────────────
  const [dashboardTabs, setDashboardTabs] = useState([]);
  const [tabsLoading, setTabsLoading] = useState(false);
  const [tabsError, setTabsError] = useState("");
  const [tabsSaving, setTabsSaving] = useState(false);
  const [tabModalOpen, setTabModalOpen] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [tabsPage, setTabsPage] = useState(1);

  const paginatedTabs = useMemo(() => {
    const start = (tabsPage - 1) * ITEMS_PER_PAGE;
    return dashboardTabs.slice(start, start + ITEMS_PER_PAGE);
  }, [dashboardTabs, tabsPage]);

  // ── Credits state ─────────────────────────────────────────────────────────
  const [approvalCredits, setApprovalCredits] = useState("");
  const [chatCredits, setChatCredits] = useState("");
  const [analysisCredits, setAnalysisCredits] = useState("");
  const [tradeAnalysisCredits, setTradeAnalysisCredits] = useState("");
  const [pastTradeHitLimit, setPastTradeHitLimit] = useState("");
  const [botBuilderStrategyCredits, setBotBuilderStrategyCredits] = useState("");
  const [backtestCredits, setBacktestCredits] = useState("");
  const [riskManagementCredit, setRiskManagementCredit] = useState("");
  const [mqlDownloadCredits, setMqlDownloadCredits] = useState("");
  const [blogCredits, setBlogCredits] = useState("");
  const [referralCredits, setReferralCredits] = useState("");
  const [creditsPerLot, setCreditsPerLot] = useState("");
  const [fifoLotCredits, setFifoLotCredits] = useState("");
  const [creditsForLinkingAccount, setCreditsForLinkingAccount] = useState("");
  const [creditsByDeposits, setCreditsByDeposits] = useState("");
  const [creditsDepositThreshold, setCreditsDepositThreshold] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [errors, setErrors] = useState({});

  // ── Referrals state ───────────────────────────────────────────────────────
  const [referrals, setReferrals] = useState([]);
  const [referralsLoading, setReferralsLoading] = useState(false);
  const [referralsError, setReferralsError] = useState("");
  const [usersOptions, setUsersOptions] = useState([]);
  const [selectedUserFilter, setSelectedUserFilter] = useState(null);
  const [referralsPage, setReferralsPage] = useState(1);

  // ── Lookup state ──────────────────────────────────────────────────────────
  const [lookupItems, setLookupItems] = useState([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [lookupSaving, setLookupSaving] = useState(false);
  const [lookupModalOpen, setLookupModalOpen] = useState(false);
  const [lookupEditTarget, setLookupEditTarget] = useState(null);
  const [lookupDeleteTarget, setLookupDeleteTarget] = useState(null);

  // ── Roles state ───────────────────────────────────────────────────────────
  const [roles, setRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(false);
  const [rolesError, setRolesError] = useState("");
  const [rolesSaving, setRolesSaving] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [roleEditTarget, setRoleEditTarget] = useState(null);
  const [roleDeleteTarget, setRoleDeleteTarget] = useState(null);



  // ── Role-Permissions state ────────────────────────────────────────────────
  const [rpRoles, setRpRoles] = useState([]);
  const [rpPerms, setRpPerms] = useState([]);
  const [rpLoading, setRpLoading] = useState(false);
  const [rpError, setRpError] = useState("");
  const [rpSaving, setRpSaving] = useState(false);
  const [rpTargetRole, setRpTargetRole] = useState(null);
  const [rpViewTarget, setRpViewTarget] = useState(null);

  const [lookupPage, setLookupPage] = useState(1);
  const [rolesPage, setRolesPage] = useState(1);
  const [rpPage, setRpPage] = useState(1);

  const paginatedLookupItems = useMemo(() => {
    const start = (lookupPage - 1) * ITEMS_PER_PAGE;
    return lookupItems.slice(start, start + ITEMS_PER_PAGE);
  }, [lookupItems, lookupPage]);

  const paginatedRoles = useMemo(() => {
    const start = (rolesPage - 1) * ITEMS_PER_PAGE;
    return roles.slice(start, start + ITEMS_PER_PAGE);
  }, [roles, rolesPage]);

  const paginatedRpRoles = useMemo(() => {
    const start = (rpPage - 1) * ITEMS_PER_PAGE;
    return rpRoles.slice(start, start + ITEMS_PER_PAGE);
  }, [rpRoles, rpPage]);

  const paginatedReferrals = useMemo(() => {
    const start = (referralsPage - 1) * ITEMS_PER_PAGE;
    return referrals.slice(start, start + ITEMS_PER_PAGE);
  }, [referrals, referralsPage]);

  const lookupMeta = useMemo(() => LOOKUP_CONFIG[activeMenu] || null, [activeMenu]);

  // Header button
  useHeaderContent(() => {
    if (activeMenu === "credits" || activeMenu === "telegram" || activeMenu === "role-permissions" || activeMenu === "referrals" || activeMenu === "dashboard-tabs" || activeMenu === "social-links" || activeMenu === "website-updates") return null;

    const labelMap = {
      roles: "Add Role",
    };
    const label = lookupMeta ? `Add ${lookupMeta.singular}` : labelMap[activeMenu] || null;

    return (
      <div style={{ display: "flex", gap: "8px" }}>
        {label && (
          <button className={styles.addBtn} onClick={() => {
            if (lookupMeta) { setLookupEditTarget(null); setLookupModalOpen(true); }
            if (activeMenu === "roles") { setRoleEditTarget(null); setRoleModalOpen(true); }
          }}>
            + {label}
          </button>
        )}
      </div>
    );
  }, [activeMenu, lookupMeta]);

  // ── Load credits ──────────────────────────────────────────────────────────
  useEffect(() => {
    async function loadSettings() {
      try {
        setLoading(true);
        setError(null);
        const res = await getSettings();
        const data = res.data?.data || res.data || {};
        setApprovalCredits(data.approval_credits !== undefined ? String(data.approval_credits) : "");
        setChatCredits(data.chat_credits !== undefined ? String(data.chat_credits) : "");
        setAnalysisCredits(data.analysis_credits !== undefined ? String(data.analysis_credits) : "");
        setTradeAnalysisCredits(data.trade_analysis_credits !== undefined && data.trade_analysis_credits !== null ? String(data.trade_analysis_credits) : "");
        setPastTradeHitLimit(data.past_trade_hit_limit !== undefined && data.past_trade_hit_limit !== null ? String(data.past_trade_hit_limit) : "");
        setBotBuilderStrategyCredits(data.bot_builder_strategy_credits !== undefined && data.bot_builder_strategy_credits !== null ? String(data.bot_builder_strategy_credits) : "");
        setBacktestCredits(data.backtest_credits !== undefined && data.backtest_credits !== null ? String(data.backtest_credits) : "");
        setRiskManagementCredit(data.risk_managment_credit !== undefined && data.risk_managment_credit !== null ? String(data.risk_managment_credit) : "");
        setMqlDownloadCredits(data.mql_download_credits !== undefined && data.mql_download_credits !== null ? String(data.mql_download_credits) : "");
        setBlogCredits(data.blog_credits !== undefined && data.blog_credits !== null ? String(data.blog_credits) : "");
        setReferralCredits(data.referral_credits !== undefined ? String(data.referral_credits) : "");
        setCreditsPerLot(data.credits_per_lot !== undefined && data.credits_per_lot !== null ? String(data.credits_per_lot) : "");
        setFifoLotCredits(data.fifo_lot_credits !== undefined && data.fifo_lot_credits !== null ? String(data.fifo_lot_credits) : "");
        setCreditsForLinkingAccount(data.credits_for_linking_account !== undefined && data.credits_for_linking_account !== null ? String(data.credits_for_linking_account) : "");
        setCreditsByDeposits(data.credits_by_deposits !== undefined && data.credits_by_deposits !== null ? String(data.credits_by_deposits) : "");
        setCreditsDepositThreshold(data.credits_deposit_threshold !== undefined && data.credits_deposit_threshold !== null ? String(data.credits_deposit_threshold) : "");
      } catch (err) {
        setError(err.message || "Failed to load admin settings.");
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, []);

  const loadLookupData = useCallback(async (menuKey) => {
    const config = LOOKUP_CONFIG[menuKey];
    if (!config) return;
    setLookupLoading(true);
    setLookupError("");
    try {
      if (menuKey === "languages") {
        const res = await getLanguages();
        const items = res.data?.data || res.data || [];
        setLookupItems(items.map(item => ({
          id: item.id,
          label: item.name || item.label || "",
          ...item
        })));
      } else if (menuKey === "departments") {
        const res = await getDepartments();
        const items = res.data?.data || res.data || [];
        setLookupItems(items.map(item => ({
          id: item.id,
          label: item.name || item.label || "",
          ...item
        })));
      } else if (config.table) {
        setLookupItems(await fetchLookupItems(config.table));
      }
    } catch (err) {
      setLookupError(err.message || "Failed to load data.");
    } finally {
      setLookupLoading(false);
    }
  }, []);

  const loadRoles = useCallback(async () => {
    setRolesLoading(true);
    setRolesError("");
    try {
      const result = await fetchRolesFromSupabase({ page: 1, limit: 100 });
      const filtered = (result.data || []).filter(
        (r) => (r.name || "").toLowerCase().trim() !== "user"
      );
      setRoles(filtered);
    } catch (err) {
      setRolesError(err.message || "Failed to load roles.");
    } finally {
      setRolesLoading(false);
    }
  }, []);

  const loadRolePermissions = useCallback(async () => {
    setRpLoading(true);
    setRpError("");
    try {
      const [rolesResult, permsResult] = await Promise.all([
        fetchRolesFromSupabase({ page: 1, limit: 100 }),
        fetchPermissionsApi(),
      ]);
      const filtered = (rolesResult.data || []).filter(
        (r) => (r.name || "").toLowerCase().trim() !== "user"
      );
      setRpRoles(filtered);
      setRpPerms(permsResult);
    } catch (err) {
      setRpError(err.message || "Failed to load data.");
    } finally {
      setRpLoading(false);
    }
  }, []);

  const loadReferralsData = useCallback(async (userId = "") => {
    setReferralsLoading(true);
    setReferralsError("");
    try {
      const res = await getReferrals({ user_id: userId || undefined });
      const data = res.data?.data || res.data || [];
      setReferrals(Array.isArray(data) ? data : []);
      setReferralsPage(1);
    } catch (err) {
      setReferralsError(err.message || "Failed to load referrals.");
    } finally {
      setReferralsLoading(false);
    }
  }, []);

  const loadUsersDropdown = useCallback(async () => {
    try {
      const data = await fetchUsersForSelect();
      const options = data.map((u) => ({
        value: u.id,
        label: `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email || "Unnamed User",
        email: u.email,
      }));
      setUsersOptions(options);
    } catch (err) {
      toast.error("Failed to load users list.");
    }
  }, []);

  useEffect(() => {
    if (activeMenu === "referrals") {
      loadReferralsData(selectedUserFilter?.value || "");
    }
  }, [selectedUserFilter, activeMenu, loadReferralsData]);

  const loadDashboardTabs = useCallback(async () => {
    setTabsLoading(true);
    setTabsError("");
    try {
      const { data, error } = await getAllDashboardTabsAdmin();
      if (error) throw error;
      setDashboardTabs(data || []);
    } catch (err) {
      setTabsError(err.message || "Failed to load dashboard tabs.");
    } finally {
      setTabsLoading(false);
    }
  }, []);

  const handleToggleTabVisibility = async (tab) => {
    if (!tab || togglingId) return;
    const nextState = !tab.is_visible;
    setTogglingId(tab.id);

    setDashboardTabs((prev) =>
      prev.map((t) => (t.id === tab.id ? { ...t, is_visible: nextState } : t))
    );

    try {
      const { error } = await toggleDashboardTabVisibility(tab.id, nextState);
      if (error) {
        setDashboardTabs((prev) =>
          prev.map((t) => (t.id === tab.id ? { ...t, is_visible: tab.is_visible } : t))
        );
        toast.error(error.message || "Failed to update tab visibility.");
      } else {
        toast.success(`Tab "${tab.name}" ${nextState ? "enabled (Visible)" : "disabled (Hidden)"}.`);
      }
    } catch (err) {
      setDashboardTabs((prev) =>
        prev.map((t) => (t.id === tab.id ? { ...t, is_visible: tab.is_visible } : t))
      );
      toast.error(err.message || "Failed to update tab visibility.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleAddTab = async (name, isVisible) => {
    try {
      setTabsSaving(true);
      const { data, error } = await addDashboardTab(name, isVisible);
      if (error) throw error;
      toast.success(`Tab "${name}" added successfully.`);
      setTabModalOpen(false);
      await loadDashboardTabs();
    } catch (err) {
      toast.error(err.message || "Failed to add tab.");
    } finally {
      setTabsSaving(false);
    }
  };

  useEffect(() => {
    if (activeMenu === "dashboard-tabs") {
      loadDashboardTabs();
      setTabsPage(1);
    }
    if (LOOKUP_CONFIG[activeMenu]) {
      loadLookupData(activeMenu);
      setLookupPage(1);
    }
    if (activeMenu === "roles") {
      loadRoles();
      setRolesPage(1);
    }
    if (activeMenu === "role-permissions") {
      loadRolePermissions();
      setRpPage(1);
    }
    if (activeMenu === "referrals") {
      loadUsersDropdown();
      setSelectedUserFilter(null);
    }
    // reset all modals on tab switch
    setLookupModalOpen(false); setLookupEditTarget(null); setLookupDeleteTarget(null);
    setRoleModalOpen(false); setRoleEditTarget(null); setRoleDeleteTarget(null);
    setRpTargetRole(null); setTabModalOpen(false);
  }, [activeMenu, loadDashboardTabs, loadLookupData, loadRoles, loadRolePermissions, loadUsersDropdown]);

  // ── Credits handlers ──────────────────────────────────────────────────────
  const validate = () => {
    const errs = {};
    const ok = (v) => v !== "" && Number.isInteger(Number(v)) && Number(v) >= 0;
    if (!ok(approvalCredits)) errs.approvalCredits = "Must be a non-negative integer";
    if (!ok(chatCredits)) errs.chatCredits = "Must be a non-negative integer";
    if (!ok(analysisCredits)) errs.analysisCredits = "Must be a non-negative integer";
    if (!ok(tradeAnalysisCredits)) errs.tradeAnalysisCredits = "Must be a non-negative integer";
    if (!ok(pastTradeHitLimit)) errs.pastTradeHitLimit = "Must be a non-negative integer";
    if (!ok(botBuilderStrategyCredits)) errs.botBuilderStrategyCredits = "Must be a non-negative integer";
    if (!ok(backtestCredits)) errs.backtestCredits = "Must be a non-negative integer";
    if (riskManagementCredit !== "" && !ok(riskManagementCredit)) errs.riskManagementCredit = "Must be a non-negative integer";
    if (mqlDownloadCredits !== "" && !ok(mqlDownloadCredits)) errs.mqlDownloadCredits = "Must be a non-negative integer";
    if (blogCredits !== "" && !ok(blogCredits)) errs.blogCredits = "Must be a non-negative integer";
    if (!ok(referralCredits)) errs.referralCredits = "Must be a non-negative integer";
    if (creditsPerLot !== "" && !ok(creditsPerLot)) errs.creditsPerLot = "Must be a non-negative integer";
    if (fifoLotCredits !== "" && !ok(fifoLotCredits)) errs.fifoLotCredits = "Must be a non-negative integer";
    if (creditsForLinkingAccount !== "" && !ok(creditsForLinkingAccount)) errs.creditsForLinkingAccount = "Must be a non-negative integer";
    if (creditsByDeposits !== "" && !ok(creditsByDeposits)) errs.creditsByDeposits = "Must be a non-negative integer";
    if (creditsDepositThreshold !== "" && !ok(creditsDepositThreshold)) errs.creditsDepositThreshold = "Must be a non-negative integer";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) { toast.error("Please correct the errors."); return; }
    try {
      setSaving(true);
      await updateSettings({
        approval_credits: parseInt(approvalCredits, 10),
        chat_credits: parseInt(chatCredits, 10),
        analysis_credits: parseInt(analysisCredits, 10),
        trade_analysis_credits: parseInt(tradeAnalysisCredits, 10),
        past_trade_hit_limit: parseInt(pastTradeHitLimit, 10),
        bot_builder_strategy_credits: parseInt(botBuilderStrategyCredits, 10),
        backtest_credits: parseInt(backtestCredits, 10),
        risk_managment_credit: riskManagementCredit !== "" ? parseInt(riskManagementCredit, 10) : 0,
        mql_download_credits: mqlDownloadCredits !== "" ? parseInt(mqlDownloadCredits, 10) : 0,
        blog_credits: parseInt(blogCredits, 10) || 0,
        referral_credits: parseInt(referralCredits, 10),
        credits_per_lot: creditsPerLot !== "" ? parseInt(creditsPerLot, 10) : 0,
        fifo_lot_credits: fifoLotCredits !== "" ? parseInt(fifoLotCredits, 10) : 0,
        credits_for_linking_account: creditsForLinkingAccount !== "" ? parseInt(creditsForLinkingAccount, 10) : 0,
        credits_by_deposits: creditsByDeposits !== "" ? parseInt(creditsByDeposits, 10) : 0,
        credits_deposit_threshold: creditsDepositThreshold !== "" ? parseInt(creditsDepositThreshold, 10) : 0,
      });
      toast.success("Settings updated successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to update settings.");
    } finally {
      setSaving(false);
    }
  };


  // ── Lookup handlers ───────────────────────────────────────────────────────
  const handleSaveLookup = async (label, id) => {
    if (!lookupMeta) return;
    try {
      setLookupSaving(true);
      const value = label.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
      if (activeMenu === "languages") {
        if (id) {
          await updateLanguage(id, { value, name: label, label });
          toast.success("Language updated.");
        } else {
          await createLanguage({ value, name: label, label });
          toast.success("Language added.");
        }
      } else if (activeMenu === "departments") {
        if (id) {
          await updateDepartment(id, { value, name: label, label });
          toast.success("Department updated.");
        } else {
          await createDepartment({ value, name: label, label });
          toast.success("Department added.");
        }
      } else {
        if (id) { await updateLookupItem(lookupMeta.table, id, { label }); toast.success("Item updated."); }
        else { await createLookupItem(lookupMeta.table, { label }); toast.success("Item added."); }
      }
      setLookupModalOpen(false); setLookupEditTarget(null);
      await loadLookupData(activeMenu);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to save item.");
    } finally { setLookupSaving(false); }
  };

  const handleDeleteLookup = async () => {
    if (!lookupMeta || !lookupDeleteTarget) return;
    try {
      setLookupSaving(true);
      if (activeMenu === "languages") {
        await deleteLanguage(lookupDeleteTarget.id);
        toast.success("Language deleted.");
      } else if (activeMenu === "departments") {
        await deleteDepartment(lookupDeleteTarget.id);
        toast.success("Department deleted.");
      } else {
        await deleteLookupItem(lookupMeta.table, lookupDeleteTarget.id);
        toast.success("Item deleted.");
      }
      setLookupDeleteTarget(null);
      if (lookupItems.length === (lookupPage - 1) * ITEMS_PER_PAGE + 1 && lookupPage > 1) {
        setLookupPage((p) => Math.max(1, p - 1));
      }
      await loadLookupData(activeMenu);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to delete item.");
    } finally { setLookupSaving(false); }
  };

  // ── Role handlers ─────────────────────────────────────────────────────────
  const handleSaveRole = async ({ name, description }, id) => {
    try {
      setRolesSaving(true);
      if (id) { await updateRole(id, { name, description }); toast.success("Role updated."); }
      else { await createRole({ name, description, permissions: [] }); toast.success("Role created."); }
      setRoleModalOpen(false); setRoleEditTarget(null);
      await loadRoles();
    } catch (err) {
      toast.error(err.message || "Failed to save role.");
    } finally { setRolesSaving(false); }
  };

  const handleDeleteRole = async () => {
    if (!roleDeleteTarget) return;
    try {
      setRolesSaving(true);
      await deleteRoleFromSupabase(roleDeleteTarget.id);
      toast.success("Role deleted."); setRoleDeleteTarget(null);
      if (roles.length === (rolesPage - 1) * ITEMS_PER_PAGE + 1 && rolesPage > 1) {
        setRolesPage((p) => Math.max(1, p - 1));
      }
      await loadRoles();
    } catch (err) {
      toast.error(err.message || "Failed to delete role.");
    } finally { setRolesSaving(false); }
  };



  // ── Role-Permission assignment handler ────────────────────────────────────
  const handleAssignPermissions = async (roleId, permissionIds) => {
    try {
      setRpSaving(true);
      await assignPermissionsToRole(roleId, permissionIds);
      toast.success("Permissions updated.");
      setRpTargetRole(null);
      await loadRolePermissions();
    } catch (err) {
      toast.error(err.message || "Failed to assign permissions.");
    } finally { setRpSaving(false); }
  };

  // ── Loading / error ───────────────────────────────────────────────────────
  if (loading && activeMenu === "credits") {
    return (
      <div className={styles.settingsPage}>
        <div className={styles.skeletonCard}>
          <div className={styles.skeletonBlock} style={{ width: "35%", height: 24 }} />
          <div className={styles.skeletonBlock} style={{ width: "60%", height: 16, marginTop: 8, marginBottom: 32 }} />
          <div className={styles.formGrid}>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i}>
                <div className={styles.skeletonBlock} style={{ width: "40%", height: 14 }} />
                <div className={styles.skeletonBlock} style={{ width: "100%", height: 44, marginTop: 8 }} />
                <div className={styles.skeletonBlock} style={{ width: "80%", height: 12, marginTop: 6 }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error && activeMenu === "credits") {
    return (
      <div className={styles.settingsPage}>
        <div className={styles.settingsCard}>
          <div className={styles.errorState}>
            <h2>Error Loading Settings</h2>
            <p>{error}</p>
            <button className={styles.retryBtn} onClick={() => window.location.reload()}>Retry</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.settingsPage}>

      {/* ── Credits ── */}
      {activeMenu === "credits" && (
        <>
          <div className={styles.settingsCard}>
            <div className={styles.settingsHeader}>
              <h3>Credit Distribution & Usage Settings</h3>
              <p>Configure default credit rewards and usage costs across different platform modules.</p>
            </div>
            <form onSubmit={handleSubmit} className={styles.settingsForm}>
              <div className={styles.sectionBox}>
                <div className={styles.sectionHeader}>
                  <h4>General Platform Credits</h4>
                  <p>General credit rewards and usage fees across default platform features.</p>
                </div>
                <div className={styles.formGrid}>
                  <div className={styles.formField}>
                    <Input label="Registration Approval Credits" type="number" placeholder="e.g. 100" value={approvalCredits} onChange={(e) => setApprovalCredits(e.target.value.trimStart())} error={errors.approvalCredits} min="0" step="1" />
                    <span className={styles.fieldDescription}>Credits rewarded to new users automatically when their account registration is approved.</span>
                  </div>
                  <div className={styles.formField}>
                    <Input label="AI Market Assistant" type="number" placeholder="e.g. 1" value={chatCredits} onChange={(e) => setChatCredits(e.target.value.trimStart())} error={errors.chatCredits} min="0" step="1" />
                    <span className={styles.fieldDescription}>Credits required per session/message when users interact with the AI Chat assistant.</span>
                  </div>
                  <div className={styles.formField}>
                    <Input label="AI Chart Scanner" type="number" placeholder="e.g. 1" value={analysisCredits} onChange={(e) => setAnalysisCredits(e.target.value.trimStart())} error={errors.analysisCredits} min="0" step="1" />
                    <span className={styles.fieldDescription}>Credits required when users request a comprehensive automated market analysis report.</span>
                  </div>
                  <div className={styles.formField}>
                    <Input label="Referral Reward Credits" type="number" placeholder="e.g. 50" value={referralCredits} onChange={(e) => setReferralCredits(e.target.value.trimStart())} error={errors.referralCredits} min="0" step="1" />
                    <span className={styles.fieldDescription}>Credits rewarded to the referrer when a new user signs up using their referral code.</span>
                  </div>
                  <div className={styles.formField}>
                    <Input label=" AI Past Trade Analyzer" type="number" placeholder="e.g. 1" value={tradeAnalysisCredits} onChange={(e) => setTradeAnalysisCredits(e.target.value.trimStart())} error={errors.tradeAnalysisCredits} min="0" step="1" />
                    <span className={styles.fieldDescription}>Credits required when users request a comprehensive trade analysis report.</span>
                  </div>
                  <div className={styles.formField}>
                    <Input label="Past Trade Hit Limit" type="number" placeholder="e.g. 10" value={pastTradeHitLimit} onChange={(e) => setPastTradeHitLimit(e.target.value.trimStart())} error={errors.pastTradeHitLimit} min="0" step="1" />
                    <span className={styles.fieldDescription}>Maximum number of past trade hits allowed for user trade analysis.</span>
                  </div>
                  <div className={styles.formField}>
                    <Input label="AI Bot Builder (Include Backtesting)" type="number" placeholder="e.g. 15" value={botBuilderStrategyCredits} onChange={(e) => setBotBuilderStrategyCredits(e.target.value.trimStart())} error={errors.botBuilderStrategyCredits} min="0" step="1" />
                    <span className={styles.fieldDescription}>Credits required when users build and backtest strategies using the AI Bot Builder.</span>
                  </div>
                  <div className={styles.formField}>
                    <Input label="Backtesting" type="number" placeholder="e.g. 10" value={backtestCredits} onChange={(e) => setBacktestCredits(e.target.value.trimStart())} error={errors.backtestCredits} min="0" step="1" />
                    <span className={styles.fieldDescription}>Credits required when users run backtesting on trading strategies.</span>
                  </div>
                  <div className={styles.formField}>
                    <Input label="AI Risk Manager" type="number" placeholder="e.g. 10" value={riskManagementCredit} onChange={(e) => setRiskManagementCredit(e.target.value.trimStart())} error={errors.riskManagementCredit} min="0" step="1" />
                    <span className={styles.fieldDescription}>Credits required when users use the AI Risk Manager feature.</span>
                  </div>
                  <div className={styles.formField}>
                    <Input label="MQL Download Credits" type="number" placeholder="e.g. 10" value={mqlDownloadCredits} onChange={(e) => setMqlDownloadCredits(e.target.value.trimStart())} error={errors.mqlDownloadCredits} min="0" step="1" />
                    <span className={styles.fieldDescription}>Credits required when users download generated MQL strategy code.</span>
                  </div>
                </div>
              </div>

              <div className={styles.sectionBox}>
                <div className={styles.sectionHeader}>
                  <h4>Broker Platform Settings</h4>
                  <p>Credit distribution rules, rewards, and deposit thresholds for the Broker platform integration.</p>
                </div>
                <div className={styles.formGrid}>
                  <div className={styles.formField}>
                    <Input label="Welcome Credits" type="number" placeholder="e.g. 100" value={creditsForLinkingAccount} onChange={(e) => setCreditsForLinkingAccount(e.target.value.trimStart())} error={errors.creditsForLinkingAccount} min="0" step="1" />
                    <span className={styles.fieldDescription}>Welcome credits awarded to new users on the Broker platform.</span>
                  </div>
                  <div className={styles.formField}>
                    <Input label="Avatrade Credits Per Lot" type="number" placeholder="e.g. 40" value={creditsPerLot} onChange={(e) => setCreditsPerLot(e.target.value.trimStart())} error={errors.creditsPerLot} min="0" step="1" />
                    <span className={styles.fieldDescription}>Avatrade credits awarded per lot traded on the Broker platform.</span>
                  </div>
                  <div className={styles.formField}>
                    <Input label="Deposit Threshold ($)" type="number" placeholder="e.g. 200" value={creditsDepositThreshold} onChange={(e) => setCreditsDepositThreshold(e.target.value.trimStart())} error={errors.creditsDepositThreshold} min="0" step="1" />
                    <span className={styles.fieldDescription}>Minimum deposit threshold required to qualify for deposit credits on the Broker platform.</span>
                  </div>
                  <div className={styles.formField}>
                    <Input label="Deposit Credits" type="number" placeholder="e.g. 500" value={creditsByDeposits} onChange={(e) => setCreditsByDeposits(e.target.value.trimStart())} error={errors.creditsByDeposits} min="0" step="1" />
                    <span className={styles.fieldDescription}>Deposit credits awarded upon first deposit on the Broker platform.</span>
                  </div>
                   <div className={styles.formField}>
                    <Input label="FIFO Trade Credit Per Lot" type="number" placeholder="e.g. 40" value={fifoLotCredits} onChange={(e) => setFifoLotCredits(e.target.value.trimStart())} error={errors.fifoLotCredits} min="0" step="1" />
                    <span className={styles.fieldDescription}>FIFO trade credits awarded per lot traded on the Broker platform.</span>
                  </div>
                </div>
              </div>

              <div className={styles.formActions}>
                <Button type="submit" text="Update Settings" isLoading={saving} disabled={saving} />
              </div>
            </form>
          </div>

          <MaintenanceSetting />
        </>
      )}

      {/* ── Lookup tabs (projects / sources / statuses) ── */}
      {lookupMeta && (
        <div className={styles.settingsCard}>
          <div className={styles.settingsHeader}>
            <h3>{lookupMeta.title}</h3>
            <p>{lookupMeta.description}</p>
          </div>
          {lookupLoading ? <TableSkeleton cols={3} />
            : lookupError ? <div className={styles.lookupError}>{lookupError}</div>
              : (
                <>
                  <div className={styles.lookupTableWrap}>
                    <table className={styles.lookupTable}>
                      <thead><tr><th>#</th><th>Label</th><th className={styles.actionsCol}>Actions</th></tr></thead>
                      <tbody>
                        {paginatedLookupItems.length === 0
                          ? <tr><td colSpan={3} className={styles.emptyCell}>No items yet. Click "Add {lookupMeta.singular}" to create one.</td></tr>
                          : paginatedLookupItems.map((item, idx) => (
                            <tr key={item.id}>
                              <td className={styles.srNo}>{(lookupPage - 1) * ITEMS_PER_PAGE + idx + 1}</td>
                              <td>{item.label}</td>
                              <td className={styles.rowActions}>
                                <button type="button" className={styles.rowBtnPrimary} onClick={() => { setLookupEditTarget(item); setLookupModalOpen(true); }}>Edit</button>
                                <button type="button" className={styles.rowBtnDanger} onClick={() => setLookupDeleteTarget(item)}>Delete</button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                  {lookupItems.length > ITEMS_PER_PAGE && (
                    <div className={styles.paginationWrapper}>
                      <PagePagination
                        currentPage={lookupPage}
                        totalPages={Math.ceil(lookupItems.length / ITEMS_PER_PAGE)}
                        itemsPerPage={ITEMS_PER_PAGE}
                        totalItems={lookupItems.length}
                        onPageChange={setLookupPage}
                      />
                    </div>
                  )}
                </>
              )}
        </div>
      )}

      {/* ── Roles ── */}
      {activeMenu === "roles" && (
        <div className={styles.settingsCard}>
          <div className={styles.settingsHeader}>
            <h3>Role Management</h3>
            <p>Create and manage roles for your admin users.</p>
          </div>
          {rolesLoading ? <TableSkeleton cols={4} />
            : rolesError ? <div className={styles.lookupError}>{rolesError}</div>
              : (
                <>
                  <div className={styles.lookupTableWrap}>
                    <table className={styles.lookupTable}>
                      <thead><tr><th>#</th><th>Name</th><th>Description</th><th className={styles.actionsCol}>Actions</th></tr></thead>
                      <tbody>
                        {paginatedRoles.length === 0
                          ? <tr><td colSpan={4} className={styles.emptyCell}>No roles yet.</td></tr>
                          : paginatedRoles.map((role, idx) => (
                            <tr key={role.id}>
                              <td className={styles.srNo}>{(rolesPage - 1) * ITEMS_PER_PAGE + idx + 1}</td>
                              <td>{role.name}</td>
                              <td className={styles.descCell}>{role.description || <span className={styles.muted}>—</span>}</td>
                              <td className={styles.rowActions}>
                                <button type="button" className={styles.rowBtnPrimary} onClick={() => { setRoleEditTarget(role); setRoleModalOpen(true); }}>Edit</button>
                                <button type="button" className={styles.rowBtnDanger} onClick={() => setRoleDeleteTarget(role)}>Delete</button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                  {roles.length > ITEMS_PER_PAGE && (
                    <div className={styles.paginationWrapper}>
                      <PagePagination
                        currentPage={rolesPage}
                        totalPages={Math.ceil(roles.length / ITEMS_PER_PAGE)}
                        itemsPerPage={ITEMS_PER_PAGE}
                        totalItems={roles.length}
                        onPageChange={setRolesPage}
                      />
                    </div>
                  )}
                </>
              )}
        </div>
      )}



      {/* ── Role Permissions ── */}
      {activeMenu === "role-permissions" && (
        <div className={styles.settingsCard}>
          <div className={styles.settingsHeader}>
            <h3>Role Permissions</h3>
            <p>Assign which permissions each role has access to. Only admins can configure this.</p>
          </div>
          {rpLoading ? <TableSkeleton cols={4} />
            : rpError ? <div className={styles.lookupError}>{rpError}</div>
              : (
                <>
                  <div className={styles.lookupTableWrap}>
                    <table className={styles.lookupTable}>
                      <thead><tr><th>#</th><th>Role</th><th className={styles.actionsCol}>Actions</th></tr></thead>
                      <tbody>
                        {paginatedRpRoles.length === 0
                          ? <tr><td colSpan={4} className={styles.emptyCell}>No roles found.</td></tr>
                          : paginatedRpRoles.map((role, idx) => {
                            const assignedIds = (role.permissions || []).map((p) => typeof p === "string" ? p : p?.id).filter(Boolean);
                            const assignedNames = assignedIds.map((id) => rpPerms.find((p) => p.id === id)?.name).filter(Boolean);
                            return (
                              <tr key={role.id}>
                                <td className={styles.srNo}>{(rpPage - 1) * ITEMS_PER_PAGE + idx + 1}</td>
                                <td>{role.name}</td>
                                {/* <td>
                                  <div className={styles.permBadgeList}>
                                    {assignedNames.length === 0
                                      ? <span className={styles.muted}>None</span>
                                      : assignedNames.map((n) => <span key={n} className={styles.permBadge}>{getPermissionLabel(n)}</span>)}
                                  </div>
                                </td> */}
                                <td className={styles.rowActions}>
                                  <button type="button" className={styles.rowBtnGhost} onClick={() => setRpViewTarget(role)}>
                                    View
                                  </button>
                                  <button type="button" className={styles.rowBtnPrimary} onClick={() => setRpTargetRole(role)}>
                                    Assign
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                  {rpRoles.length > ITEMS_PER_PAGE && (
                    <div className={styles.paginationWrapper}>
                      <PagePagination
                        currentPage={rpPage}
                        totalPages={Math.ceil(rpRoles.length / ITEMS_PER_PAGE)}
                        itemsPerPage={ITEMS_PER_PAGE}
                        totalItems={rpRoles.length}
                        onPageChange={setRpPage}
                      />
                    </div>
                  )}
                </>
              )}
        </div>
      )}


      {/* ── Dashboard Tabs Management ── */}
      {activeMenu === "dashboard-tabs" && (
        <div className={styles.settingsCard}>
          <div className={styles.settingsHeader}>
            <h3>Dashboard Tabs Visibility Control</h3>
            <p>
              Globally manage which feature tabs are active and visible in the user dashboard. Toggling a tab OFF disables it globally and prevents manual navigation access (returns 404).
            </p>
          </div>
          {tabsLoading ? (
            <TableSkeleton cols={4} />
          ) : tabsError ? (
            <div className={styles.lookupError}>{tabsError}</div>
          ) : (
            <>
              <div className={styles.lookupTableWrap}>
                <table className={styles.lookupTable}>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Tab / Feature Name</th>
                      <th>Visibility Status</th>
                      <th className={styles.actionsCol}>Toggle Control</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedTabs.length === 0 ? (
                      <tr>
                        <td colSpan={4} className={styles.emptyCell}>
                          No dashboard tabs found in Supabase.
                        </td>
                      </tr>
                    ) : (
                      paginatedTabs.map((tab, idx) => (
                        <tr key={tab.id || tab.name}>
                          <td className={styles.srNo}>
                            {(tabsPage - 1) * ITEMS_PER_PAGE + idx + 1}
                          </td>
                          <td style={{ fontWeight: "600" }}>{tab.name}</td>
                          <td>
                            {tab.is_visible ? (
                              <span className={styles.statusBadgeSuccess}>
                                ● Visible
                              </span>
                            ) : (
                              <span className={styles.statusBadgeDanger}>
                                ○ Hidden
                              </span>
                            )}
                          </td>
                          <td className={styles.rowActions}>
                            <label className={styles.toggleSwitch} title={tab.is_visible ? "Turn OFF tab" : "Turn ON tab"}>
                              <input
                                type="checkbox"
                                checked={!!tab.is_visible}
                                disabled={togglingId === tab.id}
                                onChange={() => handleToggleTabVisibility(tab)}
                              />
                              <span className={styles.slider} />
                            </label>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {dashboardTabs.length > ITEMS_PER_PAGE && (
                <div className={styles.paginationWrapper}>
                  <PagePagination
                    currentPage={tabsPage}
                    totalPages={Math.ceil(dashboardTabs.length / ITEMS_PER_PAGE)}
                    itemsPerPage={ITEMS_PER_PAGE}
                    totalItems={dashboardTabs.length}
                    onPageChange={setTabsPage}
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Social Media & Community Links ── */}
      {activeMenu === "social-links" && (
        <SocialLinksSetting />
      )}

      {/* ── Website Updates & Announcements ── */}
      {activeMenu === "website-updates" && (
        <WebsiteUpdatesSetting />
      )}

      {/* ── Telegram Signals & Bot Settings ── */}
      {activeMenu === "telegram" && (
        <TelegramSetting />
      )}

      {/* ── Modals ── */}
      {tabModalOpen && (
        <TabFormModal
          onClose={() => setTabModalOpen(false)}
          onSave={handleAddTab}
          saving={tabsSaving}
        />
      )}
      {lookupModalOpen && lookupMeta && (
        <LookupFormModal meta={lookupMeta} item={lookupEditTarget}
          onClose={() => { setLookupModalOpen(false); setLookupEditTarget(null); }}
          onSave={handleSaveLookup} saving={lookupSaving} />
      )}
      {lookupDeleteTarget && (
        <DeleteModal
          title={`Delete ${lookupMeta?.singular || "Item"}`}
          description={
            <p>Are you sure you want to delete <strong>{lookupDeleteTarget.label}</strong>? This action cannot be undone.</p>
          }
          onClose={() => setLookupDeleteTarget(null)}
          onDelete={handleDeleteLookup}
          isLoading={lookupSaving}
        />
      )}
      {roleModalOpen && (
        <RoleFormModal role={roleEditTarget}
          onClose={() => { setRoleModalOpen(false); setRoleEditTarget(null); }}
          onSave={handleSaveRole} saving={rolesSaving} />
      )}
      {roleDeleteTarget && (
        <DeleteModal
          title="Delete Role"
          description={
            <p>Are you sure you want to delete <strong>{roleDeleteTarget.name}</strong>? This action cannot be undone.</p>
          }
          onClose={() => setRoleDeleteTarget(null)}
          onDelete={handleDeleteRole}
          isLoading={rolesSaving}
        />
      )}

      {rpTargetRole && (
        <RolePermissionsModal role={rpTargetRole} allPermissions={rpPerms}
          onClose={() => setRpTargetRole(null)}
          onSave={handleAssignPermissions} saving={rpSaving} />
      )}

      {rpViewTarget && (
        <RolePermissionsViewModal role={rpViewTarget} allPermissions={rpPerms}
          onClose={() => setRpViewTarget(null)} />
      )}
    </div>
  );
}
