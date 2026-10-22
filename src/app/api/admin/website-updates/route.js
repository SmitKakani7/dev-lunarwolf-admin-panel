import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/rest\/v1\/?$/, "");
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "10", 10));
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { notifications: [], total: 0, page, limit, totalPages: 0 },
        { status: 200 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const { data, count, error } = await supabaseAdmin
      .from("user_notifications")
      .select("id, category, event_type, title, message, data, priority, user_id, created_at", {
        count: "exact",
      })
      .eq("category", "website_updates")
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) {
      console.warn("supabaseAdmin user_notifications query warning:", error.message);
      return NextResponse.json(
        { notifications: [], total: 0, page, limit, totalPages: 0, warning: error.message },
        { status: 200 }
      );
    }

    return NextResponse.json({
      notifications: data || [],
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
    });
  } catch (err) {
    console.error("GET /api/admin/website-updates error:", err);
    return NextResponse.json(
      { notifications: [], total: 0, error: err.message },
      { status: 500 }
    );
  }
}
