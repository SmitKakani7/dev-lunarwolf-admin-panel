import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/admin/deposits/{deposit_id}
 */
export async function GET(request, context) {
  try {
    const params = await Promise.resolve(context.params);
    const depositId = params?.deposit_id;

    if (!depositId) {
      return NextResponse.json(
        { success: false, error: "Deposit ID is required" },
        { status: 400 }
      );
    }

    const { data: item, error } = await supabase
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
      `
      )
      .or(`id.eq.${depositId},cregis_order_id.eq.${depositId}`)
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Supabase single deposit query error:", error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    if (!item) {
      return NextResponse.json(
        { success: false, error: "Deposit transaction not found" },
        { status: 404 }
      );
    }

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

    const formattedItem = {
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

    return NextResponse.json({
      success: true,
      data: formattedItem,
    });
  } catch (err) {
    console.error("Deposit detail API error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Internal server error" },
      { status: 500 }
    );
  }
}
