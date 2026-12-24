import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/v1/admin/indicators/:id/status
 * Toggle Active / Inactive Status
 * Body: { "is_active": false }
 */
export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Indicator ID is required" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const isActive = Boolean(body.is_active);

    const { data, error } = await supabaseAdmin
      .from("bot_indicators")
      .update({ is_active: isActive })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      console.error("API PATCH bot_indicators status error:", error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: isActive
        ? "Indicator activated successfully"
        : "Indicator deactivated successfully",
      data,
    });
  } catch (err) {
    console.error("API PATCH bot_indicators status exception:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to toggle status" },
      { status: 500 }
    );
  }
}
