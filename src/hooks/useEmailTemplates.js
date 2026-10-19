import { useState, useCallback } from "react";
import {
  fetchEmailTemplates,
  createEmailTemplate,
  updateEmailTemplate,
  deleteEmailTemplate,
  fetchEmailCredentials,
  createEmailCredential,
  updateEmailCredential,
  deleteEmailCredential,
  testEmailCredential,
  setDefaultEmailCredential,
  fetchEmailSendLogs,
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
  const [testingCredential, setTestingCredential] = useState(false);
  const [settingDefault, setSettingDefault] = useState(false);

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

  // Credentials state
  const [credentials, setCredentials] = useState([]);
  const [loadingCredentials, setLoadingCredentials] = useState(true);

  // Logs state
  const [logs, setLogs] = useState([]);
  const [totalLogs, setTotalLogs] = useState(0);
  const [loadingLogs, setLoadingLogs] = useState(true);

  // Credentials methods
  const getCredentials = useCallback(async ({ search = "" } = {}) => {
    setLoadingCredentials(true);
    try {
      const list = await fetchEmailCredentials({ search });
      setCredentials(list || []);
    } catch (err) {
      console.error("Error in getCredentials:", err);
      setCredentials([]);
    } finally {
      setLoadingCredentials(false);
    }
  }, []);

  const addCredential = async (credentialData) => {
    setSaving(true);
    try {
      const newCred = await createEmailCredential(credentialData);
      toast.success("Email credential added successfully!");
      setCredentials((prev) => [newCred, ...prev]);
      return { success: true, data: newCred };
    } catch (err) {
      console.error("Failed to add credential:", err);
      toast.error(err.message || "Failed to add email credential.");
      return { success: false, error: err };
    } finally {
      setSaving(false);
    }
  };

  const editCredential = async (id, credentialData) => {
    setSaving(true);
    try {
      const updated = await updateEmailCredential(id, credentialData);
      toast.success("Email credential updated successfully!");
      setCredentials((prev) =>
        prev.map((c) => {
          if (c.id === id) {
            return { ...c, ...updated };
          }
          if (credentialData.is_default) {
            return { ...c, is_default: false };
          }
          return c;
        })
      );
      return { success: true, data: updated };
    } catch (err) {
      console.error("Failed to update credential:", err);
      toast.error(err.message || "Failed to update email credential.");
      return { success: false, error: err };
    } finally {
      setSaving(false);
    }
  };

  const removeCredential = async (id) => {
    setDeleting(true);
    try {
      await deleteEmailCredential(id);
      toast.success("Email credential deleted successfully!");
      setCredentials((prev) => prev.filter((c) => c.id !== id));
      return { success: true };
    } catch (err) {
      console.error("Failed to delete credential:", err);
      toast.error(err.message || "Failed to delete email credential.");
      return { success: false, error: err };
    } finally {
      setDeleting(false);
    }
  };

  const testCredential = async (payload) => {
    setTestingCredential(true);
    try {
      const res = await testEmailCredential(payload);
      toast.success(res.message || "Test email delivered successfully!");
      return { success: true, data: res.data };
    } catch (err) {
      console.error("Failed to test credential:", err);
      toast.error(err.message || "Failed to deliver test email.");
      return { success: false, error: err };
    } finally {
      setTestingCredential(false);
    }
  };

  const markCredentialAsDefault = async (id) => {
    setSettingDefault(true);
    try {
      const res = await setDefaultEmailCredential(id);
      toast.success(res.message || "Profile set as system default!");
      setCredentials((prev) =>
        prev.map((c) => ({
          ...c,
          is_default: c.id === id
        }))
      );
      // Refresh credentials in background for full consistency
      getCredentials().catch((e) => console.warn("Failed to refresh credentials:", e));
      return { success: true, data: res.data };
    } catch (err) {
      console.error("Failed to set default credential:", err);
      toast.error(err.message || "Failed to set default email profile.");
      return { success: false, error: err };
    } finally {
      setSettingDefault(false);
    }
  };

  // Logs method
  const getLogs = useCallback(async ({ search = "", status = "all", date = "", page = 1, limit = 50 } = {}) => {
    setLoadingLogs(true);
    try {
      const res = await fetchEmailSendLogs({ search, status, date, page, limit });
      setLogs(res.data || []);
      setTotalLogs(res.total || 0);
    } catch (err) {
      console.error("Error in getLogs:", err);
      setLogs([]);
      setTotalLogs(0);
    } finally {
      setLoadingLogs(false);
    }
  }, []);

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
    sendEmail,

    // Credentials
    credentials,
    loadingCredentials,
    testingCredential,
    settingDefault,
    getCredentials,
    addCredential,
    editCredential,
    removeCredential,
    testCredential,
    markCredentialAsDefault,

    // Logs
    logs,
    totalLogs,
    loadingLogs,
    getLogs
  };
};
