import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

const isValidUuid = (str) =>
  typeof str === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);

/**
 * GET /api/admin/subscription-plans
 * Fetches all subscription plans ordered by display_order
 */
export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("subscription_plans")
      .select("*")
      .order("display_order", { ascending: true });

    if (error) {
      console.error("API GET subscription-plans error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data || []);
  } catch (err) {
    console.error("API GET subscription-plans exception:", err);
    return NextResponse.json(
      { error: err.message || "Failed to fetch subscription plans" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/subscription-plans
 * Creates a new subscription plan
 */
export async function POST(request) {
  try {
    const body = await request.json();

    const insertPayload = { ...body };

    // If ID is not a valid UUID (e.g. slug), remove it so Postgres auto-generates gen_random_uuid()
    if (!isValidUuid(insertPayload.id)) {
      delete insertPayload.id;
    }

    // Ensure price and credits are numbers
    if (insertPayload.price !== undefined) {
      insertPayload.price = Number(insertPayload.price);
    }
    if (insertPayload.credits !== undefined) {
      insertPayload.credits = Number(insertPayload.credits);
    }
    if (insertPayload.display_order !== undefined) {
      insertPayload.display_order = Number(insertPayload.display_order) || 0;
    }

    const { data, error } = await supabaseAdmin
      .from("subscription_plans")
      .insert([insertPayload])
      .select("*")
      .single();

    if (error) {
      console.error("API POST subscription-plans error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error("API POST subscription-plans exception:", err);
    return NextResponse.json(
      { error: err.message || "Failed to create subscription plan" },
      { status: 500 }
    );
  }
}
