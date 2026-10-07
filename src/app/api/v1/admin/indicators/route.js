import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/admin/indicators
 * Fetches all indicators for custom bot builder (includes active and inactive)
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const status = searchParams.get("status");
    const search = searchParams.get("search");

    let query = supabaseAdmin
      .from("bot_indicators")
      .select("*")
      .order("sort_order", { ascending: true });

    if (category && category !== "ALL") {
      query = query.eq("category", category);
    }

    if (status === "active") {
      query = query.eq("is_active", true);
    } else if (status === "inactive") {
      query = query.eq("is_active", false);
    }

    if (search && search.trim()) {
      const q = search.trim();
      query = query.or(`name.ilike.%${q}%,id.ilike.%${q}%,description.ilike.%${q}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error("API GET bot_indicators error:", error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: data || [],
    });
  } catch (err) {
    console.error("API GET bot_indicators exception:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to fetch indicators" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/v1/admin/indicators
 * Creates a new indicator
 */
export async function POST(request) {
  try {
    const body = await request.json();

    const {
      id,
      name,
      category,
      description,
      conditions,
      parameters_schema,
      default_payload,
      is_active = true,
      sort_order = 0,
    } = body;

    // Validation
    if (!id || typeof id !== "string" || !id.trim()) {
      return NextResponse.json(
        { success: false, error: "Indicator ID (slug) is required" },
        { status: 400 }
      );
    }

    const sanitizedId = id.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");

    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { success: false, error: "Indicator Name is required" },
        { status: 400 }
      );
    }

    if (!category || typeof category !== "string" || !category.trim()) {
      return NextResponse.json(
        { success: false, error: "Category is required" },
        { status: 400 }
      );
    }

    const formattedConditions = Array.isArray(conditions)
      ? conditions.map((c) => String(c).trim()).filter(Boolean)
      : [];

    const formattedSchema =
      parameters_schema && typeof parameters_schema === "object"
        ? parameters_schema
        : { fields: [] };

    const formattedDefaultPayload =
      default_payload && typeof default_payload === "object"
        ? default_payload
        : {};

    const insertPayload = {
      id: sanitizedId,
      name: name.trim(),
      category: category.trim(),
      description: description ? description.trim() : "",
      conditions: formattedConditions,
      parameters_schema: formattedSchema,
      default_payload: formattedDefaultPayload,
      is_active: Boolean(is_active),
      sort_order: Number(sort_order) || 0,
    };

    const { data, error } = await supabaseAdmin
      .from("bot_indicators")
      .insert([insertPayload])
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { success: false, error: `Indicator with ID '${sanitizedId}' already exists.` },
          { status: 409 }
        );
      }
      console.error("API POST bot_indicators error:", error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Indicator created successfully",
        data,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("API POST bot_indicators exception:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to create indicator" },
      { status: 500 }
    );
  }
}
