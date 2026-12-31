"use client";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import {
  fetchSystemUsersFromSupabase,
  fetchSystemUserByIdFromSupabase,
  deleteSystemUser,
  updateSystemUserApproval,
  updateSystemUserActive,
  fetchSystemUserCredits,
  addSystemUserCredits,
  assignRoleToSystemUser,
  createSystemUser,
  updateSystemUser,
} from "@/api/supabaseSystemUsers";

export function useSystemUsers() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, total_pages: 0 });
  const [loading, setLoading] = useState(false);

  const [selectedUser, setSelectedUser] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [userCredits, setUserCredits] = useState(null);
  const [creditsLoading, setCreditsLoading] = useState(false);

  const getUsers = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const result = await fetchSystemUsersFromSupabase(params);
      setUsers(result.data);
      setPagination({ total: result.total, total_pages: result.total_pages });
    } catch (err) {
      toast.error(err.message || "Failed to fetch system users");
    } finally {
      setLoading(false);
    }
  }, []);

  const getUserById = useCallback(async (id) => {
    setDetailLoading(true);
    setUserCredits(null);
    try {
      const [user, credits] = await Promise.all([
        fetchSystemUserByIdFromSupabase(id),
        fetchSystemUserCredits(id),
      ]);
      setSelectedUser(user);
      setUserCredits(credits);
    } catch (err) {
      toast.error(err.message || "Failed to fetch user");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const addUser = useCallback(async (payload) => {
    try {
      await createSystemUser(payload);
      toast.success("Employee created successfully");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to create employee");
      return false;
    }
  }, []);

  const editUser = useCallback(async (id, payload) => {
    try {
      await updateSystemUser(id, payload);
      toast.success("Employee updated successfully");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to update employee");
      return false;
    }
  }, []);

  const deleteUser = useCallback(async (id) => {
    try {
      await deleteSystemUser(id);
      setUsers((prev) => prev.filter((u) => u.id !== id));
      toast.success("User deleted");
      return true;
    } catch (err) {
      toast.error(err.message || "Failed to delete user");
      return false;
    }
  }, []);

  const toggleUserActive = useCallback(async (id, currentStatus) => {
    try {
      const updated = await updateSystemUserActive(id, !currentStatus);
      setSelectedUser((prev) => (prev?.id === id ? updated : prev));
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, is_active: !currentStatus } : u))
      );
      toast.success(`User ${!currentStatus ? "activated" : "deactivated"}`);
    } catch (err) {
      toast.error(err.message || "Failed to update status");
    }
  }, []);

  const updateApproval = useCallback(async (id, status) => {
    try {
      const updated = await updateSystemUserApproval(id, status);
      setSelectedUser((prev) => (prev?.id === id ? updated : prev));
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, approval_status: status } : u))
      );
      toast.success(`Status updated to ${status}`);
    } catch (err) {
      toast.error(err.message || "Failed to update status");
    }
  }, []);

  const addCredits = useCallback(async (userId, amount, description = null) => {
    setCreditsLoading(true);
    try {
      const updated = await addSystemUserCredits(userId, amount, description);
      setUserCredits(updated);
      toast.success(`${amount} credits added successfully`);
      return true;
    } catch (err) {
      toast.error(err.message || "Failed to add credits");
      return false;
    } finally {
      setCreditsLoading(false);
    }
  }, []);

  const assignRole = useCallback(async (userId, roleId) => {
    try {
      const updated = await assignRoleToSystemUser(userId, roleId);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? { ...u, role_id: roleId, roles: updated?.roles || u.roles }
            : u
        )
      );
      toast.success("Role assigned successfully");
      return true;
    } catch (err) {
      toast.error(err.message || "Failed to assign role");
      return false;
    }
  }, []);

  const clearSelectedUser = useCallback(() => {
    setSelectedUser(null);
    setUserCredits(null);
  }, []);

  return {
    users,
    pagination,
    loading,
    getUsers,
    selectedUser,
    detailLoading,
    getUserById,
    addUser,
    editUser,
    deleteUser,
    toggleUserActive,
    updateApproval,
    userCredits,
    creditsLoading,
    addCredits,
    clearSelectedUser,
    assignRole,
  };
}
