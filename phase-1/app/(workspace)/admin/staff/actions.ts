"use server";

import { revalidatePath } from "next/cache";
import { createProvisioningClient, requireAdmin } from "../../../../lib/auth";
import type { ActionResult } from "../../../../components/action-form";
import { puroksPath, staffPath } from "../../../../lib/records";

function isStaffId(id: FormDataEntryValue | null): id is string {
  return typeof id === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
}

export async function createStaff(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const { db, profile: creator } = await requireAdmin();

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
    app_metadata: { relieftrack_staff: { full_name, assigned_purok }, relieftrack_created_by: creator.id }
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
  return { kind: "success", message: "Staff account created." };
}

export async function setStaffStatus(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const id = form.get("id");
  const status = form.get("status");
  if (!isStaffId(id) || (status !== "disable" && status !== "enable")) {
    return { kind: "error", message: "Choose a valid staff account." };
  }

  const disabling = status === "disable";
  const query = db.from("profiles").update({ disabled_at: disabling ? new Date().toISOString() : null })
    .eq("id", id).eq("role", "staff");
  const { data, error } = await (disabling ? query.is("disabled_at", null) : query.not("disabled_at", "is", null))
    .select("id").maybeSingle();
  if (error) return { kind: "error", message: "Staff access could not be updated. Try again." };
  if (!data) return { kind: "error", message: "This account is unavailable or its status already changed." };
  revalidatePath(staffPath);
  return { kind: "success", message: disabling ? "Staff account disabled." : "Staff account re-enabled." };
}

export async function updateStaff(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const id = form.get("id");
  const name = form.get("full_name");
  const purok = form.get("assigned_purok");
  if (!isStaffId(id) || typeof name !== "string" || !name.trim() || name.trim().length > 160 ||
      typeof purok !== "string" || !purok.trim()) {
    return { kind: "error", message: "Enter a staff name and select an assigned purok." };
  }
  const { data, error } = await db.rpc("update_staff_details", {
    target: id, staff_name: name.trim(), purok_name: purok,
  });
  if (error?.code === "PT409") return { kind: "error", message: error.message };
  if (error) return { kind: "error", message: "Staff details could not be updated. Try again." };
  if (!data) return { kind: "error", message: "This staff account is unavailable." };

  revalidatePath(staffPath);
  revalidatePath(puroksPath);
  return { kind: "success", message: "Staff details updated." };
}

export async function deleteStaff(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const id = form.get("id");
  if (!isStaffId(id)) return { kind: "error", message: "Choose a valid staff account." };

  const { data: staff, error: lookupError } = await db.from("profiles").select("id").eq("id", id).eq("role", "staff").maybeSingle();
  if (lookupError || !staff) return { kind: "error", message: "This staff account is unavailable." };

  const history = await Promise.all([
    db.from("claims").select("id").eq("recorded_by", id).limit(1),
    db.from("report_drafts").select("id").eq("verified_by", id).limit(1),
    db.from("relief_operations").select("id").eq("created_by", id).limit(1),
  ]);
  if (history.some(check => check.error)) return { kind: "error", message: "Staff history could not be checked. Try again." };
  if (history.some(check => check.data?.length)) {
    return { kind: "error", message: "This account has recorded work. Disable it to remove access and keep its history." };
  }

  const admin = createProvisioningClient();
  if (!admin) return { kind: "error", message: "Staff deletion requires SUPABASE_SECRET_KEY on the server." };
  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) return { kind: "error", message: "The account could not be deleted. Disable it if you need to remove access." };

  revalidatePath(staffPath);
  revalidatePath(puroksPath);
  return { kind: "success", message: "Staff account deleted." };
}
