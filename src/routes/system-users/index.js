"use client";
import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import { RefreshCw } from "lucide-react";
import styles from "./systemUsers.module.scss";
import { useSystemUsers } from "@/hooks/useSystemUsers";
import CommonTable from "@/components/commonTable";
import PagePagination from "@/components/pagePagination";
import DeleteModal from "@/components/deleteModal";
import Dropdown from "@/components/dropdown";
import CommonSearch from "@/components/commonSearch";
import PhoneCallLink from "@/components/PhoneCallLink";
import UserDetailModal from "./components/UserDetailModal";
import AddCreditModal from "./components/AddCreditModal";
import UpdateStatusModal from "./components/UpdateStatusModal";
import AssignRoleModal from "./components/AssignRoleModal";
import AddUserModal from "./components/AddUserModal";
import { useHeaderContent } from "@/hooks/useHeaderContent";
import { fetchAllRoles } from "@/api/supabaseRoles";
import { fetchDepartmentsList, fetchOfficeLocationsList } from "@/api/supabaseSystemUsers";
import { useHasPermission } from "@/hooks/useHasPermission";
import { getNumberMaskingSetting } from "@/utils/numberMaskingHelper";
import {
  getHeadDepartment,
  filterRolesForUser,
  findMatchingSubRole,
} from "@/utils/roleUtils";

const DeleteIcon = "/assets/icons/Delete.svg";
const EyeIcon = "/assets/icons/Eye.svg";
const EditIcon = "/assets/icons/Edit.svg";
const PlusIcon = "/assets/icons/plus.svg";
const ActiveUserIcon = "/assets/icons/activeUser.svg";
const InactiveUserIcon = "/assets/icons/InactiveUser.svg";

const TABLE_COLS = ["Sr No.", "Name", "Email", "Phone", "Role", "Approval", "Joined", "Actions"];

