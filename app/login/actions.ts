"use server";

import { redirect } from "next/navigation";
import { database } from "@/lib/auth";

export async function signIn(_previous: string, form: FormData) {
  const db = await database();
  if (!db) return "Sign-in is unavailable until Supabase is configured.";
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return "Enter your email and password.";
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.status === 429) return "Too many sign-in attempts. Try again in a few minutes.";
    return error.code === "invalid_credentials" ? "Email or password is incorrect." : "Sign-in failed. Try again.";
  }
  const { data: profile } = await db.from("profiles").select("id").eq("id", data.user.id).maybeSingle();
  if (!profile) {
    await db.auth.signOut({ scope: "local" });
    return "Your account needs a ReliefTrack staff or admin profile.";
  }
  redirect("/");
}
