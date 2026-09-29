"use client";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import {
  fetchUsersFromSupabase,
  fetchUserByIdFromSupabase,
  deleteUserFromSupabase,
  updateUserApprovalStatus,
  updateUserActiveStatus,
  updateUserEmailVerifiedStatus,
  updateUserPhoneVerifiedStatus,
  fetchUserCredits,
  addCreditsToUser,
  fetchCreditsByUserIds,
  assignRoleToUser,
} from "@/api/supabaseUsers";

export function useUsers() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, total_pages: 0 });
  const [loading, setLoading] = useState(false);
  const [userCreditMap, setUserCreditMap] = useState({}); // { [userId]: available_credits }

  const [selectedUser, setSelectedUser] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [userCredits, setUserCredits] = useState(null);
  const [creditsLoading, setCreditsLoading] = useState(false);

  const getUsers = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const result = await fetchUsersFromSupabase(params);
      setUsers(result.data);
      setPagination({ total: result.total, total_pages: result.total_pages });

      // fetch credits for all users in this page
      if (result.data.length > 0) {
        const map = {};
        result.data.forEach((u) => {
          if (u.available_credits !== undefined || u.total_credits !== undefined) {
            map[u.id] = {
              available: u.available_credits ?? 0,
              total: u.total_credits ?? 0,
            };
          }
        });

        const missingIds = result.data
          .filter((u) => u.available_credits === undefined && u.total_credits === undefined)
          .map((u) => u.id);

        if (missingIds.length > 0) {
          const creditRows = await fetchCreditsByUserIds(missingIds);
          creditRows.forEach((row) => {
            map[row.user_id] = {
              available: row.available_credits ?? 0,
              total: row.total_credits ?? 0,
            };
          });
        }
        setUserCreditMap(map);
      } else {
        setUserCreditMap({});
      }
    } catch (err) {
      toast.error(err.message || "Failed to fetch users");
    } finally {
      setLoading(false);
    }
  }, []);

  const getUserById = useCallback(async (id) => {
    setDetailLoading(true);
    setUserCredits(null);
    try {
      const [user, credits] = await Promise.all([
        fetchUserByIdFromSupabase(id),
        fetchUserCredits(id),
      ]);
      setSelectedUser(user);
      setUserCredits(credits);
    } catch (err) {
      toast.error(err.message || "Failed to fetch user");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const deleteUser = useCallback(async (id) => {
    try {
      await deleteUserFromSupabase(id);
      setUsers((prev) => prev.filter((u) => u.id !== id));
      toast.success("User deleted");
      return true;
    } catch (err) {
      toast.error(err.message || "Failed to delete user");
      return false;
    }
  }, []);

  const approveUser = useCallback(async (id) => {
    try {
      const updated = await updateUserApprovalStatus(id, "approved");
      setSelectedUser(updated);
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, approval_status: "approved" } : u)));
      toast.success("User approved");
    } catch (err) {
      toast.error(err.message || "Failed to approve user");
    }
  }, []);

  const rejectUser = useCallback(async (id) => {
    try {
      const updated = await updateUserApprovalStatus(id, "rejected");
      setSelectedUser(updated);
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, approval_status: "rejected" } : u)));
      toast.success("User rejected");
    } catch (err) {
      toast.error(err.message || "Failed to reject user");
    }
  }, []);

  const toggleUserActive = useCallback(async (id, currentStatus) => {
    try {
      const updated = await updateUserActiveStatus(id, !currentStatus);
      setSelectedUser(updated);
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, is_active: !currentStatus } : u)));
      toast.success(`User ${!currentStatus ? "activated" : "deactivated"}`);
    } catch (err) {
      toast.error(err.message || "Failed to update status");
    }
  }, []);

  const toggleUserEmailVerified = useCallback(async (id, currentStatus) => {
    try {
      const updated = await updateUserEmailVerifiedStatus(id, !currentStatus);
      setSelectedUser((prev) => (prev?.id === id ? updated : prev));
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, is_email_verified: !currentStatus } : u)));
      toast.success(`Email set to ${!currentStatus ? "Verified" : "Unverified"}`);
    } catch (err) {
      toast.error(err.message || "Failed to update email verification status");
    }
  }, []);

  const toggleUserPhoneVerified = useCallback(async (id, currentStatus) => {
    try {
      const updated = await updateUserPhoneVerifiedStatus(id, !currentStatus);
      setSelectedUser((prev) => (prev?.id === id ? updated : prev));
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, is_phone_verified: !currentStatus } : u)));
      toast.success(`Mobile number set to ${!currentStatus ? "Verified" : "Unverified"}`);
    } catch (err) {
      toast.error(err.message || "Failed to update phone verification status");
    }
  }, []);

  const addCredits = useCallback(async (userId, amount, description = null) => {
    setCreditsLoading(true);
    try {
      const updated = await addCreditsToUser(userId, amount, description);
      setUserCredits(updated);
      // refresh credit map from supabase after API updates it
      const creditRows = await fetchCreditsByUserIds([userId]);
      if (creditRows.length) {
        setUserCreditMap((prev) => ({
          ...prev,
          [userId]: {
            available: creditRows[0].available_credits ?? 0,
            total: creditRows[0].total_credits ?? 0,
          },
        }));
      }
      toast.success(`${amount} credits added successfully`);
      return true;
    } catch (err) {
      toast.error(err.message || "Failed to add credits");
      return false;
    } finally {
      setCreditsLoading(false);
    }
  }, []);

  const updateApproval = useCallback(async (id, status) => {
    try {
      const updated = await updateUserApprovalStatus(id, status);
      setSelectedUser((prev) => prev?.id === id ? updated : prev);
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, approval_status: status } : u)));
      toast.success(`Status updated to ${status}`);
    } catch (err) {
      toast.error(err.message || "Failed to update status");
    }
  }, []);

  const assignRole = useCallback(async (userId, roleId) => {
    try {
      const updated = await assignRoleToUser(userId, roleId);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role_id: roleId } : u)));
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
    deleteUser,
    approveUser,
    rejectUser,
    toggleUserActive,
    toggleUserEmailVerified,
    toggleUserPhoneVerified,
    updateApproval,
    userCredits,
    creditsLoading,
    addCredits,
    clearSelectedUser,
    userCreditMap,
    assignRole,
  };
}
