"use client";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import { fetchSalesmanDashboardData, fetchSalesmanLeads } from "@/api/supabaseSalesmanDashboard";

export function useSalesmanDashboard(userId) {
    const [dashboardData, setDashboardData] = useState(null);
    const [leads, setLeads] = useState([]);
    const [loading, setLoading] = useState(false);
    const [leadsLoading, setLeadsLoading] = useState(false);
    const [error, setError] = useState(null);

    const loadDashboard = useCallback(async () => {
        if (!userId) return;

        setLoading(true);
        setError(null);
        try {
            const data = await fetchSalesmanDashboardData(userId);
            setDashboardData(data);
        } catch (err) {
            const errorMsg = err.message || "Failed to load dashboard";
            setError(errorMsg);
            toast.error(errorMsg);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    const loadLeads = useCallback(async (filters = {}) => {
        if (!userId) return;

        setLeadsLoading(true);
        try {
            const data = await fetchSalesmanLeads(userId, filters);
            setLeads(data);
        } catch (err) {
            toast.error(err.message || "Failed to load leads");
        } finally {
            setLeadsLoading(false);
        }
    }, [userId]);

    return {
        dashboardData,
        leads,
        loading,
        leadsLoading,
        error,
        loadDashboard,
        loadLeads,
    };
}
