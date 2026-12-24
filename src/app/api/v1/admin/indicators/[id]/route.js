import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/admin/indicators/:id
 * Fetches single indicator by ID
 */
export async function GET(request, { params }) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Indicator ID is required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("bot_indicators")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.code === "PGRST116" ? 404 : 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (err) {
    console.error("API GET bot_indicator by id exception:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to fetch indicator" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/v1/admin/indicators/:id
 * Updates an indicator by ID
 */
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Indicator ID is required" },
        { status: 400 }
      );
    }

    const body = await request.json();

    const updatePayload = {};
    if (body.name !== undefined) updatePayload.name = String(body.name).trim();
    if (body.category !== undefined) updatePayload.category = String(body.category).trim();
    if (body.description !== undefined) updatePayload.description = String(body.description).trim();
    if (body.conditions !== undefined) {
      updatePayload.conditions = Array.isArray(body.conditions)
        ? body.conditions.map((c) => String(c).trim()).filter(Boolean)
        : [];
    }
    if (body.parameters_schema !== undefined) {
      updatePayload.parameters_schema = body.parameters_schema;
    }
    if (body.default_payload !== undefined) {
      updatePayload.default_payload = body.default_payload;
    }
    if (body.is_active !== undefined) {
      updatePayload.is_active = Boolean(body.is_active);
    }
    if (body.sort_order !== undefined) {
      updatePayload.sort_order = Number(body.sort_order) || 0;
    }

    const { data, error } = await supabaseAdmin
      .from("bot_indicators")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      console.error("API PUT bot_indicators error:", error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Indicator updated successfully",
      data,
    });
  } catch (err) {
    console.error("API PUT bot_indicators exception:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to update indicator" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/v1/admin/indicators/:id
 * Deletes an indicator by ID
 */
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Indicator ID is required" },
        { status: 400 }
      );
    }

    const { error } = await supabaseAdmin
      .from("bot_indicators")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("API DELETE bot_indicators error:", error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Indicator deleted successfully",
    });
  } catch (err) {
    console.error("API DELETE bot_indicators exception:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to delete indicator" },
      { status: 500 }
    );
  }
}
