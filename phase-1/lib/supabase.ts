import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

let client: SupabaseClient | undefined;

export function getSupabaseClient() {
  if (client) return client;
  const config = supabaseConfig();
  if (!config) {
    throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY before using Supabase.");
  }
  client = createClient(config.url, config.key);
  return client;
}
