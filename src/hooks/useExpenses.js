"use client";
import { useState, useCallback } from "react";
import { expensesApi } from "@/api/expenses";
import { toast } from "sonner";

const parseError = (e, fallback) => {
  const detail = e.response?.data?.detail;
  if (detail) {
    if (Array.isArray(detail)) {
      return detail.map((err) => `${err.loc?.slice(1).join(".") || err.loc?.join(".") || "field"}: ${err.msg}`).join(", ");
    }
    if (typeof detail === "string") {
      return detail;
    }
    if (typeof detail === "object" && detail !== null) {
      return JSON.stringify(detail);
    }
  }
  return e.response?.data?.message || e.message || fallback;
};

export function useExpenses() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchExpenses = useCallback(async (filters = {}) => {
    setLoading(true);
    try {
      const res = await expensesApi.getExpenses(filters);
      const data = Array.isArray(res) ? res : (res?.data || []);
      setExpenses(data);
    } catch (e) {
      toast.error(e.message || "Failed to load expenses");
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const createExpense = useCallback(async (formData) => {
    setSaving(true);
    try {
      await expensesApi.createExpense(formData);
      toast.success("Expense added successfully");
      return true;
    } catch (e) {
      const errMessage = parseError(e, "Failed to add expense");
      toast.error(errMessage);
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const updateExpense = useCallback(async (id, formData) => {
    setSaving(true);
    try {
      await expensesApi.updateExpense(id, formData);
      toast.success("Expense updated successfully");
      return true;
    } catch (e) {
      const errMessage = parseError(e, "Failed to update expense");
      toast.error(errMessage);
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const deleteExpense = useCallback(async (id) => {
    setDeleting(true);
    try {
      await expensesApi.deleteExpense(id);
      toast.success("Expense deleted successfully");
      return true;
    } catch (e) {
      const errMessage = parseError(e, "Failed to delete expense");
      toast.error(errMessage);
      return false;
    } finally {
      setDeleting(false);
    }
  }, []);

  return {
    expenses,
    loading,
    saving,
    deleting,
    fetchExpenses,
    createExpense,
    updateExpense,
    deleteExpense,
  };
}
