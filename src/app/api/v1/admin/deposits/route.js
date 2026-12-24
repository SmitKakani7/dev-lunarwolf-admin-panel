import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/admin/deposits
 * Query Parameters:
 *   page (number, default: 1)
 *   limit (number, default: 20)
 *   status (string, optional: ALL, COMPLETED, CREATED, WAITING_PAYMENT, FAILED, CANCELLED)
 *   chain (string, optional: ALL, TRON, SOLANA, ETHEREUM, POLYGON)
 *   search (string, optional: searches Order ID, Tx Hash, or Deposit Address)
 *   start_date (string, optional: YYYY-MM-DD)
 *   end_date (string, optional: YYYY-MM-DD)
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, Math.min(100, parseInt(searchParams.get("limit") || "20", 10)));
    const status = searchParams.get("status");
    const chain = searchParams.get("chain");
    const search = searchParams.get("search");
    const startDate = searchParams.get("start_date");
    const endDate = searchParams.get("end_date");

    let query = supabase
      .from("cregis_deposits")
      .select(
        `
        *,
        users (
          id,
          first_name,
          last_name,
          email,
          phone_number
        ),
        subscription_plans (
          id,
          name,
          price
        )
      `,
        { count: "exact" }
      )
      .order("created_at", { ascending: false });

    // Status filter
    if (status && status !== "ALL") {
      query = query.ilike("status", status);
    }

    // Chain filter
    if (chain && chain !== "ALL") {
      query = query.ilike("chain", chain);
    }

    // Search filter (searches cregis_order_id, tx_hash, deposit_address, or id)
    if (search && search.trim()) {
      const q = search.trim();
      query = query.or(
        `cregis_order_id.ilike.%${q}%,tx_hash.ilike.%${q}%,deposit_address.ilike.%${q}%,id.ilike.%${q}%`
      );
    }

    // Date range filter (YYYY-MM-DD)
    if (startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate.trim())) {
      query = query.gte("created_at", `${startDate.trim()}T00:00:00.000Z`);
    }
    if (endDate && /^\d{4}-\d{2}-\d{2}$/.test(endDate.trim())) {
      query = query.lte("created_at", `${endDate.trim()}T23:59:59.999Z`);
    }

    // Pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data: deposits, error, count } = await query;

    if (error) {
      console.error("Supabase deposits query error:", error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    // Transform users to include full_name per contract
    const formattedItems = (deposits || []).map((item) => {
      const u = item.users;
      let userObj = null;
      if (u) {
        const fullName = `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email || "User";
        userObj = {
          id: u.id,
          full_name: fullName,
          email: u.email,
          phone_number: u.phone_number || null,
        };
      }

      const p = item.subscription_plans;
      let planObj = null;
      if (p) {
        planObj = {
          id: p.id,
          name: p.name,
          tier_level: p.tier_level || 1,
          price: p.price || null,
        };
      }

      return {
        id: item.id,
        user_id: item.user_id,
        plan_id: item.plan_id,
        amount: Number(item.amount) || 0,
        currency: item.currency || "USDT",
        chain: (item.chain || "TRON").toUpperCase(),
        cregis_order_id: item.cregis_order_id || `cregis_${item.id.slice(0, 8)}`,
        deposit_address: item.deposit_address || null,
        tx_hash: item.tx_hash || null,
        status: item.status || "CREATED",
        webhook_payload: item.webhook_payload || null,
        created_at: item.created_at,
        completed_at: item.completed_at || null,
        users: userObj,
        subscription_plans: planObj,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        items: formattedItems,
        total: count || formattedItems.length,
        page,
        limit,
      },
    });
  } catch (err) {
    console.error("Deposits list API error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Internal server error" },
      { status: 500 }
    );
  }
}
