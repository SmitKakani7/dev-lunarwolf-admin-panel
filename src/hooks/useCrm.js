"use client";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import {
  getCrmDashboard,
  getLeads,
  getLeadById,
  createLead,
  updateLeadStatus,
  assignLead,
  scheduleMeeting,
  updateMeetingMom,
  scheduleFollowUp,
} from "@/api/crm";
import { deleteLeadFromSupabase } from "@/api/supabaseLookups";

export function useCrm() {
  const [leads, setLeads] = useState([]);
  const [leadsLoading, setLeadsLoading] = useState(false);

  const [selectedLead, setSelectedLead] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [dashboard, setDashboard] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  // ── Leads ──────────────────────────────────────────────────────────────────

  const fetchLeads = useCallback(async (filters = {}) => {
    setLeadsLoading(true);
    try {
      const res = await getLeads(filters);
      setLeads(res.data?.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to fetch leads");
    } finally {
      setLeadsLoading(false);
    }
  }, []);

  const fetchLeadById = useCallback(async (id) => {
    setDetailLoading(true);
    setSelectedLead(null);
    try {
      const res = await getLeadById(id);
      setSelectedLead(res.data?.data || null);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to fetch lead");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const addLead = useCallback(async (payload) => {
    try {
      const res = await createLead(payload);
      const created = res.data?.data;
      if (created) setLeads((prev) => [created, ...prev]);
      toast.success("Lead created successfully");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create lead");
      return false;
    }
  }, []);

  const changeLeadStatus = useCallback(async (id, status) => {
    try {
      const res = await updateLeadStatus(id, status);
      const updated = res.data?.data;
      setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
      if (selectedLead?.lead?.id === id) {
        setSelectedLead((prev) => ({ ...prev, lead: { ...prev.lead, status } }));
      }
      toast.success("Status updated");
      return updated;
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status");
      return null;
    }
  }, [selectedLead]);

  const reassignLead = useCallback(async (id, assigned_to) => {
    try {
      await assignLead(id, assigned_to);
      toast.success("Lead assigned");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to assign lead");
      return false;
    }
  }, []);

  // ── Meetings ───────────────────────────────────────────────────────────────

  const addMeeting = useCallback(async (leadId, payload) => {
    try {
      const res = await scheduleMeeting(leadId, payload);
      const meeting = res.data?.data;
      setSelectedLead((prev) =>
        prev ? { ...prev, meetings: [meeting, ...(prev.meetings || [])] } : prev
      );
      toast.success("Meeting scheduled");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to schedule meeting");
      return false;
    }
  }, []);

  const saveMeetingMom = useCallback(async (meetingId, mom) => {
    try {
      const res = await updateMeetingMom(meetingId, mom);
      const updated = res.data?.data;
      setSelectedLead((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          meetings: (prev.meetings || []).map((m) =>
            m.id === meetingId ? { ...m, mom: updated.mom, status: updated.status } : m
          ),
        };
      });
      toast.success("Minutes saved");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save minutes");
      return false;
    }
  }, []);

  // ── Follow-ups ─────────────────────────────────────────────────────────────

  const addFollowUp = useCallback(async (leadId, payload) => {
    try {
      const res = await scheduleFollowUp(leadId, payload);
      const followUp = res.data?.data;
      setSelectedLead((prev) =>
        prev ? { ...prev, follow_ups: [followUp, ...(prev.follow_ups || [])] } : prev
      );
      toast.success("Follow-up scheduled");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to schedule follow-up");
      return false;
    }
  }, []);

  const deleteLeadById = useCallback(async (id) => {
    try {
      await deleteLeadFromSupabase(id);
      setLeads((prev) => prev.filter((l) => l.id !== id));
      toast.success("Lead deleted successfully");
      return true;
    } catch (err) {
      toast.error(err.message || "Failed to delete lead");
      return false;
    }
  }, []);

  // ── Dashboard ──────────────────────────────────────────────────────────────

  const fetchDashboard = useCallback(async (filters = {}) => {
    setDashboardLoading(true);
    try {
      const res = await getCrmDashboard(filters);
      setDashboard(res.data?.data || null);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to fetch dashboard");
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  const clearSelectedLead = useCallback(() => setSelectedLead(null), []);

  return {
    leads, leadsLoading, fetchLeads,
    selectedLead, detailLoading, fetchLeadById, clearSelectedLead,
    addLead, changeLeadStatus, reassignLead,
    addMeeting, saveMeetingMom,
    addFollowUp,
    deleteLead: deleteLeadById,
    dashboard, dashboardLoading, fetchDashboard,
  };
}
