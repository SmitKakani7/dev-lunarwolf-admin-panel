import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/white-label-inquiries
 * Supports: page, limit, search, status, businessType, activeUsers, isExport, getMetrics
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const getMetrics = searchParams.get("metrics") === "true";
    const isExport = searchParams.get("export") === "true";
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const businessType = searchParams.get("businessType") || "";
    const activeUsers = searchParams.get("activeUsers") || "";

    // 1. Metrics query
    if (getMetrics) {
      const { data: allItems, error: metricsErr } = await supabaseAdmin
        .from("white_label_inquiries")
        .select("id, status, active_users");

      if (metricsErr) {
        console.error("Metrics fetch error:", metricsErr);
        return NextResponse.json({ error: metricsErr.message }, { status: 500 });
      }

      const list = allItems || [];
      const total = list.length;
      const unread = list.filter(
        (i) => !i.status || i.status === "unread" || i.status === "pending"
      ).length;
      const inDiscussion = list.filter((i) => i.status === "in_discussion").length;
      const highValue = list.filter((i) => {
        const users = (i.active_users || "").toLowerCase();
        return (
          users.includes("50,000") ||
          users.includes("10,000") ||
          users.includes("50000") ||
          users.includes("10000")
        );
      }).length;

      return NextResponse.json({
        total,
        unread,
        inDiscussion,
        highValue,
      });
    }

    // 2. Full export query
    if (isExport) {
      let query = supabaseAdmin
        .from("white_label_inquiries")
        .select("*")
        .order("created_at", { ascending: false });

      if (search) {
        const term = `%${search.trim()}%`;
        query = query.or(
          `company_name.ilike.${term},full_name.ilike.${term},phone.ilike.${term},country.ilike.${term},website.ilike.${term}`
        );
      }

      if (status) {
        query = query.eq("status", status);
      }
      if (businessType) {
        query = query.eq("business_type", businessType);
      }
      if (activeUsers) {
        query = query.eq("active_users", activeUsers);
      }

      const { data, error } = await query;
      if (error) throw error;
      return NextResponse.json(data || []);
    }

    // 3. Paginated query
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "10", 10));
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabaseAdmin
      .from("white_label_inquiries")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (search) {
      const term = `%${search.trim()}%`;
      query = query.or(
        `company_name.ilike.${term},full_name.ilike.${term},phone.ilike.${term},country.ilike.${term},website.ilike.${term}`
      );
    }

    if (status) {
      query = query.eq("status", status);
    }
    if (businessType) {
      query = query.eq("business_type", businessType);
    }
    if (activeUsers) {
      query = query.eq("active_users", activeUsers);
    }

    const { data, error, count } = await query;
    if (error) {
      console.error("API GET white-label inquiries error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      data: data || [],
      total: count || 0,
      page,
      limit,
      total_pages: Math.ceil((count || 0) / limit),
    });
  } catch (err) {
    console.error("API GET white-label inquiries exception:", err);
    return NextResponse.json(
      { error: err.message || "Failed to fetch white-label inquiries" },
      { status: 500 }
    );
  }
}
