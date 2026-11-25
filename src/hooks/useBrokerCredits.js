"use client";
import { useState, useCallback, useRef } from "react";
import {
  fetchPendingRequests,
  fetchAllRequests,
  fetchAllBrokerRequestsForExport,
  approveRequest,
  rejectRequest,
  extractErrorDetail,
  extractErrorStatus,
  isAlreadyProcessedConflict,
} from "@/services/brokerCreditService";
import { toast } from "sonner";

/**
 * React hook for the admin Broker Credit Requests page.
 *
 * Handles listing, filtering, approving, and rejecting manual broker credit
 * requests with full error handling for 400 / 404 / 409 backend responses.
 */
export function useBrokerCredits() {
  // ── List state ──────────────────────────────────────────────────────────
  const [requests, setRequests] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // ── Action state ────────────────────────────────────────────────────────
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  const lastFiltersRef = useRef({
    status: "pending",
    broker_name: "",
    request_type: "",
    start_date: "",
    end_date: "",
    page: 1,
    page_size: 20,
  });

  // ── Load / Refresh ──────────────────────────────────────────────────────

  const loadRequests = useCallback(async (filters = {}) => {
    const merged = { ...lastFiltersRef.current, ...filters };
    lastFiltersRef.current = merged;

    setLoading(true);
    setError(null);
    try {
      const page = Number(merged.page) || 1;
      const pageSize = Number(merged.page_size) || 20;
      const hasDateFilter = Boolean(merged.start_date || merged.end_date);

      if (hasDateFilter) {
        const filtered = await fetchAllBrokerRequestsForExport({
          status: merged.status,
          broker_name: merged.broker_name || undefined,
          request_type: merged.request_type || undefined,
          start_date: merged.start_date,
          end_date: merged.end_date,
        });
        const totalItems = filtered.length;
        const startIdx = (page - 1) * pageSize;
        setRequests(filtered.slice(startIdx, startIdx + pageSize));
        setTotal(totalItems);
        setTotalPages(Math.max(1, Math.ceil(totalItems / pageSize)));
        return true;
      }

      const fetcher =
        merged.status === "pending" ? fetchPendingRequests : fetchAllRequests;

      const res = await fetcher({
        status: merged.status,
        broker_name: merged.broker_name || undefined,
        request_type: merged.request_type || undefined,
        page,
        page_size: pageSize,
      });

      setRequests(res.requests);
      setTotal(res.total);
      setTotalPages(
        Math.max(1, Math.ceil((res.total || 0) / pageSize))
      );
      return true;
    } catch (e) {
      const detail = extractErrorDetail(e) || "Failed to load credit requests";
      setError(detail);
      toast.error(detail);
      setRequests([]);
      setTotal(0);
      setTotalPages(1);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshList = useCallback(() => {
    return loadRequests(lastFiltersRef.current);
  }, [loadRequests]);

  // ── Approve ─────────────────────────────────────────────────────────────

  /**
   * Approve a request.
   *
   * Error contract (per integration spec §6.4):
   *  - 400: Return `{ success: false, errorDetail, errorStatus: 400 }` so the
   *         ApproveModal renders it inline under the input field.
   *  - 409 ("already processed/approved/rejected"): Toast + refresh list + signal
   *         caller to close modal (`shouldClose: true`).
   *  - 409 (other business conflict, e.g. already received deposit / inactive broker):
   *         Return `{ success: false, errorDetail, errorStatus: 409, showRejectShortcut: true }`
   *         so the ApproveModal renders a banner with a Reject shortcut.
   *  - 404: Toast + refresh list + `shouldClose: true`.
   */
  const approve = useCallback(
    async (id, payload) => {
      setApproving(true);
      try {
        const data = await approveRequest(id, payload);
        const msg =
          data?.message ||
          `Request approved — ${data?.credits_awarded ?? 0} credits awarded`;
        toast.success(msg);
        await loadRequests(lastFiltersRef.current);
        return { success: true, data };
      } catch (e) {
        const detail = extractErrorDetail(e);
        const status = extractErrorStatus(e);

        if (status === 400) {
          return {
            success: false,
            errorDetail: detail,
            errorStatus: 400,
            shouldClose: false,
            showRejectShortcut: false,
          };
        }

        if (status === 409) {
          if (isAlreadyProcessedConflict(detail)) {
            toast.warning(detail);
            await loadRequests(lastFiltersRef.current);
            return {
              success: false,
              errorDetail: detail,
              errorStatus: 409,
              shouldClose: true,
              showRejectShortcut: false,
            };
          }

          return {
            success: false,
            errorDetail: detail,
            errorStatus: 409,
            shouldClose: false,
            showRejectShortcut: true,
          };
        }

        if (status === 404) {
          toast.error(detail || "Request not found");
          await loadRequests(lastFiltersRef.current);
          return {
            success: false,
            errorDetail: detail,
            errorStatus: 404,
            shouldClose: true,
            showRejectShortcut: false,
          };
        }

        toast.error(detail || "Failed to approve request");
        return {
          success: false,
          errorDetail: detail,
          errorStatus: status,
          shouldClose: false,
          showRejectShortcut: false,
        };
      } finally {
        setApproving(false);
      }
    },
    [loadRequests]
  );

  // ── Reject ──────────────────────────────────────────────────────────────

  const reject = useCallback(
    async (id, reason) => {
      if (!reason || !reason.trim()) {
        return {
          success: false,
          errorDetail: "Please provide a rejection reason.",
          errorStatus: 400,
        };
      }

      setRejecting(true);
      try {
        const data = await rejectRequest(id, reason.trim());
        toast.success(data?.message || "Request rejected successfully");
        await loadRequests(lastFiltersRef.current);
        return { success: true, data };
      } catch (e) {
        const detail = extractErrorDetail(e);
        const status = extractErrorStatus(e);

        if (status === 409) {
          toast.warning(detail);
          await loadRequests(lastFiltersRef.current);
          return {
            success: false,
            errorDetail: detail,
            errorStatus: 409,
            shouldClose: true,
          };
        }

        if (status === 404) {
          toast.error(detail || "Request not found");
          await loadRequests(lastFiltersRef.current);
          return {
            success: false,
            errorDetail: detail,
            errorStatus: 404,
            shouldClose: true,
          };
        }

        if (status === 400) {
          return {
            success: false,
            errorDetail: detail,
            errorStatus: 400,
            shouldClose: false,
          };
        }

        toast.error(detail || "Failed to reject request");
        return {
          success: false,
          errorDetail: detail,
          errorStatus: status,
          shouldClose: false,
        };
      } finally {
        setRejecting(false);
      }
    },
    [loadRequests]
  );

  return {
    requests,
    total,
    totalPages,
    loading,
    error,
    approving,
    rejecting,
    loadRequests,
    refreshList,
    approve,
    reject,
  };
}
