"use server";

import { createProvisioningClient, requireAdmin } from "../../../../lib/auth";
import type { ActionResult } from "../../../../components/action-form";

export async function createStaff(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  await requireAdmin();

  const full_name = String(form.get("full_name") ?? "").trim();
  const assigned_purok = String(form.get("assigned_purok") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const password = form.get("password");

  if (!full_name || full_name.length > 160 || !assigned_purok || assigned_purok.length > 80 ||
      email.length > 254 || !/^\S+@\S+\.\S+$/.test(email) ||
      typeof password !== "string" || password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    return { kind: "error", message: "Enter a name, purok, valid email address, and a password of at least 12 characters and at most 72 bytes." };
  }

  const admin = createProvisioningClient();
  if (!admin) return { kind: "error", message: "Staff provisioning requires SUPABASE_SECRET_KEY on the server." };

  const { error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true,
    app_metadata: { relieftrack_staff: { full_name, assigned_purok } }
  });

  if (error) {
    const message = error.code === "email_exists" ? "An account already uses that email address." : "The staff account could not be created.";
    return { kind: "error", message };
  }

  return { kind: "success", message: "Staff account created." };
}
