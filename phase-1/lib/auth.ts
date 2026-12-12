import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { supabaseConfig } from "./supabase";

type Profile = {
  id: string;
  full_name: string;
  role: "admin" | "staff";
  assigned_purok: string | null;
  disabled_at: string | null;
};

export const createSessionClient = cache(async () => {
  const config = supabaseConfig();
  if (!config) return null;

  const jar = await cookies();
  return createServerClient(config.url, config.key, {
    cookieOptions: { httpOnly: true },
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        try {
          for (const { name, value, options } of values) jar.set(name, value, options);
        } catch {
          // Proxy writes refreshed cookies before Server Components render.
        }
      }
    }
  });
});

export const getSession = cache(async () => {
  const db = await createSessionClient();
  if (!db) return null;

  const { data: { user } } = await db.auth.getUser();
  if (!user) return null;

  const { data: profile, error } = await db.from("profiles")
    .select("id, full_name, role, assigned_purok, disabled_at").eq("id", user.id).maybeSingle<Profile>();
  if (error) throw new Error("Could not load your account profile.");
  return profile && !profile.disabled_at ? { db, profile } : null;
});

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireAdmin() {
  const session = await requireSession();
  if (session.profile.role !== "admin") redirect("/access-denied");
  return session;
}

export function createProvisioningClient() {
  const config = supabaseConfig();
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!config || !key) return null;
  return createClient(config.url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
}
