import { useState, useCallback } from "react";
import {
  fetchEmailTemplates,
  createEmailTemplate,
  updateEmailTemplate,
  deleteEmailTemplate,
  sendEmailMessage
} from "@/api/supabaseEmailTemplates";
import { toast } from "sonner";

export function useEmailTemplates() {
  const [templates, setTemplates] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [sending, setSending] = useState(false);

  // Fetch list directly from Supabase
  const getTemplates = useCallback(async ({ search = "", category = "all", page = 1, limit = 50 } = {}) => {
    setLoading(true);
    try {
      const res = await fetchEmailTemplates({ search, category, page, limit });
      setTemplates(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      console.error("Error in useEmailTemplates:", err);
      setTemplates([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  // Create template in Supabase
  const addTemplate = async (templateData) => {
    setSaving(true);
    try {
      const newTemplate = await createEmailTemplate(templateData);
      toast.success("Email template created successfully!");
      setTemplates(prev => [newTemplate, ...prev]);
      setTotal(prev => prev + 1);
      return { success: true, data: newTemplate };
    } catch (err) {
      console.error("Failed to add template:", err);
      toast.error(err.message || "Failed to create email template.");
      return { success: false, error: err };
    } finally {
      setSaving(false);
    }
  };

  // Update template in Supabase
  const editTemplate = async (id, templateData) => {
    setSaving(true);
    try {
      const updated = await updateEmailTemplate(id, templateData);
      toast.success("Email template updated successfully!");
      setTemplates(prev => prev.map(t => (t.id === id ? { ...t, ...updated } : t)));
      return { success: true, data: updated };
    } catch (err) {
      console.error("Failed to update template:", err);
      toast.error(err.message || "Failed to update email template.");
      return { success: false, error: err };
    } finally {
      setSaving(false);
    }
  };

  // Delete template from Supabase
  const removeTemplate = async (id) => {
    setDeleting(true);
    try {
      await deleteEmailTemplate(id);
      toast.success("Email template deleted successfully!");
      setTemplates(prev => prev.filter(t => t.id !== id));
      setTotal(prev => Math.max(0, prev - 1));
      return { success: true };
    } catch (err) {
      console.error("Failed to delete template:", err);
      toast.error(err.message || "Failed to delete email template.");
      return { success: false, error: err };
    } finally {
      setDeleting(false);
    }
  };

  // Dispatch Email
  const sendEmail = async (emailPayload) => {
    setSending(true);
    try {
      const res = await sendEmailMessage(emailPayload);
      toast.success("Email dispatched successfully!");
      return { success: true, data: res };
    } catch (err) {
      toast.error(err.message || "Failed to send email message.");
      return { success: false, error: err };
    } finally {
      setSending(false);
    }
  };

  return {
    templates,
    total,
    totalPages,
    loading,
    saving,
    deleting,
    sending,
    getTemplates,
    addTemplate,
    editTemplate,
    removeTemplate,
    sendEmail
  };
}
