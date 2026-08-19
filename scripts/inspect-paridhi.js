const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = "https://fgldtveygsiiuhjkyacf.supabase.co";
const serviceRoleKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZnbGR0dmV5Z3NpaXVoamt5YWNmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTE3MDU0MiwiZXhwIjoyMDk0NzQ2NTQyfQ.QSjtzKi6ANFBBQf2yMgkgQh8W4os34cWExIomIb0FW0";

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false },
});

async function main() {
  // Find Paridhi Bhagat
  console.log("Searching for user Paridhi Bhagat...");
  const { data: users, error: userError } = await supabase
    .from("users")
    .select("id, first_name, last_name, email, role_id, roles(id, name, permissions)")
    .ilike("first_name", "%Paridhi%");
    
  if (userError) throw userError;
  
  if (!users || users.length === 0) {
    console.log("User Paridhi Bhagat not found.");
    return;
  }
  
  const user = users[0];
  console.log("\nUser Details:");
  console.log(`- Name: ${user.first_name} ${user.last_name}`);
  console.log(`- Email: ${user.email}`);
  console.log(`- Role ID: ${user.role_id}`);
  console.log(`- Role Name: ${user.roles?.name}`);
  console.log(`- Role Permissions IDs:`, user.roles?.permissions);
  
  if (user.roles?.permissions && user.roles.permissions.length > 0) {
    const { data: perms, error: permsError } = await supabase
      .from("permissions")
      .select("id, name")
      .in("id", user.roles.permissions);
      
    if (permsError) throw permsError;
    console.log("\nResolved Permissions Names:");
    perms.forEach((p) => {
      console.log(`- "${p.name}"`);
    });
  } else {
    console.log("\nThis role has no permissions checked in the database.");
  }
}

main().catch(console.error);
