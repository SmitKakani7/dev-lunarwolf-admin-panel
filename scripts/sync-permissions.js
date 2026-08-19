const { createClient } = require("@supabase/supabase-js");
const fs = require("fs");
const path = require("path");

// 1. Manually parse .env.local
const envContent = fs.readFileSync(path.resolve(__dirname, "../.env.local"), "utf8");
const env = {};
envContent.split("\n").forEach((line) => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let value = match[2] ? match[2].trim() : "";
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }
    env[match[1]] = value;
  }
});

const supabaseUrl = (env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/rest\/v1\/?$/, "");
const supabaseServiceKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing Supabase credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);
const ADMIN_ROLE_ID = "336dcb21-5297-4f4d-9391-c0cc7151ecf1";

// 2. Read and parse src/config/permissions.js to get code-defined permissions dynamically
try {
  const permissionsPath = path.resolve(__dirname, "../src/config/permissions.js");
  const codeContent = fs.readFileSync(permissionsPath, "utf8");
  
  // Strip "export" keywords to make it executable as plain JS
  const cleanCode = codeContent.replace(/export\s+/g, "");
  
  // Execute code to extract the flat system permissions list
  const runCode = new Function("exports", `${cleanCode}\nreturn getFlatSystemPermissions();`);
  const codePermissions = runCode({});
  
  console.log(`Parsed ${codePermissions.length} permissions from src/config/permissions.js`);

  async function run() {
    console.log("Upserting all code-defined permissions to Supabase...");
    const inserts = codePermissions.map(p => ({
      name: p.name.trim(),
      description: p.description?.trim() || null
    }));

    const { error: upsertError } = await supabase
      .from("permissions")
      .upsert(inserts, { onConflict: "name" });

    if (upsertError) {
      console.error("Error upserting permissions:", upsertError);
      process.exit(1);
    }
    console.log("Permissions successfully upserted to database.");

    console.log("Fetching all permissions from Supabase to gather database IDs...");
    const { data: dbPermissions, error: selectError } = await supabase
      .from("permissions")
      .select("id, name");

    if (selectError) {
      console.error("Error fetching permissions:", selectError);
      process.exit(1);
    }

    const allPermissionIds = dbPermissions.map(p => p.id);
    console.log(`Found ${allPermissionIds.length} total permissions in database.`);

    console.log(`Assigning all permissions to the Admin role (${ADMIN_ROLE_ID})...`);
    const { data: updatedRole, error: roleError } = await supabase
      .from("roles")
      .update({ permissions: allPermissionIds })
      .eq("id", ADMIN_ROLE_ID)
      .select();

    if (roleError) {
      console.error("Error updating Admin role:", roleError);
      process.exit(1);
    }

    console.log("Admin role successfully updated in database with all permissions!");
    console.log("Synchronized permissions:", dbPermissions.map(p => p.name));
  }

  run();
} catch (e) {
  console.error("Failed to parse code permissions or run sync:", e);
  process.exit(1);
}