export default function SystemUsersPage() {
  const {
    users,
    pagination,
    loading,
    getUsers,
    getUserById,
    addUser,
    editUser,
    deleteUser,
    selectedUser,
    detailLoading,
    clearSelectedUser,
    userCredits,
    creditsLoading,
    addCredits,
    toggleUserActive,
    updateApproval,
    assignRole,
  } = useSystemUsers();

  const authState = useSelector((state) => state.auth);
  const currentUser = authState?.user;

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [allRoles, setAllRoles] = useState([]);
  const [allDepartments, setAllDepartments] = useState([]);
  const [allLocations, setAllLocations] = useState([]);

  const currentUserRoleName =
    currentUser?.trader_master_role ||
    currentUser?.role ||
    currentUser?.roles?.name ||
    authState?.allRoles?.[currentUser?.role_id] ||
    allRoles.find((r) => r.id === currentUser?.role_id)?.name ||
    "";

  const headDept = getHeadDepartment(currentUserRoleName);
  const isHeadUser = Boolean(headDept);

  const [roleFilter, setRoleFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");

  // Number Masking setting
  const [numberMaskingActive, setNumberMaskingActive] = useState(true);

  // Modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [creditTarget, setCreditTarget] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [roleTarget, setRoleTarget] = useState(null);
  const [roleLoading, setRoleLoading] = useState(false);
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [editUserTarget, setEditUserTarget] = useState(null);
  const [addUserLoading, setAddUserLoading] = useState(false);

  // Permissions (Lunar Wolf's useHasPermission accepts a single string)
  const canAddUser = useHasPermission("create_user");
  const canEditUser = useHasPermission("edit_user");
  const canDeleteUser = useHasPermission("delete_user");
  const canAddCredits = useHasPermission("add_credits");
  const hasHrmsOfficePerm = useHasPermission("hrms_office_location");
  const hasOfficeLocPerm = useHasPermission("office_location");
  const canViewLocation = hasHrmsOfficePerm || hasOfficeLocPerm;

  const handleAddUserSubmit = async (payload) => {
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

  useHeaderContent(
    () => (
      <>
        <div className="hide-on-mobile">
          <CommonSearch
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value.trimStart())}
          />
        </div>
        {canAddUser && (
          <button
            className={styles.addBtn}
            onClick={() => {
              setEditUserTarget(null);
              setAddUserOpen(true);
            }}
          >
            Add Employee
          </button>
        )}
      </>
    ),
    [search, canAddUser]
  );

  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;
  const authStateRef = useRef(authState);
  authStateRef.current = authState;

  // Load roles, departments, office locations once on mount
  useEffect(() => {
    fetchAllRoles()
      .then((roles) => {
        setAllRoles(roles);

        const u = currentUserRef.current;
        const userRoleId = u?.role_id;
        const userRoleObj = roles.find((r) => r.id === userRoleId);
        const roleName =
          u?.trader_master_role ||
          u?.role ||
          u?.roles?.name ||
          authStateRef.current?.allRoles?.[userRoleId] ||
          userRoleObj?.name ||
          "";

        const headD = getHeadDepartment(roleName);
        if (headD) {
          const subRole = findMatchingSubRole(headD, roles);
          if (subRole) {
            setRoleFilter(subRole.id);
          }
        }
      })
      .catch(() => {});

    fetchDepartmentsList()
      .then(setAllDepartments)
      .catch(() => {});

    fetchOfficeLocationsList()
      .then(setAllLocations)
      .catch(() => {});
  }, []);

  // Load number masking setting using Lunar Wolf's helper
  useEffect(() => {
    getNumberMaskingSetting(currentUserRoleName)
      .then((maskingEnabled) => setNumberMaskingActive(maskingEnabled))
      .catch(() => setNumberMaskingActive(true));
  }, [currentUserRoleName]);

  const displayedRoles = useMemo(
    () => filterRolesForUser(currentUserRoleName, allRoles),
    [currentUserRoleName, allRoles]
  );

  const defaultHeadRoleId = useMemo(
    () =>
      isHeadUser
        ? findMatchingSubRole(headDept, allRoles)?.id || displayedRoles[0]?.id || ""
        : "",
    [isHeadUser, headDept, allRoles, displayedRoles]
  );

  useEffect(() => {
    if (
      isHeadUser &&
      defaultHeadRoleId &&
      (!roleFilter || !displayedRoles.some((r) => r.id === roleFilter))
    ) {
      setRoleFilter(defaultHeadRoleId);
    }
  }, [isHeadUser, defaultHeadRoleId, displayedRoles, roleFilter]);

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch((prev) => (prev !== search ? search : prev));
      if (search) setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const loadUsers = useCallback(() => {
    getUsers({
      page,
      limit: 10,
      search: debouncedSearch || undefined,
      role_id: roleFilter || undefined,
      department: departmentFilter || undefined,
      hrms_office_location_id: locationFilter || undefined,
      office_location_id: locationFilter || undefined,
      exclude_role_name: "user",
      sort_by: "created_at",
      sort_order: "desc",
    });
  }, [page, debouncedSearch, roleFilter, departmentFilter, locationFilter, getUsers]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleView = async (id) => {
    setDetailOpen(true);
    await getUserById(id);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    const ok = await deleteUser(deleteTarget.id);
    setDeleteLoading(false);
    setDeleteTarget(null);
    if (ok) {
      if (users.length === 1 && page > 1) {
        setPage((p) => Math.max(1, p - 1));
      } else {
        loadUsers();
      }
    }
  };

  const handleStatusSubmit = async (newStatus) => {
    if (!statusTarget) return;
    setStatusLoading(true);
    await updateApproval(statusTarget.id, newStatus);
    setStatusLoading(false);
    setStatusTarget(null);
  };

  const handleAction = (key, user) => {
    if (key === "view") handleView(user.id);
    if (key === "edit") setEditUserTarget(user);
    if (key === "update_status") setStatusTarget(user);
    if (key === "add_credits") setCreditTarget(user);
    if (key === "assign_role") setRoleTarget(user);
    if (key === "active_on") toggleUserActive(user.id, false);
    if (key === "active_off") toggleUserActive(user.id, true);
    if (key === "delete") setDeleteTarget(user);
  };

  const buildActions = (user) =>
    [
      { key: "view", label: "View", icon: EyeIcon },
      canEditUser && { key: "edit", label: "Edit", icon: EditIcon },
      canEditUser && { key: "update_status", label: "Update Status", icon: EditIcon },
      canAddCredits &&
        user.roles?.name?.toLowerCase().trim() === "user" && {
          key: "add_credits",
          label: "Add Credits",
          icon: PlusIcon,
        },
      canEditUser && {
        key: user.is_active ? "active_off" : "active_on",
        label: user.is_active ? "Inactive" : "Active",
        icon: user.is_active ? InactiveUserIcon : ActiveUserIcon,
      },
      canDeleteUser && { key: "delete", label: "Delete", icon: DeleteIcon, variant: "danger" },
    ].filter(Boolean);

  const hasActiveFilters =
    (!isHeadUser && (roleFilter || departmentFilter || (canViewLocation && locationFilter))) ||
    (isHeadUser &&
      ((defaultHeadRoleId && roleFilter !== defaultHeadRoleId) ||
        departmentFilter ||
        (canViewLocation && locationFilter)));

  return (
    <div className={styles.systemUsersPage}>
      <div className={styles.filtersBar}>
        <label className={styles.filterLabel}>
          Role
          <select
            className={styles.filterSelect}
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
          >
            {!isHeadUser && <option value="">All Roles</option>}
            {displayedRoles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.filterLabel}>
          Department
          <select
            className={styles.filterSelect}
            value={departmentFilter}
            onChange={(e) => {
              setDepartmentFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Departments</option>
            {allDepartments.map((dept) => (
              <option key={dept.id || dept.value} value={dept.value}>
                {dept.label}
              </option>
            ))}
          </select>
        </label>

        {canViewLocation && (
          <label className={styles.filterLabel}>
            Location
            <select
              className={styles.filterSelect}
              value={locationFilter}
              onChange={(e) => {
                setLocationFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Locations</option>
              {allLocations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name || loc.location || loc.office_name || loc.title || loc.id}
                </option>
              ))}
            </select>
          </label>
        )}

        <button
          type="button"
          className={styles.refreshBtn}
          onClick={loadUsers}
          disabled={loading}
          title="Refresh employees list"
        >
          <RefreshCw size={14} className={loading ? styles.spin : ""} />
          <span>{loading ? "Refreshing..." : "Refresh"}</span>
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            className={styles.clearBtn}
            onClick={() => {
              setRoleFilter(isHeadUser ? defaultHeadRoleId : "");
              setDepartmentFilter("");
              setLocationFilter("");
              setPage(1);
            }}
          >
            Clear Filter
          </button>
        )}
      </div>

      <div className={styles.tableArea}>
        <CommonTable
          columns={TABLE_COLS}
          loading={loading}
          emptyMessage="No system users found"
          emptyDescription="Try adjusting your search or filters."
          rows={users.map((user, idx) => [
            (page - 1) * 10 + idx + 1,
            <div className={styles.nameCell} key={user.id}>
              <div className={styles.avatar}>
                {(user.first_name?.[0] || "U").toUpperCase()}
              </div>
              <span>
                {user.first_name} {user.last_name}
              </span>
            </div>,
            user.email || "—",
            <PhoneCallLink
              key={`p-${user.id}`}
              phoneNumber={user.phone_number}
              mask={numberMaskingActive}
            />,
            <span key={`r-${user.id}`} className={styles.roleBadge}>
              {user.roles?.name || "—"}
            </span>,
            <span
              key={`a-${user.id}`}
              className={`${styles.approvalBadge} ${styles[user.approval_status] || ""}`}
            >
              {user.approval_status || "—"}
            </span>,
            user.created_at ? new Date(user.created_at).toLocaleDateString("en-GB") : "—",
            <Dropdown
              key={`d-${user.id}`}
              actions={buildActions(user)}
              onSelect={(key) => handleAction(key, user)}
            />,
          ])}
        />
      </div>

      <div className={styles.paginationWrapper}>
        {!loading && pagination.total > 10 && (
          <PagePagination
            currentPage={page}
            totalPages={pagination.total_pages || Math.ceil(pagination.total / 10)}
            itemsPerPage={10}
            totalItems={pagination.total}
            onPageChange={setPage}
          />
        )}
      </div>

      {detailOpen && (
        <UserDetailModal
          user={selectedUser}
          userCredits={userCredits}
          creditsLoading={creditsLoading}
          onClose={() => {
            setDetailOpen(false);
            clearSelectedUser();
          }}
          loading={detailLoading}
          numberMaskingActive={numberMaskingActive}
        />
      )}

      {statusTarget && (
        <UpdateStatusModal
          user={statusTarget}
          onClose={() => setStatusTarget(null)}
          onSubmit={handleStatusSubmit}
          isLoading={statusLoading}
        />
      )}

      {deleteTarget && (
        <DeleteModal
          title="Delete User"
          description={
            <p>
              Are you sure you want to delete{" "}
              <strong>
                {deleteTarget.first_name} {deleteTarget.last_name}
              </strong>
              ? This action cannot be undone.
            </p>
          }
          onClose={() => setDeleteTarget(null)}
          onDelete={handleDeleteConfirm}
          isLoading={deleteLoading}
        />
      )}

      {creditTarget && (
        <AddCreditModal
          user={creditTarget}
          onClose={() => setCreditTarget(null)}
          onSubmit={async (amount, description) => {
            const ok = await addCredits(creditTarget.id, amount, description);
            if (ok) setCreditTarget(null);
            return ok;
          }}
          isLoading={creditsLoading}
        />
      )}

      {roleTarget && (
        <AssignRoleModal
          user={roleTarget}
          onClose={() => setRoleTarget(null)}
          onSubmit={async (roleId) => {
            setRoleLoading(true);
            const ok = await assignRole(roleTarget.id, roleId);
            setRoleLoading(false);
            if (ok) {
              setRoleTarget(null);
              loadUsers();
            }
          }}
          isLoading={roleLoading}
        />
      )}

      {(addUserOpen || editUserTarget) && (
        <AddUserModal
          onClose={() => {
            setAddUserOpen(false);
            setEditUserTarget(null);
          }}
          onSubmit={handleAddUserSubmit}
          isLoading={addUserLoading}
          user={editUserTarget}
        />
      )}
    </div>
  );
}
