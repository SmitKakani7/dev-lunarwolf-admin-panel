"use client";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import {
  fetchQuestionHistory,
  fetchBlogHistory,
  fetchAnalysisHistory,
  fetchCreditHistory,
  getWebsiteUpdates,
} from "@/api/supabaseHistory";

export function useHistory() {
  const [questionHistory, setQuestionHistory] = useState([]);
  const [questionPagination, setQuestionPagination] = useState({ total: 0, total_pages: 0 });
  const [questionLoading, setQuestionLoading] = useState(false);

  const [blogHistory, setBlogHistory] = useState([]);
  const [blogPagination, setBlogPagination] = useState({ total: 0, total_pages: 0 });
  const [blogLoading, setBlogLoading] = useState(false);

  const [analysisHistory, setAnalysisHistory] = useState([]);
  const [analysisPagination, setAnalysisPagination] = useState({ total: 0, total_pages: 0 });
  const [analysisLoading, setAnalysisLoading] = useState(false);

  const [creditHistory, setCreditHistory] = useState([]);
  const [creditPagination, setCreditPagination] = useState({ total: 0, total_pages: 0 });
  const [creditLoading, setCreditLoading] = useState(false);

  const [websiteUpdates, setWebsiteUpdates] = useState([]);
  const [websiteUpdatesPagination, setWebsiteUpdatesPagination] = useState({ total: 0, total_pages: 0 });
  const [websiteUpdatesLoading, setWebsiteUpdatesLoading] = useState(false);

  const getQuestionHistory = useCallback(async (userId, params = {}) => {
    if (!userId) return;
    setQuestionLoading(true);
    try {
      const result = await fetchQuestionHistory(userId, params);
      setQuestionHistory(result.data);
      setQuestionPagination({ total: result.total, total_pages: result.total_pages });
    } catch (err) {
      toast.error(err.message || "Failed to fetch question history");
    } finally {
      setQuestionLoading(false);
    }
  }, []);

  const getBlogHistory = useCallback(async (userId, params = {}) => {
    if (!userId) return;
    setBlogLoading(true);
    try {
      const result = await fetchBlogHistory(userId, params);
      setBlogHistory(result.data);
      setBlogPagination({ total: result.total, total_pages: result.total_pages });
    } catch (err) {
      toast.error(err.message || "Failed to fetch blog history");
    } finally {
      setBlogLoading(false);
    }
  }, []);

  const getAnalysisHistory = useCallback(async (userId, params = {}) => {
    if (!userId) return;
    setAnalysisLoading(true);
    try {
      const result = await fetchAnalysisHistory(userId, params);
      setAnalysisHistory(result.data);
      setAnalysisPagination({ total: result.total, total_pages: result.total_pages });
    } catch (err) {
      toast.error(err.message || "Failed to fetch analysis history");
    } finally {
      setAnalysisLoading(false);
    }
  }, []);

  const getCreditHistory = useCallback(async (userId = null, params = {}) => {
    setCreditLoading(true);
    try {
      const result = await fetchCreditHistory(userId, params);
      setCreditHistory(result.data);
      setCreditPagination({ total: result.total, total_pages: result.total_pages });
    } catch (err) {
      toast.error(err.message || "Failed to fetch credit history");
    } finally {
      setCreditLoading(false);
    }
  }, []);

  const fetchWebsiteUpdates = useCallback(async (params = {}) => {
    const page = params.page || 1;
    const limit = params.limit || 10;
    setWebsiteUpdatesLoading(true);
    try {
      const result = await getWebsiteUpdates(page, limit);
      const items = result.notifications || result.data || result.items || [];
      setWebsiteUpdates(items);
      setWebsiteUpdatesPagination({
        total: result.total || 0,
        total_pages: result.totalPages || result.total_pages || Math.ceil((result.total || 0) / limit),
      });
    } catch (err) {
      console.error("fetchWebsiteUpdates error:", err);
      setWebsiteUpdates([]);
      setWebsiteUpdatesPagination({ total: 0, total_pages: 0 });
      toast.error(err.message || "Failed to fetch website updates");
    } finally {
      setWebsiteUpdatesLoading(false);
    }
  }, []);

  const clearHistory = useCallback(() => {
    setQuestionHistory([]);
    setQuestionPagination({ total: 0, total_pages: 0 });
    setBlogHistory([]);
    setBlogPagination({ total: 0, total_pages: 0 });
    setAnalysisHistory([]);
    setAnalysisPagination({ total: 0, total_pages: 0 });
    setCreditHistory([]);
    setCreditPagination({ total: 0, total_pages: 0 });
  }, []);

  return {
    questionHistory, questionPagination, questionLoading, getQuestionHistory,
    blogHistory, blogPagination, blogLoading, getBlogHistory,
    analysisHistory, analysisPagination, analysisLoading, getAnalysisHistory,
    creditHistory, creditPagination, creditLoading, getCreditHistory,
    websiteUpdates, websiteUpdatesPagination, websiteUpdatesLoading, fetchWebsiteUpdates,
    clearHistory,
  };
}

