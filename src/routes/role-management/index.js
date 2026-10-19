"use client";
import React, { useEffect, useState, useCallback } from "react";
import styles from "./roleManagement.module.scss";
import { useRoles } from "@/hooks/useRoles";
import CommonTable from "@/components/commonTable";
import PagePagination from "@/components/pagePagination";
import DeleteModal from "@/components/deleteModal";
import Dropdown from "@/components/dropdown";
import CommonSearch from "@/components/commonSearch";
import RoleFormModal from "./components/RoleFormModal";
import AddUserModal from "./components/AddUserModal";
import AddCreditModal from "./components/AddCreditModal";
import UserDetailModal from "./components/UserDetailModal";
import { useHeaderContent } from "@/hooks/useHeaderContent";
import { fetchAllRoles } from "@/api/supabaseRoles";
import { addCreditsToUser } from "@/api/supabaseUsers";
import { useHasPermission } from "@/hooks/useHasPermission";
import PhoneCallLink from "@/components/PhoneCallLink";

const DeleteIcon = "/assets/icons/Delete.svg";
const EditIcon = "/assets/icons/Edit.svg";
const PlusIcon = "/assets/icons/plus.svg";
const CreditIcon = "/assets/icons/plus.svg";
const EyeIcon = "/assets/icons/Eye.svg";
const ActiveUserIcon = "/assets/icons/activeUser.svg";
const InactiveUserIcon = "/assets/icons/InactiveUser.svg";

const USER_COLS = ["Sr No.", "Name", "Email", "Phone", "Role", "Available Credits", "Total Credits", "Status", "Actions"];

