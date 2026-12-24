const fs = require("fs");
const path = require("path");

// Manually parse .env.local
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

async function run() {
  console.log("Fetching DB schema definition from Supabase API...");
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/`, {
      headers: {
        "apikey": supabaseServiceKey,
        "Authorization": `Bearer ${supabaseServiceKey}`
      }
    });
    
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${await res.text()}`);
    }
    
    const schema = await res.json();
    console.log("TABLES AND VIEWS DEFINED:");
    const tables = Object.keys(schema.definitions || {});
    console.log(tables.join(", "));
    
    // Find references to "users" or "roles"
    console.log("\nLooking for foreign keys referencing 'users' or 'roles':");
    for (const [tableName, definition] of Object.entries(schema.definitions || {})) {
      const properties = definition.properties || {};
      for (const [propName, propDetails] of Object.entries(properties)) {
        if (propDetails.description && (propDetails.description.includes("users") || propDetails.description.includes("roles"))) {
          console.log(`- ${tableName}.${propName}: ${propDetails.description}`);
        }
      }
    }
  } catch (err) {
    console.error("Failed to inspect schema:", err);
  }
}

run();
