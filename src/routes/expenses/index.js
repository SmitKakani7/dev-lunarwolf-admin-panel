"use client";
import React, { useMemo } from "react";
import ExpensesTab from "@/routes/hrms/ExpensesTab";
import { useSelector } from "react-redux";
import styles from "./expenses.module.scss";

export default function ExpensesPage() {
    const authState = useSelector((state) => state.auth);
    const reduxPermissions = authState?.permissions;

    const permissions = useMemo(() => {
        if (reduxPermissions) return reduxPermissions;
        if (typeof window === "undefined") return [];
        try {
            return JSON.parse(localStorage.getItem("permissions") || "[]");
        } catch {
            return [];
        }
    }, [reduxPermissions]);

    const userRole = (
        authState?.user?.roles?.name ||
        authState?.allRoles?.[authState?.user?.role_id] ||
        ""
    ).toLowerCase().trim();
    const hasNoRestrictions = userRole === "admin";

    const canViewExpenses = hasNoRestrictions || permissions.includes("expenses");
    const canManageExpenses = hasNoRestrictions || permissions.includes("expenses");

    if (!canViewExpenses) {
        return (
            <div className={styles.container}>
                <div className={styles.noAccess}>
                    <h3>Access Denied</h3>
                    <p>You do not have permission to view this page.</p>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
           
            <div className={styles.contentWrap}>
                <ExpensesTab canManage={canManageExpenses} />
            </div>
        </div>
    );
}
