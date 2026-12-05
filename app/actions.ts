"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession, provisioningClient } from "@/lib/auth";
import { field, integer, isUuid, validDate } from "@/lib/validation";
import { sectors, type Sector } from "@/lib/types";

export type Feedback = { kind: "success" | "error"; message: string } | null;
const fail = (message: string): Feedback => ({ kind: "error", message });

function success(message: string): Feedback {
  revalidatePath("/");
  return { kind: "success", message };
}

function databaseError(error: { code: string; message: string }, fallback: string): Feedback {
  if (error.code === "PT409") return fail(error.message);
  if (error.code === "42501") return fail("You do not have permission to perform this action.");
  return fail(fallback);
}

export async function mutate(_previous: Feedback, form: FormData): Promise<Feedback> {
  const session = await getSession();
  if (!session) return fail("Your session ended. Sign in again.");
  const { db, profile } = session;
  const action = field(form, "action");
  const id = field(form, "id");

  if (action === "signout") {
    const { error } = await db.auth.signOut({ scope: "local" });
    if (error) return fail("Sign-out failed. Try again.");
    redirect("/login?signedOut=1");
  }

  if (action === "household-save") {
    const reference_code = field(form, "reference_code", 64).toUpperCase();
    const head_of_household = field(form, "head_of_household");
    const address = field(form, "address", 240);
    const purok = profile.role === "staff" ? profile.assigned_purok : field(form, "purok", 80);
    const household_size = integer(form, "household_size", 1);
    const sector_tag = field(form, "sector_tag") as Sector;
    if (!reference_code || !head_of_household || !address || !purok || household_size === null ||
        !sectors.includes(sector_tag) || (id && !isUuid(id))) {
      return fail("Complete all household fields using valid values.");
    }
    const values = { reference_code, head_of_household, address, purok, household_size, sector_tag };
    const query = id ? db.from("households").update(values).eq("id", id) : db.from("households").insert(values);
    const { data, error } = await query.select("id").maybeSingle();
    if (error?.code === "23505") return fail("This reference code is already registered.");
    if (error) return databaseError(error, "The household could not be saved.");
    return data ? success(id ? "Household updated." : "Household registered.") : fail("Household unavailable.");
  }

  if (action === "household-delete" || action === "operation-delete") {
    if (action === "operation-delete" && profile.role !== "admin") return fail("Administrator access is required.");
    if (!isUuid(id)) return fail("Choose a valid record.");
    const household = action === "household-delete";
    const { data, error } = await db.from(household ? "households" : "relief_operations")
      .delete().eq("id", id).select("id").maybeSingle();
    if (error) return databaseError(error, "The record could not be deleted.");
    return data ? success(household ? "Household deleted." : "Operation deleted.") : fail("Record unavailable.");
  }

  if (action === "operation-save") {
    if (profile.role !== "admin") return fail("Administrator access is required.");
    const name = field(form, "name");
    const operation_date = field(form, "operation_date");
    const source = field(form, "source");
    const items_per_pack = field(form, "items_per_pack", 500);
    const packs_received = integer(form, "packs_received", 0);
    if (!name || !validDate(operation_date) || !source || !items_per_pack || packs_received === null || (id && !isUuid(id))) {
      return fail("Complete all operation fields using valid values.");
    }
    const values = { name, operation_date, source, items_per_pack, packs_received };
    const query = id ? db.from("relief_operations").update(values).eq("id", id) : db.from("relief_operations").insert(values);
    const { data, error } = await query.select("id").maybeSingle();
    if (error) return databaseError(error, "The operation could not be saved.");
    return data ? success(id ? "Operation updated." : "Operation created.") : fail("Operation unavailable.");
  }

  if (action === "claim-record") {
    const operation = field(form, "operation");
    const household = field(form, "household");
    if (!isUuid(operation) || !isUuid(household)) return fail("Select an operation and household.");
    const { error } = await db.from("claims").insert({ operation_id: operation, household_id: household });
    if (error?.code === "23505") return fail("Duplicate blocked. This household already claimed a pack in this operation.");
    return error ? databaseError(error, "The claim could not be recorded.") : success("Claim recorded. One pack was distributed.");
  }

  if (action === "staff-create") {
    if (profile.role !== "admin") return fail("Administrator access is required.");
    const full_name = field(form, "full_name");
    const assigned_purok = field(form, "assigned_purok", 80);
    const email = field(form, "email", 254);
    const password = form.get("password");
    if (!full_name || !assigned_purok || !/^\S+@\S+\.\S+$/.test(email) ||
        typeof password !== "string" || password.length < 12 || password.length > 72 ||
        Buffer.byteLength(password, "utf8") > 72) return fail("Enter a name, purok, valid email and a password of 12 to 72 bytes.");
    const admin = provisioningClient();
    if (!admin) return fail("Account provisioning needs the Supabase server key.");
    const { error } = await admin.auth.admin.createUser({
      email, password, email_confirm: true,
      app_metadata: { relieftrack_staff: { full_name, assigned_purok } }
    });
    if (error?.code === "email_exists") return fail("This email already has an account.");
    return error ? fail("The staff account could not be created.") : success("Staff account created.");
  }

  if (action === "report-verify") {
    if (profile.role !== "staff" || !isUuid(id) || form.get("reviewed") !== "on") {
      return fail("An assigned staff member must confirm review before verifying.");
    }
    const { error, data } = await db.rpc("verify_report", { target: id });
    if (error) return databaseError(error, "The draft could not be verified.");
    return data ? success("Report verified. CSV export is available.") : fail("Draft unavailable or already verified.");
  }

  return fail("Unknown workspace action.");
}
