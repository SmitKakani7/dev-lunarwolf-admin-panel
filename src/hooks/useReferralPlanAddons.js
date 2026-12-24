"use client";

import { useState, useCallback, useEffect } from "react";
import { referralPlanAddonService } from "@/services/referralPlanAddonService";
import { supabase } from "@/lib/supabaseClient";
import { toast } from "sonner";

/**
 * Main hook for managing Referral Plan Addon records list & operations.
 * Pure JavaScript hook with built-in user details resolution and optimistic updates.
 */
export function useReferralPlanAddons(
  initialPage = 1,
  initialLimit = 20,
  initialIsActive = "ALL"
) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(initialPage);
  const [limit, setLimit] = useState(initialLimit);
  const [isActiveFilter, setIsActiveFilter] = useState(initialIsActive);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userMap, setUserMap] = useState({});

  /**
   * Helper to fetch user details (first_name, last_name, email)
   * for an array of user_ids from Supabase.
   */
  const resolveUserDetails = useCallback(async (records) => {
    if (!Array.isArray(records) || records.length === 0) return;
    const userIds = Array.from(new Set(records.map((r) => r.user_id).filter(Boolean)));
    if (userIds.length === 0) return;

    try {
      const { data, error } = await supabase
        .from("users")
        .select("id, first_name, last_name, email")
        .in("id", userIds);

      if (!error && Array.isArray(data)) {
        setUserMap((prev) => {
          const updated = { ...prev };
          data.forEach((u) => {
            updated[u.id] = u;
          });
          return updated;
        });
      }
    } catch (err) {
      console.warn("Could not batch resolve users for plan addons:", err?.message);
    }
  }, []);

  /**
   * Fetch paginated list of records
   */
  const fetchList = useCallback(
    async (p = page, l = limit, active = isActiveFilter) => {
      setLoading(true);
      setError(null);
      try {
        let activeParam;
        if (active !== "ALL" && active !== undefined && active !== null) {
          activeParam =
            active === true || active === "true" || active === "active";
        }

        const res = await referralPlanAddonService.list(p, l, activeParam);
        const data = res?.data !== undefined ? res.data : res;
        const list = Array.isArray(data?.items)
          ? data.items
          : Array.isArray(data)
          ? data
          : [];
        const totalCount =
          typeof data?.total === "number"
            ? data.total
            : typeof data?.count === "number"
            ? data.count
            : list.length;

        setItems(list);
        setTotal(totalCount);

        // Resolve user names & emails for the items in this page
        resolveUserDetails(list);

        return { items: list, total: totalCount };
      } catch (err) {
        const errMsg =
          err?.response?.data?.message ||
          err?.response?.data?.detail ||
          err?.message ||
          "Failed to load referral plan add-ons";
        setError(errMsg);
        toast.error(errMsg);
        setItems([]);
        setTotal(0);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [page, limit, isActiveFilter, resolveUserDetails]
  );

  useEffect(() => {
    fetchList(page, limit, isActiveFilter);
  }, [fetchList, page, limit, isActiveFilter]);

  /**
   * Quick-toggle active status with optimistic UI update
   */
  const toggleActive = useCallback(
    async (userId, currentState) => {
      const nextState = !currentState;

      // Optimistic update
      setItems((prev) =>
        prev.map((item) =>
          item.user_id === userId ? { ...item, is_active: nextState } : item
        )
      );

      try {
        await referralPlanAddonService.update(userId, { is_active: nextState });
        toast.success(
          `Record ${nextState ? "activated" : "deactivated"} successfully`
        );
      } catch (err) {
        // Rollback on failure
        setItems((prev) =>
          prev.map((item) =>
            item.user_id === userId ? { ...item, is_active: currentState } : item
          )
        );
        const errMsg =
          err?.response?.data?.message ||
          err?.response?.data?.detail ||
          err?.message ||
          "Failed to update active status";
        toast.error(errMsg);
      }
    },
    []
  );

  /**
   * Delete record
   */
  const deleteItem = useCallback(
    async (userId) => {
      try {
        await referralPlanAddonService.delete(userId);
        toast.success("Referral plan add-on deleted successfully");
        // Refetch list
        fetchList(page, limit, isActiveFilter);
        return true;
      } catch (err) {
        const errMsg =
          err?.response?.data?.message ||
          err?.response?.data?.detail ||
          err?.message ||
          "Failed to delete record";
        toast.error(errMsg);
        return false;
      }
    },
    [fetchList, page, limit, isActiveFilter]
  );

  /**
   * Create or update record
   */
  const createOrUpdateItem = useCallback(
    async (payload) => {
      try {
        const res = await referralPlanAddonService.createOrUpdate(payload);
        toast.success(
          res?.message || "Referral plan add-on credits saved successfully"
        );
        fetchList(page, limit, isActiveFilter);
        return { success: true, data: res?.data };
      } catch (err) {
        const errMsg =
          err?.response?.data?.message ||
          err?.response?.data?.detail ||
          err?.message ||
          "Failed to save record";
        toast.error(errMsg);
        return { success: false, error: errMsg };
      }
    },
    [fetchList, page, limit, isActiveFilter]
  );

  /**
   * Partial update
   */
  const updateItem = useCallback(
    async (userId, payload) => {
      try {
        const res = await referralPlanAddonService.update(userId, payload);
        toast.success(
          res?.message || "Referral plan add-on credits updated successfully"
        );
        fetchList(page, limit, isActiveFilter);
        return { success: true, data: res?.data };
      } catch (err) {
        const errMsg =
          err?.response?.data?.message ||
          err?.response?.data?.detail ||
          err?.message ||
          "Failed to update record";
        toast.error(errMsg);
        return { success: false, error: errMsg };
      }
    },
    [fetchList, page, limit, isActiveFilter]
  );

  return {
    items,
    total,
    page,
    setPage,
    limit,
    setLimit,
    isActiveFilter,
    setIsActiveFilter,
    loading,
    error,
    userMap,
    refetch: () => fetchList(page, limit, isActiveFilter),
    toggleActive,
    deleteItem,
    createOrUpdateItem,
    updateItem,
  };
}

/**
 * Fetch single user's record
 */
export function useReferralPlanAddon(userId) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchRecord = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await referralPlanAddonService.getByUserId(userId);
      setData(res?.data || res);
    } catch (err) {
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        err?.message ||
        "Failed to fetch record";
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchRecord();
  }, [fetchRecord]);

  return { data, loading, error, refetch: fetchRecord };
}