export default function RoleManagementPage() {
  const {
    getRoles, addRole, editRole, removeRole,
    roleUsers, userPagination, usersLoading,
    getRoleUsers, addUser, editUser, removeUser,
    toggleUserActive,
  } = useRoles();

  const canAddUser = useHasPermission("create_user");
  const canEditUser = useHasPermission("edit_user");
  const canDeleteUser = useHasPermission("delete_user");
  const canAddCredits = useHasPermission("add_credits");


  // ── Roles tab state ──────────────────────────────────────────────────────
  const [roleSearch, setRoleSearch] = useState("");
  const [rolePage, setRolePage] = useState(1);
  const [roleFormOpen, setRoleFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [roleDeleteTarget, setRoleDeleteTarget] = useState(null);
  const [roleDeleteLoading, setRoleDeleteLoading] = useState(false);
  const [roleFormLoading, setRoleFormLoading] = useState(false);

  // ── Users tab state ──────────────────────────────────────────────────────
  const [userSearch, setUserSearch] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [userRoleFilter, setUserRoleFilter] = useState("");
  const [allRoles, setAllRoles] = useState([]);
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [editUserTarget, setEditUserTarget] = useState(null);
  const [userDeleteTarget, setUserDeleteTarget] = useState(null);
  const [userDeleteLoading, setUserDeleteLoading] = useState(false);
  const [addUserLoading, setAddUserLoading] = useState(false);

  // ── Credit modal state ────────────────────────────────────────────────────
  const [creditTarget, setCreditTarget] = useState(null);
  const [creditLoading, setCreditLoading] = useState(false);

  // ── Detail modal state ────────────────────────────────────────────────────
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedUserForDetail, setSelectedUserForDetail] = useState(null);

  // ── Load roles ────────────────────────────────────────────────────────────
  const loadRoles = useCallback(() => {
    getRoles({ page: rolePage, limit: 10, search: roleSearch || undefined });
  }, [rolePage, roleSearch, getRoles]);

  useEffect(() => { loadRoles(); }, [loadRoles]);

  // ── Load users ────────────────────────────────────────────────────────────
  const loadUsers = useCallback(() => {
    getRoleUsers({ page: userPage, limit: 10, search: userSearch || undefined, role_id: userRoleFilter || undefined });
  }, [userPage, userSearch, userRoleFilter, getRoleUsers]);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  useEffect(() => {
    setUserPage(1);
  }, [userSearch, userRoleFilter]);

  // load roles for filter dropdown once
  useEffect(() => {
    fetchAllRoles().then(setAllRoles).catch(() => { });
  }, []);

  useEffect(() => {
    setRolePage(1);
  }, [roleSearch]);

  // ── Role handlers ─────────────────────────────────────────────────────────
  const handleRoleFormSubmit = async (payload) => {
    setRoleFormLoading(true);
    const ok = editTarget
      ? await editRole(editTarget.id, payload)
      : await addRole(payload);
    setRoleFormLoading(false);
    if (ok) { setRoleFormOpen(false); setEditTarget(null); }
  };

  const handleRoleDelete = async () => {
    if (!roleDeleteTarget) return;
    setRoleDeleteLoading(true);
    await removeRole(roleDeleteTarget.id);
    setRoleDeleteLoading(false);
    setRoleDeleteTarget(null);
  };

  // ── User handlers ─────────────────────────────────────────────────────────
  const handleAddUser = async (payload) => {
    setAddUserLoading(true);
    const ok = editUserTarget
      ? await editUser(editUserTarget.id, payload)
      : await addUser(payload);
    setAddUserLoading(false);
    if (ok) {
      setAddUserOpen(false);
      setEditUserTarget(null);
      loadUsers();
    }
  };

  const handleUserDelete = async () => {
    if (!userDeleteTarget) return;
    setUserDeleteLoading(true);
    await removeUser(userDeleteTarget.id);
    setUserDeleteLoading(false);
    setUserDeleteTarget(null);
    loadUsers();
  };

  const handleAddCredit = async (amount, description) => {
    if (!creditTarget) return false;
    setCreditLoading(true);
    try {
      await addCreditsToUser(creditTarget.id, amount, description);
      setCreditLoading(false);
      loadUsers();
      return true;
    } catch {
      setCreditLoading(false);
      return false;
    }
  };

  const roleActions = [
    { key: "edit", label: "Edit", icon: EditIcon },
    { key: "delete", label: "Delete", icon: DeleteIcon, variant: "danger" },
  ];

  const buildUserActions = (user) => [
    { key: "view", label: "View", icon: EyeIcon },
    canEditUser && { key: "edit", label: "Edit", icon: EditIcon },
    canAddCredits && (user.roles?.name?.toLowerCase().trim() === "user") && { key: "add-credits", label: "Add Credits", icon: CreditIcon },
    canEditUser && {
      key: "toggle-active",
      label: user.is_active ? "Inactive" : "Active",
      icon: user.is_active ? InactiveUserIcon : ActiveUserIcon,
    },
    canDeleteUser && { key: "delete", label: "Delete", icon: DeleteIcon, variant: "danger" },
  ].filter(Boolean);
  console.log(editTarget, "editTarget");

  useHeaderContent(
    () => (
      <>
        <CommonSearch
          placeholder="Search by name or email..."
          value={userSearch}
          onChange={(e) => setUserSearch(e.target.value.trimStart())}
        />
        {canAddUser && (
          <button className={styles.addBtn} onClick={() => setAddUserOpen(true)}>
            Add User
          </button>
        )}
      </>
    ),
    [userSearch, canAddUser]
  );

  return (
    <div className={styles.rolePage}>

      <div className={styles.filtersBar}>
        <label className={styles.filterLabel}>
          Role
          <select
            className={styles.filterSelect}
            value={userRoleFilter}
            onChange={(e) => { setUserRoleFilter(e.target.value); setUserPage(1); }}
          >
            <option value="">All Roles</option>
            {allRoles.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </label>
        {userRoleFilter && (
          <button className={styles.clearBtn} onClick={() => { setUserRoleFilter(""); setUserPage(1); }}>
            Clear
          </button>
        )}
      </div>

      <div className={styles.tableArea}>
        <CommonTable
          columns={USER_COLS}
          loading={usersLoading}
          emptyMessage="No users found"
          emptyDescription="Add your first user using the Add User button."
          rows={roleUsers.map((user, idx) => [
            (userPage - 1) * 10 + idx + 1,
            <div key={`name-${user.id}`} className={styles.nameCell}>
              <div className={styles.avatar}>
                {(user.first_name?.[0] || "U").toUpperCase()}
              </div>
              <span>{user.first_name} {user.last_name}</span>
            </div>,
            user.email || "—",
            <PhoneCallLink key={`p-${user.id}`} phoneNumber={user.phone_number} mask={true} />,
            user.roles?.name
              ? <span key={`r-${user.id}`} className={styles.roleBadge}>{user.roles.name}</span>
              : <span key={`r-${user.id}`} className={styles.noRole}>No role</span>,
            <span key={`credits-${user.id}`} className={styles.creditCell}>
              {user.roles?.name?.toLowerCase().trim() === "user" ? (user.credits ?? 0) : "—"}
            </span>,
            <span key={`total-credits-${user.id}`} className={styles.creditCell}>
              {user.roles?.name?.toLowerCase().trim() === "user" ? (user.total_credits ?? 0) : "—"}
            </span>,
            <span
              key={`s-${user.id}`}
              className={`${styles.statusBadge} ${user.is_active ? styles.active : styles.inactive}`}
            >
              <span className={styles.dot} />
              {user.is_active ? "Active" : "Inactive"}
            </span>,
            <Dropdown
              key={`d-${user.id}`}
              actions={buildUserActions(user)}
              onSelect={(key) => {
                if (key === "view") { setSelectedUserForDetail(user); setDetailOpen(true); }
                if (key === "edit") { setEditUserTarget(user); setAddUserOpen(true); }
                if (key === "add-credits") setCreditTarget(user);
                if (key === "toggle-active") toggleUserActive(user.id, user.is_active);
                if (key === "delete") setUserDeleteTarget(user);
              }}
            />,
          ])}
        />
      </div>

      <div className={styles.paginationWrapper}>
        {userPagination.total > 10 && (
          <PagePagination
            currentPage={userPage}
            totalPages={userPagination.total_pages || Math.ceil(userPagination.total / 10)}
            itemsPerPage={10}
            totalItems={userPagination.total}
            onPageChange={setUserPage}
            disabled={usersLoading}
          />
        )}
      </div>


      {/* ── Modals ── */}
      {roleFormOpen && (
        <RoleFormModal
          role={editTarget}
          onClose={() => { setRoleFormOpen(false); setEditTarget(null); }}
          onSubmit={handleRoleFormSubmit}
          isLoading={roleFormLoading}
        />
      )}

      {roleDeleteTarget && (
        <DeleteModal
          title="Delete Role"
          description={
            <p>Are you sure you want to delete <strong>{roleDeleteTarget.name}</strong>? This action cannot be undone.</p>
          }
          onClose={() => setRoleDeleteTarget(null)}
          onDelete={handleRoleDelete}
          isLoading={roleDeleteLoading}
        />
      )}

      {addUserOpen && (
        <AddUserModal
          onClose={() => { setAddUserOpen(false); setEditUserTarget(null); }}
          onSubmit={handleAddUser}
          isLoading={addUserLoading}
          user={editUserTarget}
        />
      )}

      {userDeleteTarget && (
        <DeleteModal
          title="Delete User"
          description={
            <p>Are you sure you want to delete <strong>{userDeleteTarget.first_name} {userDeleteTarget.last_name}</strong>? This action cannot be undone.</p>
          }
          onClose={() => setUserDeleteTarget(null)}
          onDelete={handleUserDelete}
          isLoading={userDeleteLoading}
        />
      )}

      {creditTarget && (
        <AddCreditModal
          user={creditTarget}
          onClose={() => setCreditTarget(null)}
          onSubmit={handleAddCredit}
          isLoading={creditLoading}
        />
      )}

      {detailOpen && (
        <UserDetailModal
          user={selectedUserForDetail}
          onClose={() => { setDetailOpen(false); setSelectedUserForDetail(null); }}
        />
      )}
    </div>
  );
}
