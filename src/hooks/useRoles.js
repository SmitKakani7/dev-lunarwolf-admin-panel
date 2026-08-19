"use client";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import {
  fetchRolesFromSupabase,
  createRole,
  updateRole,
  deleteRoleFromSupabase,
  fetchUsersWithRoles,
  createUserWithRole,
  updateUserRole,
  updateUserWithRole,
  deleteUserFromRoleManagement,
} from "@/api/supabaseRoles";
import { fetchCreditsByUserIds, updateUserActiveStatus } from "@/api/supabaseUsers";

export function useRoles() {
  const [roles, setRoles]           = useState([]);
  const [rolePagination, setRolePagination] = useState({ total: 0, total_pages: 0 });
  const [rolesLoading, setRolesLoading]     = useState(false);

  const [roleUsers, setRoleUsers]           = useState([]);
  const [userPagination, setUserPagination] = useState({ total: 0, total_pages: 0 });
  const [usersLoading, setUsersLoading]     = useState(false);

  // ── Roles ──────────────────────────────────────────────────────────────────

  const getRoles = useCallback(async (params = {}) => {
    setRolesLoading(true);
    try {
      const result = await fetchRolesFromSupabase(params);
      setRoles(result.data);
      setRolePagination({ total: result.total, total_pages: result.total_pages });
    } catch (err) {
      toast.error(err.message || "Failed to fetch roles");
    } finally {
      setRolesLoading(false);
    }
  }, []);

  const addRole = useCallback(async (payload) => {
    try {
      const created = await createRole(payload);
      setRoles((prev) => [created, ...prev]);
      setRolePagination((prev) => ({ ...prev, total: prev.total + 1 }));
      toast.success("Role created");
      return true;
    } catch (err) {
      toast.error(err.message || "Failed to create role");
      return false;
    }
  }, []);

  const editRole = useCallback(async (id, payload) => {
    try {
      const updated = await updateRole(id, payload);
      setRoles((prev) => prev.map((r) => (r.id === id ? updated : r)));
      toast.success("Role updated");
      return true;
    } catch (err) {
      toast.error(err.message || "Failed to update role");
      return false;
    }
  }, []);

  const removeRole = useCallback(async (id) => {
    try {
      await deleteRoleFromSupabase(id);
      setRoles((prev) => prev.filter((r) => r.id !== id));
      setRolePagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      toast.success("Role deleted");
    } catch (err) {
      toast.error(err.message || "Failed to delete role");
    }
  }, []);

  // ── Users ──────────────────────────────────────────────────────────────────

  const getRoleUsers = useCallback(async (params = {}) => {
    setUsersLoading(true);
    try {
      const result = await fetchUsersWithRoles(params);
      const fetchedUsers = result.data || [];
      
      let usersWithCredits = fetchedUsers;
      if (fetchedUsers.length > 0) {
        const ids = fetchedUsers.map((u) => u.id);
        const creditRows = await fetchCreditsByUserIds(ids);
        const creditMap = {};
        const totalCreditMap = {};
        creditRows.forEach((row) => {
          creditMap[row.user_id] = row.available_credits ?? 0;
          totalCreditMap[row.user_id] = row.total_credits ?? 0;
        });
        usersWithCredits = fetchedUsers.map((u) => ({
          ...u,
          credits: creditMap[u.id] ?? 0,
          total_credits: totalCreditMap[u.id] ?? 0,
        }));
      }

      setRoleUsers(usersWithCredits);
      setUserPagination({ total: result.total, total_pages: result.total_pages });
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to fetch users");
    } finally {
      setUsersLoading(false);
    }
  }, []);

  const addUser = useCallback(async (payload) => {
    try {
      const created = await createUserWithRole(payload);
      setRoleUsers((prev) => [created, ...prev]);
      setUserPagination((prev) => ({ ...prev, total: prev.total + 1 }));
      toast.success("User created successfully");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to create user");
      return false;
    }
  }, []);

  const editUser = useCallback(async (id, payload) => {
    try {
      const updated = await updateUserWithRole(id, payload);
      setRoleUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, ...payload, ...(updated || {}) } : u))
      );
      toast.success("User updated successfully");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to update user");
      return false;
    }
  }, []);

  const changeUserRole = useCallback(async (userId, roleId) => {
    try {
      await updateUserRole(userId, roleId);
      setRoleUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role_id: roleId } : u))
      );
      toast.success("Role updated");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to update role");
      return false;
    }
  }, []);

  const removeUser = useCallback(async (id) => {
    try {
      await deleteUserFromRoleManagement(id);
      setRoleUsers((prev) => prev.filter((u) => u.id !== id));
      setUserPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      toast.success("User deleted");
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to delete user");
    }
  }, []);

  const toggleUserActive = useCallback(async (id, currentStatus) => {
    try {
      const nextStatus = !currentStatus;
      await updateUserActiveStatus(id, nextStatus);
      setRoleUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, is_active: nextStatus } : u))
      );
      toast.success(`User ${nextStatus ? "activated" : "deactivated"}`);
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to update status");
      return false;
    }
  }, []);

  return {
    // roles
    roles, rolePagination, rolesLoading,
    getRoles, addRole, editRole, removeRole,
    // users
    roleUsers, userPagination, usersLoading,
    getRoleUsers, addUser, editUser, changeUserRole, removeUser, toggleUserActive,
  };
}
