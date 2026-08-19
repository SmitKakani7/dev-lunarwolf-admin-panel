import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/rest\/v1\/?$/, "");
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function PATCH(request, { params }) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "User ID required" }, { status: 400 });

  if (!serviceRoleKey) {
    return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY not configured" }, { status: 500 });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const body = await request.json();
  const { first_name, last_name, email, phone_number, role_id } = body;

  const { data, error } = await supabaseAdmin
    .from("users")
    .update({
      first_name: first_name?.trim(),
      last_name: last_name?.trim(),
      email: email?.trim().toLowerCase(),
      phone_number: phone_number?.trim() || null,
      role_id: role_id || null,
    })
    .eq("id", id)
    .select(`*, roles!users_role_id_fkey(id, name)`)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "User ID required" }, { status: 400 });

  if (!serviceRoleKey) {
    return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY not configured" }, { status: 500 });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  try {
    // Cascade-delete related records from all child tables first
    const relatedTables = [
      { table: "user_credit_management", column: "user_id" },
      { table: "user_question_history",  column: "user_id" },
      { table: "user_blog_history",      column: "user_id" },
      { table: "user_analysis_history",  column: "user_id" },
      { table: "hrms_attendance",        column: "user_id" },
      { table: "hrms_leaves",            column: "user_id" },
      { table: "hrms_employee_config",   column: "user_id" },
      { table: "crm_leads",             column: "assigned_to" },
      { table: "email_verification_tokens", column: "user_id" },
      { table: "crm_notifications",      column: "user_id" },
      { table: "crm_reminder_logs",      column: "sent_to" },
      { table: "user_approval_requests", column: "user_id" },
      { table: "user_approval_requests", column: "reviewed_by" },
      { table: "activity_logs",          column: "user_id" },
      { table: "refresh_tokens",         column: "user_id" },
      { table: "password_reset_tokens",  column: "user_id" },
      { table: "credit_history",         column: "user_id" },
      { table: "hrms_salary_records",    column: "user_id" },
      { table: "login_logs",             column: "user_id" },
      { table: "sub_admin_permissions",  column: "user_id" },
      { table: "crm_meetings",           column: "created_by" },
      { table: "crm_follow_up_reminders", column: "created_by" },
      { table: "crm_lead_activities",    column: "created_by" },
      { table: "crm_lead_assignment_history", column: "assigned_to" },
      { table: "crm_lead_assignment_history", column: "assigned_by" },
      { table: "expenses",               column: "created_by" },
    ];

    for (const { table, column } of relatedTables) {
      const { error } = await supabaseAdmin.from(table).delete().eq(column, id);
      if (error) {
        console.warn(`Failed to delete from ${table} for user ${id}:`, error.message);
      }
    }

    // Finally delete the user record itself
    const { error } = await supabaseAdmin.from("users").delete().eq("id", id);
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

