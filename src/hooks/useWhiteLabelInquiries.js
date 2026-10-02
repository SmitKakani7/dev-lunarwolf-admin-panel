"use client";
import { useState, useCallback } from "react";
import {
  fetchWhiteLabelInquiries,
  fetchWhiteLabelMetrics,
  updateWhiteLabelStatus,
  updateWhiteLabelNotes,
  deleteWhiteLabelInquiry,
  fetchAllWhiteLabelInquiriesForExport,
} from "@/api/supabaseWhiteLabelInquiries";
import { toast } from "sonner";
import * as XLSX from "xlsx";

export function useWhiteLabelInquiries() {
  const [inquiries, setInquiries] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [metrics, setMetrics] = useState({
    total: 0,
    unread: 0,
    inDiscussion: 0,
    highValue: 0,
  });

  const getMetrics = useCallback(async () => {
    setMetricsLoading(true);
    try {
      const stats = await fetchWhiteLabelMetrics();
      setMetrics(stats);
    } catch (e) {
      console.error("Failed to fetch metrics:", e);
    } finally {
      setMetricsLoading(false);
    }
  }, []);

  const getInquiries = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const res = await fetchWhiteLabelInquiries(params);
      setInquiries(res.data);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      toast.error(e.message || "Failed to load white-label inquiries");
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
      const updated = await updateWhiteLabelStatus(id, status);
      toast.success(`Inquiry status updated to ${status.replace(/_/g, " ")}`);
      // Update local state smoothly
      setInquiries((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
      // Refresh metrics in background
      getMetrics();
      return updated;
    } catch (e) {
      toast.error(e.message || "Failed to update inquiry status");
      return null;
    } finally {
      setUpdating(false);
    }
  }, [getMetrics]);

  const saveNotes = useCallback(async (id, adminNotes) => {
    setSavingNotes(true);
    try {
      const updated = await updateWhiteLabelNotes(id, adminNotes);
      toast.success("Internal notes saved successfully");
      setInquiries((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, admin_notes: adminNotes } : item
        )
      );
      return updated;
    } catch (e) {
      toast.error(e.message || "Failed to save internal notes");
      return null;
    } finally {
      setSavingNotes(false);
    }
  }, []);

  const removeInquiry = useCallback(async (id) => {
    setDeleting(true);
    try {
      await deleteWhiteLabelInquiry(id);
      toast.success("Inquiry deleted successfully");
      setInquiries((prev) => prev.filter((item) => item.id !== id));
      getMetrics();
      return true;
    } catch (e) {
      toast.error(e.message || "Failed to delete inquiry");
      return false;
    } finally {
      setDeleting(false);
    }
  }, [getMetrics]);

  const exportToCSV = useCallback(async (filterParams = {}) => {
    setExporting(true);
    try {
      toast.loading("Preparing CSV export...", { id: "export-csv" });
      const records = await fetchAllWhiteLabelInquiriesForExport(filterParams);

      if (!records || records.length === 0) {
        toast.error("No inquiries found to export", { id: "export-csv" });
        return;
      }

      const rows = records.map((r, idx) => ({
        "Sr No": idx + 1,
        "Received Date": r.created_at ? new Date(r.created_at).toLocaleString("en-GB") : "N/A",
        "Company Name": r.company_name || "",
        "Contact Person": r.full_name || "",
        "Phone / WhatsApp": r.phone || "",
        "WhatsApp Direct Link": r.phone ? `https://wa.me/${String(r.phone).replace(/\D/g, "")}` : "",
        "Country": r.country || "",
        "Website": r.website || "",
        "Business Type": r.business_type || "",
        "Active User Scale": r.active_users || "",
        "Selected Capabilities": Array.isArray(r.capabilities)
          ? r.capabilities.join(", ")
          : r.capabilities || "",
        "Status": r.status || "unread",
        "Admin Notes / Logs": r.admin_notes || "",
        "Client Message": r.message || "",
      }));

      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "WhiteLabelInquiries");

      // Auto-fit column widths
      const colWidths = [
        { wch: 6 },  // Sr No
        { wch: 20 }, // Date
        { wch: 26 }, // Company Name
        { wch: 22 }, // Contact Person
        { wch: 18 }, // Phone
        { wch: 30 }, // WA Link
        { wch: 16 }, // Country
        { wch: 24 }, // Website
        { wch: 20 }, // Business Type
        { wch: 18 }, // Active Users
        { wch: 35 }, // Capabilities
        { wch: 14 }, // Status
        { wch: 30 }, // Admin Notes
        { wch: 40 }, // Message
      ];
      worksheet["!cols"] = colWidths;

      const dateStr = new Date().toISOString().split("T")[0];
      XLSX.writeFile(workbook, `White_Label_Inquiries_${dateStr}.xlsx`);
      toast.success(`Exported ${rows.length} inquiries successfully!`, { id: "export-csv" });
    } catch (e) {
      console.error("Export error:", e);
      toast.error(e.message || "Failed to export CSV", { id: "export-csv" });
    } finally {
      setExporting(false);
    }
  }, []);

  return {
    inquiries,
    total,
    totalPages,
    loading,
    metricsLoading,
    updating,
    savingNotes,
    deleting,
    exporting,
    metrics,
    getInquiries,
    getMetrics,
    changeStatus,
    saveNotes,
    removeInquiry,
    exportToCSV,
  };
}
