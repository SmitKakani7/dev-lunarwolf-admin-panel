"use client";
import { useState, useCallback } from "react";
import {
  fetchBrokers,
  fetchBrokerCategories,
  createBroker,
  updateBroker,
  upsertBroker as apiUpsertBroker,
  deleteBroker,
  uploadBrokerLogo,
  toggleBrokerActive,
} from "@/api/supabaseBrokers";
import { toast } from "sonner";

export function useBrokers() {
  const [brokers, setBrokers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const getCategories = useCallback(async () => {
    try {
      const list = await fetchBrokerCategories();
      setCategories(Array.isArray(list) ? list : []);
    } catch {
      setCategories([]);
    }
  }, []);

  const getBrokers = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const res = await fetchBrokers(params);
      setBrokers(res.data);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      toast.error(e.message || "Failed to load brokers");
      setBrokers([]);
      setTotal(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleBrokerStatus = useCallback(async (id, currentStatus) => {
    const nextStatus = !currentStatus;
    setTogglingId(id);

    // Optimistic UI update
    setBrokers((prev) =>
      prev.map((b) => (b.id === id ? { ...b, is_active: nextStatus } : b))
    );

    try {
      await toggleBrokerActive(id, nextStatus);
      toast.success(`Broker ${nextStatus ? "activated" : "deactivated"} successfully`);
      return true;
    } catch (e) {
      // Rollback on error
      setBrokers((prev) =>
        prev.map((b) => (b.id === id ? { ...b, is_active: currentStatus } : b))
      );
      toast.error(e.message || "Failed to update broker status");
      return false;
    } finally {
      setTogglingId(null);
    }
  }, []);

  const saveBroker = useCallback(async (brokerData, logoFile = null) => {
    setSaving(true);
    try {
      let logoUrl = brokerData.logo || "";

      if (logoFile && typeof logoFile !== "string") {
        const uploadedUrl = await uploadBrokerLogo(logoFile);
        if (uploadedUrl) {
          logoUrl = uploadedUrl;
        }
      }

      await apiUpsertBroker({
        ...brokerData,
        logo: logoUrl,
      });

      toast.success("Broker saved successfully");
      getCategories();
      return true;
    } catch (e) {
      toast.error(e.message || "Failed to save broker");
      return false;
    } finally {
      setSaving(false);
    }
  }, [getCategories]);

  const addBroker = useCallback(async (brokerData, logoFile = null) => {
    return saveBroker(brokerData, logoFile);
  }, [saveBroker]);

  const editBroker = useCallback(async (id, brokerData, logoFile = null) => {
    return saveBroker({ ...brokerData, id }, logoFile);
  }, [saveBroker]);

  const removeBroker = useCallback(async (id) => {
    setDeleting(true);
    try {
      await deleteBroker(id);
      toast.success("Broker deleted successfully");
      getCategories();
      return true;
    } catch (e) {
      toast.error(e.message || "Failed to delete broker");
      return false;
    } finally {
      setDeleting(false);
    }
  }, [getCategories]);

  return {
    brokers,
    categories,
    total,
    totalPages,
    loading,
    saving,
    deleting,
    togglingId,
    getCategories,
    getBrokers,
    addBroker,
    editBroker,
    upsertBroker: saveBroker,
    removeBroker,
    toggleBrokerStatus,
  };
}