export function useCreateReferralPlanAddon() {
  const [loading, setLoading] = useState(false);

  const mutate = async (payload) => {
    setLoading(true);
    try {
      const res = await referralPlanAddonService.createOrUpdate(payload);
      toast.success(res?.message || "Saved successfully");
      return { success: true, data: res?.data };
    } catch (err) {
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        err?.message ||
        "Failed to save record";
      toast.error(errMsg);
      return { success: false, error: errMsg };
    } finally {
      setLoading(false);
    }
  };

  return { mutate, loading };
}

export function useUpdateReferralPlanAddon() {
  const [loading, setLoading] = useState(false);

  const mutate = async ({ userId, ...payload }) => {
    setLoading(true);
    try {
      const res = await referralPlanAddonService.update(userId, payload);
      toast.success(res?.message || "Updated successfully");
      return { success: true, data: res?.data };
    } catch (err) {
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        err?.message ||
        "Failed to update record";
      toast.error(errMsg);
      return { success: false, error: errMsg };
    } finally {
      setLoading(false);
    }
  };

  return { mutate, loading };
}

export function useDeleteReferralPlanAddon() {
  const [loading, setLoading] = useState(false);

  const mutate = async (userId) => {
    setLoading(true);
    try {
      const res = await referralPlanAddonService.delete(userId);
      toast.success(res?.message || "Deleted successfully");
      return { success: true, data: res?.data };
    } catch (err) {
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        err?.message ||
        "Failed to delete record";
      toast.error(errMsg);
      return { success: false, error: errMsg };
    } finally {
      setLoading(false);
    }
  };

  return { mutate, loading };
}

