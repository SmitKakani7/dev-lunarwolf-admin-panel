import { createClient } from "@supabase/supabase-js";

// The env var may include the /rest/v1/ path — strip it to get the base project URL
const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/, "");
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase env vars: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Create a Supabase client with the user's access token for authenticated RPC/query calls.
 * Use this when Supabase RLS policies require the user's JWT (from the backend).
 *
 * @returns {import('@supabase/supabase-js').SupabaseClient}
 */
export function getAuthenticatedSupabaseClient() {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  if (!token) return supabase;

  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
}
