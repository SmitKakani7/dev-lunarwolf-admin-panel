"use client";
import { useState, useCallback, useEffect } from "react";
import { toast } from "sonner";
import {
  fetchSubscriptionPlans,
  createSubscriptionPlan,
  updateSubscriptionPlan,
  togglePlanActiveStatus,
  togglePlanBestValueStatus,
  deleteSubscriptionPlan,
} from "@/api/supabaseSubscriptionPlans";

export function useSubscriptionPlans() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const getPlans = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchSubscriptionPlans();
      setPlans(data);
    } catch (err) {
      console.error("Failed to fetch subscription plans:", err);
      toast.error(err.message || "Failed to load subscription plans");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getPlans();
  }, [getPlans]);

  const addPlan = async (planData) => {
    setSaving(true);
    const toastId = toast.loading("Creating subscription plan...");
    try {
      const newPlan = await createSubscriptionPlan(planData);
      await getPlans();
      toast.success("Subscription plan created successfully!", { id: toastId });
      return newPlan;
    } catch (err) {
      console.error("Create plan error:", err);
      toast.error(err.message || "Failed to create subscription plan", { id: toastId });
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const editPlan = async (id, planData) => {
    setSaving(true);
    const toastId = toast.loading("Updating subscription plan...");
    try {
      const updatedPlan = await updateSubscriptionPlan(id, planData);
      await getPlans();
      toast.success("Subscription plan updated successfully!", { id: toastId });
      return updatedPlan;
    } catch (err) {
      console.error("Update plan error:", err);
      toast.error(err.message || "Failed to update subscription plan", { id: toastId });
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (id, currentStatus) => {
    setTogglingId(id);
    const targetStatus = !currentStatus;
    try {
      const updatedPlan = await togglePlanActiveStatus(id, targetStatus);
      await getPlans();
      toast.success(`Plan ${targetStatus ? "activated" : "deactivated"} successfully!`);
    } catch (err) {
      console.error("Toggle active error:", err);
      toast.error(err.message || "Failed to update status");
    } finally {
      setTogglingId(null);
    }
  };

  const toggleBestValue = async (id, currentStatus) => {
    setTogglingId(id);
    const targetStatus = !currentStatus;
    try {
      const updatedPlan = await togglePlanBestValueStatus(id, targetStatus);
      await getPlans();
      toast.success(`"Best Value" badge ${targetStatus ? "enabled" : "disabled"} successfully!`);
    } catch (err) {
      console.error("Toggle best value error:", err);
      toast.error(err.message || "Failed to update best value flag");
    } finally {
      setTogglingId(null);
    }
  };

  const removePlan = async (id) => {
    setDeleting(true);
    const toastId = toast.loading("Deleting subscription plan...");
    try {
      await deleteSubscriptionPlan(id);
      await getPlans();
      toast.success("Subscription plan deleted successfully!", { id: toastId });
    } catch (err) {
      console.error("Delete plan error:", err);
      toast.error(err.message || "Failed to delete subscription plan", { id: toastId });
      throw err;
    } finally {
      setDeleting(false);
    }
  };

  return {
    plans,
    loading,
    saving,
    deleting,
    togglingId,
    getPlans,
    addPlan,
    editPlan,
    toggleActive,
    toggleBestValue,
    removePlan,
  };
}
