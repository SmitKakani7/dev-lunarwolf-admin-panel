import { supabase } from "@/lib/supabaseClient";

const TABLES = {
  projects: "projects",
  lead_sources: "lead_sources",
  lead_statuses: "lead_statuses",
};

const getTable = (tableKey) => {
  const table = TABLES[tableKey];
  if (!table) throw new Error("Invalid lookup table");
  return table;
};

export async function fetchLookupItems(tableKey) {
  const table = getTable(tableKey);
  const { data, error } = await supabase
    .from(table)
    .select("id, value, label, created_at")
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function createLookupItem(tableKey, payload) {
  const table = getTable(tableKey);
  const label = payload?.label?.trim();
  const value = label.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");

  const { data, error } = await supabase
    .from(table)
    .insert({ value, label })
    .select("id, value, label, created_at")
    .single();

  if (error) {
    if (error.code === "23505") throw new Error(`"${label}" already exists.`);
    throw error;
  }
  return data;
}

export async function updateLookupItem(tableKey, id, payload) {
  const table = getTable(tableKey);
  const label = payload?.label?.trim();
  const value = label.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");

  const { data, error } = await supabase
    .from(table)
    .update({ value, label })
    .eq("id", id)
    .select("id, value, label, created_at")
    .single();

  if (error) {
    if (error.code === "23505") throw new Error(`"${label}" already exists.`);
    throw error;
  }
  return data;
}

const LOOKUP_COLUMN_MAP = {
  projects: "project",
  lead_sources: "source",
  lead_statuses: "status",
};

export async function deleteLookupItem(tableKey, id) {
  const table = getTable(tableKey);

  // 1. Fetch the lookup item first to get its value slug
  const { data: item, error: fetchError } = await supabase
    .from(table)
    .select("value")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) throw fetchError;

  if (item && item.value) {
    const columnName = LOOKUP_COLUMN_MAP[tableKey];
    if (columnName) {
      // 2. Fetch all matching leads from crm_leads
      const { data: leads, error: fetchLeadsError } = await supabase
        .from("crm_leads")
        .select("id")
        .eq(columnName, item.value);

      if (fetchLeadsError) throw fetchLeadsError;

      if (leads && leads.length > 0) {
        const leadIds = leads.map((l) => l.id);

        // 3. Delete dependent child records for these leads in child tables to avoid foreign key violations
        const childTables = [
          { table: "crm_lead_activities", column: "lead_id" },
          { table: "crm_lead_assignment_history", column: "lead_id" },
          { table: "crm_meetings", column: "lead_id" },
          { table: "crm_follow_up_reminders", column: "lead_id" },
        ];

        for (const { table: childTable, column: childCol } of childTables) {
          const { error: deleteChildError } = await supabase
            .from(childTable)
            .delete()
            .in(childCol, leadIds);

          if (deleteChildError) {
            console.warn(`Failed to delete related records from ${childTable}:`, deleteChildError.message);
          }
        }

        // 4. Delete the crm_leads themselves
        const { error: deleteLeadsError } = await supabase
          .from("crm_leads")
          .delete()
          .in("id", leadIds);

        if (deleteLeadsError) throw deleteLeadsError;
      }
    }
  }

  // 5. Finally delete the lookup item itself
  const { error } = await supabase
    .from(table)
    .delete()
    .eq("id", id);
  if (error) throw error;
}

export async function deleteLeadFromSupabase(leadId) {
  // 1. Delete dependent child records
  const childTables = [
    { table: "crm_lead_activities", column: "lead_id" },
    { table: "crm_lead_assignment_history", column: "lead_id" },
    { table: "crm_meetings", column: "lead_id" },
    { table: "crm_follow_up_reminders", column: "lead_id" },
  ];

  for (const { table: childTable, column: childCol } of childTables) {
    const { error: deleteChildError } = await supabase
      .from(childTable)
      .delete()
      .eq(childCol, leadId);

    if (deleteChildError) {
      console.warn(`Failed to delete related records from ${childTable}:`, deleteChildError.message);
    }
  }

  // 2. Delete the lead itself
  const { error } = await supabase
    .from("crm_leads")
    .delete()
    .eq("id", leadId);

  if (error) throw error;
}
