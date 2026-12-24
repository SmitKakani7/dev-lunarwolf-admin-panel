"use client";
import { useState, useCallback } from "react";
import { fetchContactInquiries, updateInquiryStatus, deleteContactInquiry } from "@/api/supabaseContactInquiries";
import { toast } from "sonner";

export function useContactInquiries() {
  const [inquiries, setInquiries] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const getInquiries = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const res = await fetchContactInquiries(params);
      setInquiries(res.data);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      toast.error(e.message || "Failed to load contact inquiries");
      setInquiries([]);
      setTotal(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, []);

  const changeStatus = useCallback(async (id, status) => {
    setUpdating(true);
    try {
      await updateInquiryStatus(id, status);
      toast.success(`Inquiry marked as ${status}`);
      return true;
    } catch (e) {
      toast.error(e.message || "Failed to update status");
      return false;
    } finally {
      setUpdating(false);
    }
  }, []);

  const removeInquiry = useCallback(async (id) => {
    setDeleting(true);
    try {
      await deleteContactInquiry(id);
      toast.success("Inquiry deleted successfully");
      return true;
    } catch (e) {
      toast.error(e.message || "Failed to delete inquiry");
      return false;
    } finally {
      setDeleting(false);
    }
  }, []);

  return {
    inquiries,
    total,
    totalPages,
    loading,
    updating,
    deleting,
    getInquiries,
    changeStatus,
    removeInquiry,
  };
}
