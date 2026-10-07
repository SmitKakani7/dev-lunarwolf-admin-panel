"use client";
import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  fetchIndicators,
  createIndicator,
  updateIndicator,
  toggleIndicatorStatus,
  deleteIndicator,
  updateIndicatorsOrder,
} from "@/api/supabaseIndicators";

export function useIndicators() {
  const [indicators, setIndicators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const loadIndicators = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fetchIndicators();
      // Ensure sorted by sort_order
      const sorted = (data || []).slice().sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
      setIndicators(sorted);
    } catch (err) {
      console.error("Failed to load indicators:", err);
      toast.error(err.message || "Failed to load indicators");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIndicators();
  }, [loadIndicators]);

  // Toggle active / inactive status
  const handleToggleStatus = async (id, currentStatus) => {
    const nextStatus = !currentStatus;
    setTogglingId(id);

    // Optimistic UI update
    setIndicators((prev) =>
      prev.map((ind) => (ind.id === id ? { ...ind, is_active: nextStatus } : ind))
    );

    try {
      await toggleIndicatorStatus(id, nextStatus);
      toast.success(
        nextStatus
          ? "Indicator activated successfully"
          : "Indicator deactivated successfully"
      );
    } catch (err) {
      // Rollback on failure
      setIndicators((prev) =>
        prev.map((ind) => (ind.id === id ? { ...ind, is_active: currentStatus } : ind))
      );
      toast.error(err.message || "Failed to update status");
    } finally {
      setTogglingId(null);
    }
  };

  // Add new indicator
  const handleAddIndicator = async (payload) => {
    try {
      setSaving(true);
      const newIndicator = await createIndicator(payload);
      toast.success(`Indicator "${newIndicator.name}" created successfully`);
      await loadIndicators();
      return newIndicator;
    } catch (err) {
      toast.error(err.message || "Failed to create indicator");
      throw err;
    } finally {
      setSaving(false);
    }
  };

  // Edit indicator
  const handleEditIndicator = async (id, payload) => {
    try {
      setSaving(true);
      const updated = await updateIndicator(id, payload);
      toast.success(`Indicator "${updated.name || id}" updated successfully`);
      await loadIndicators();
      return updated;
    } catch (err) {
      toast.error(err.message || "Failed to update indicator");
      throw err;
    } finally {
      setSaving(false);
    }
  };

  // Delete indicator
  const handleDeleteIndicator = async (id) => {
    try {
      await deleteIndicator(id);
      toast.success("Indicator deleted successfully");
      setIndicators((prev) => prev.filter((ind) => ind.id !== id));
      return true;
    } catch (err) {
      toast.error(err.message || "Failed to delete indicator");
      throw err;
    }
  };

  // Move indicator up or down in sort order
  const handleMoveOrder = async (index, direction) => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= indicators.length) return;

    const newIndicators = [...indicators];
    const temp = newIndicators[index];
    newIndicators[index] = newIndicators[targetIndex];
    newIndicators[targetIndex] = temp;

    // Update sort_order values locally
    const reordered = newIndicators.map((item, idx) => ({
      ...item,
      sort_order: idx + 1,
    }));

    setIndicators(reordered);

    try {
      await updateIndicatorsOrder(reordered);
      toast.success("Order updated successfully");
    } catch (err) {
      toast.error("Failed to persist order: " + err.message);
      await loadIndicators();
    }
  };

  return {
    indicators,
    loading,
    saving,
    togglingId,
    loadIndicators,
    toggleStatus: handleToggleStatus,
    addIndicator: handleAddIndicator,
    editIndicator: handleEditIndicator,
    deleteIndicator: handleDeleteIndicator,
    moveOrder: handleMoveOrder,
  };
}
