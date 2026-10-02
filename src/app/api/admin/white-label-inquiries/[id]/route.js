import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/admin/white-label-inquiries/[id]
 * Updates status, admin_notes, or any fields using service role
 */
export async function PATCH(request, context) {
  try {
    const params = await context.params;
    const { id } = params;
    if (!id) {
      return NextResponse.json({ error: "Missing inquiry ID" }, { status: 400 });
    }

    const body = await request.json();

    const { data, error } = await supabaseAdmin
      .from("white_label_inquiries")
      .update(body)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      console.error("API PATCH white-label inquiry error:", error);
      if (error.message?.includes("admin_notes") || error.code === "42703") {
        return NextResponse.json(
          {
            error:
              "The 'admin_notes' column does not exist in Supabase yet. Run: ALTER TABLE public.white_label_inquiries ADD COLUMN IF NOT EXISTS admin_notes text;",
          },
          { status: 400 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error("API PATCH white-label inquiry exception:", err);
    return NextResponse.json(
      { error: err.message || "Failed to update white-label inquiry" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/white-label-inquiries/[id]
 * Deletes an inquiry using service role
 */
export async function DELETE(request, context) {
  try {
    const params = await context.params;
    const { id } = params;
    if (!id) {
      return NextResponse.json({ error: "Missing inquiry ID" }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from("white_label_inquiries")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("API DELETE white-label inquiry error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("API DELETE white-label inquiry exception:", err);
    return NextResponse.json(
      { error: err.message || "Failed to delete white-label inquiry" },
      { status: 500 }
    );
  }
}
