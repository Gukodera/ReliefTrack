"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createProvisioningClient, requireAdmin } from "../../../../lib/auth";
import type { ActionResult } from "../../../../components/action-form";
import { puroksPath, staffPath } from "../../../../lib/records";

export async function createStaff(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const { db } = await requireAdmin();

  const full_name = String(form.get("full_name") ?? "").trim();
  const assigned_purok = form.get("assigned_purok");
  const email = String(form.get("email") ?? "").trim();
  const password = form.get("password");

  if (!full_name || full_name.length > 160 ||
      email.length > 254 || !/^\S+@\S+\.\S+$/.test(email) ||
      typeof password !== "string" || password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    return { kind: "error", message: "Enter a name, valid email address, and a password of at least 12 characters and at most 72 bytes." };
  }

  if (typeof assigned_purok !== "string" || !assigned_purok.trim()) {
    return { kind: "error", message: "Select an assigned purok." };
  }
  const assignment = await db.from("puroks").select("name").eq("name", assigned_purok).maybeSingle();
  if (assignment.error) return { kind: "error", message: "The assigned purok could not be checked. Try again." };
  if (!assignment.data) return { kind: "error", message: "This purok is no longer available. Reload the page and select an existing purok." };

  const admin = createProvisioningClient();
  if (!admin) return { kind: "error", message: "Staff provisioning requires SUPABASE_SECRET_KEY on the server." };

  const { data, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true,
    app_metadata: { relieftrack_staff: { full_name, assigned_purok } }
  });

  if (error) {
    const message = error.code === "email_exists" ? "An account already uses that email address." : "The staff account could not be created.";
    return { kind: "error", message };
  }

  if (!data.user) return { kind: "error", message: "Supabase did not confirm that the account was created." };
  const profile = await db.from("profiles").select("id").eq("id", data.user.id)
    .eq("role", "staff").maybeSingle();
  if (profile.error) {
    return { kind: "error", message: "The login was created, but its Staff profile could not be checked." };
  }
  if (!profile.data) {
    return { kind: "error", message: "The login was created, but its Staff profile is missing. Run the Staff profile repair in Supabase before signing in." };
  }

  revalidatePath(staffPath);
  revalidatePath(puroksPath);
  redirect(staffPath + "?saved=created");
}
