import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "Plan ID is required" }, { status: 400 });

  try {
    const { data, error } = await supabaseAdmin
      .from("subscription_plans")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      console.error(`API GET error for plan ${id}:`, error);
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to fetch plan" }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "Plan ID is required" }, { status: 400 });

  try {
    const body = await request.json();

    const updatePayload = { ...body };
    delete updatePayload.id; // Do not attempt to update primary key

    if (updatePayload.price !== undefined) {
      updatePayload.price = Number(updatePayload.price);
    }
    if (updatePayload.credits !== undefined) {
      updatePayload.credits = Number(updatePayload.credits);
    }
    if (updatePayload.display_order !== undefined) {
      updatePayload.display_order = Number(updatePayload.display_order) || 0;
    }

    const { data, error } = await supabaseAdmin
      .from("subscription_plans")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error(`API PATCH error for plan ${id}:`, error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to update plan" }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "Plan ID is required" }, { status: 400 });

  try {
    const { error } = await supabaseAdmin
      .from("subscription_plans")
      .delete()
      .eq("id", id);

    if (error) {
      console.error(`API DELETE error for plan ${id}:`, error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to delete plan" }, { status: 500 });
  }
}
