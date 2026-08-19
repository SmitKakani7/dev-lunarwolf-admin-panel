"use client";
import { useState, useCallback } from "react";
import { fetchSubscribers, createSubscriber, updateSubscriber, deleteSubscriber } from "@/api/supabaseNewsletter";
import { toast } from "sonner";

export function useNewsletter() {
  const [subscribers, setSubscribers] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const getSubscribers = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const res = await fetchSubscribers(params);
      setSubscribers(res.data);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      toast.error(e.message || "Failed to load subscribers");
      setSubscribers([]);
      setTotal(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, []);

  const addSubscriber = useCallback(async (email) => {
    setSaving(true);
    try {
      await createSubscriber({ email });
      toast.success("Subscriber added successfully");
      return true;
    } catch (e) {
      toast.error(e.message || "Failed to add subscriber");
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const editSubscriber = useCallback(async (id, email) => {
    setSaving(true);
    try {
      await updateSubscriber(id, { email });
      toast.success("Subscriber updated successfully");
      return true;
    } catch (e) {
      toast.error(e.message || "Failed to update subscriber");
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const removeSubscriber = useCallback(async (id) => {
    setDeleting(true);
    try {
      await deleteSubscriber(id);
      toast.success("Subscriber deleted successfully");
      return true;
    } catch (e) {
      toast.error(e.message || "Failed to delete subscriber");
      return false;
    } finally {
      setDeleting(false);
    }
  }, []);

  return {
    subscribers,
    total,
    totalPages,
    loading,
    saving,
    deleting,
    getSubscribers,
    addSubscriber,
    editSubscriber,
    removeSubscriber,
  };
}
