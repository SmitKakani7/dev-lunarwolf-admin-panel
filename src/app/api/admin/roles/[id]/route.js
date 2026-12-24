import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/rest\/v1\/?$/, "");
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function DELETE(request, { params }) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "Role ID required" }, { status: 400 });

  if (!serviceRoleKey) {
    return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY not configured" }, { status: 500 });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  try {
    // 1. Fetch all users belonging to this role
    const { data: users, error: fetchUsersError } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("role_id", id);

    if (fetchUsersError) throw fetchUsersError;

    // 2. Cascade delete all users of this role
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

    if (users && users.length > 0) {
      const userIds = users.map((u) => u.id);
      
      // Delete child records for all these users in bulk
      for (const { table, column } of relatedTables) {
        const { error } = await supabaseAdmin.from(table).delete().in(column, userIds);
        if (error) {
          console.warn(`Failed to bulk delete from ${table} for users:`, error.message);
        }
      }

      // Delete the users themselves
      const { error: deleteUsersError } = await supabaseAdmin
        .from("users")
        .delete()
        .in("id", userIds);
      if (deleteUsersError) throw deleteUsersError;
    }

    // 3. Delete role permissions association
    const { error: deletePermsError } = await supabaseAdmin
      .from("role_permissions")
      .delete()
      .eq("role_id", id);
    if (deletePermsError) {
      console.warn("Failed to delete role_permissions constraint:", deletePermsError.message);
    }

    // 4. Finally delete the role itself
    const { error: deleteRoleError } = await supabaseAdmin
      .from("roles")
      .delete()
      .eq("id", id);
    if (deleteRoleError) throw deleteRoleError;

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "Role ID required" }, { status: 400 });

  if (!serviceRoleKey) {
    return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY not configured" }, { status: 500 });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const body = await request.json();
  const { name, description, permissions } = body;

  const payload = {};
  if (name !== undefined) payload.name = name.trim();
  if (description !== undefined) payload.description = description?.trim() || null;
  if (permissions !== undefined) payload.permissions = permissions;

  const { data, error } = await supabaseAdmin
    .from("roles")
    .update(payload)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: `Role "${name?.trim()}" already exists.` }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
