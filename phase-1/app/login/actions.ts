"use server";

import { redirect } from "next/navigation";
import { createSessionClient } from "../../lib/auth";
import type { ActionResult } from "../../components/action-form";

export async function signIn(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const email = form.get("email");
  const password = form.get("password");
  if (typeof email !== "string" || !email.trim() || email.length > 254 ||
      typeof password !== "string" || !password) {
    return { kind: "error", message: "Enter your email address and password." };
  }

  const db = await createSessionClient();
  if (!db) return { kind: "error", message: "Sign-in is unavailable until Supabase is configured." };

  const { data, error } = await db.auth.signInWithPassword({ email: email.trim(), password });
  if (error) {
    const message = error.code === "invalid_credentials"
      ? "Email or password is incorrect."
      : error.status === 429 ? "Too many attempts. Try again in a few minutes." : "Sign-in failed. Try again.";
    return { kind: "error", message };
  }

  const profile = await db.from("profiles").select("disabled_at").eq("id", data.user.id).maybeSingle();
  if (!profile.data) {
    await db.auth.signOut({ scope: "local" });
    const message = profile.error ? "Your profile could not be loaded." : "An administrator needs to assign your ReliefTrack profile.";
    return { kind: "error", message };
  }

  if (profile.data.disabled_at) {
    await db.auth.signOut({ scope: "local" });
    return { kind: "error", message: "Your staff account is disabled. Contact an administrator." };
  }

  redirect("/");
}
