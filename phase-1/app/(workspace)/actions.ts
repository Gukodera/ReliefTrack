"use server";

import { redirect } from "next/navigation";
import { requireSession } from "../../lib/auth";
import type { ActionResult } from "../../components/action-form";

export async function signOut(): Promise<ActionResult> {
  const { db } = await requireSession();
  const { error } = await db.auth.signOut({ scope: "local" });
  if (error) return { kind: "error", message: "Sign-out failed. Try again." };
  redirect("/login?signedOut=1");
}
