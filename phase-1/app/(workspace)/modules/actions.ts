"use server";

import { revalidatePath, updateTag } from "next/cache";
import type { ActionResult } from "../../../components/action-form";
import { requireAdmin, requireSession } from "../../../lib/auth";
import { operationsCacheTag } from "../../../lib/record-data";
import { claimsPath, duplicateClaimMessage, householdsPath, maxPgInteger, operationsPath, sectors } from "../../../lib/records";

function text(form: FormData, name: string, maxLength = 160) {
  const entry = form.get(name);
  if (typeof entry !== "string") return "";
  const value = entry.trim();
  return value.length <= maxLength ? value : "";
}

function integer(form: FormData, name: string, min: number) {
  const value = text(form, name);
  if (!/^\d+$/.test(value)) return null;
  const number = Number(value);
  return number >= min && number <= maxPgInteger ? number : null;
}

function validId(value: string) {
  return /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000-")) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const failed = (message: string): ActionResult => ({ kind: "error", message });

function databaseError(error: { code: string; message: string }, fallback: string) {
  if (error.code === "PT409") return failed(error.message);
  if (error.code === "42501") return failed("You do not have access to this record.");
  return failed(fallback);
}

export async function saveHousehold(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const { db, profile } = await requireSession();
  if (profile.role !== "staff") return failed("Only Staff can register or edit households.");
  const id = text(form, "id");
  const reference_code = text(form, "reference_code", 64).toUpperCase();
  const head_of_household = text(form, "head_of_household");
  const purok = profile.assigned_purok;
  const address = text(form, "address", 240);
  const household_size = integer(form, "household_size", 1);
  const sector_tag = text(form, "sector_tag");

  if ((form.has("id") && !validId(id)) || !reference_code || !head_of_household ||
      typeof purok !== "string" || !purok.trim() || !address ||
      household_size === null || !sectors.some(sector => sector.value === sector_tag)) {
    return failed("Complete the household fields using valid values.");
  }

  const values = { reference_code, head_of_household, purok, address, household_size, sector_tag };
  const query = id ? db.from("households").update(values).eq("id", id) : db.from("households").insert(values);
  const { data, error } = await query.select("id").maybeSingle();

  if (error?.code === "23505") return failed("This reference code is already registered.");
  if (error) return databaseError(error, "The household could not be saved.");
  if (!data) return failed("The household is unavailable.");
  revalidatePath(householdsPath);
  revalidatePath(claimsPath);
  revalidatePath("/");
  return { kind: "success", message: id ? "Household updated." : "Household registered." };
}

export async function deleteHousehold(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const { db, profile } = await requireSession();
  if (profile.role !== "staff") return failed("Only Staff can delete households.");
  const id = text(form, "id");
  if (!validId(id)) return failed("Choose a valid household.");
  const { data, error } = await db.from("households").delete().eq("id", id).select("id").maybeSingle();
  if (error) return databaseError(error, "The household could not be deleted.");
  if (!data) return failed("The household is unavailable.");
  revalidatePath(householdsPath);
  revalidatePath(claimsPath);
  revalidatePath("/");
  return { kind: "success", message: "Household deleted." };
}

export async function saveOperation(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const id = text(form, "id");
  const name = text(form, "name");
  const operation_date = text(form, "operation_date");
  const source = text(form, "source");
  const items_per_pack = text(form, "items_per_pack", 500);
  const packs_received = integer(form, "packs_received", 0);

  if ((form.has("id") && !validId(id)) || !name || !validDate(operation_date) || !source ||
      !items_per_pack || packs_received === null) {
    return failed("Complete the operation fields using valid values.");
  }

  const values = { name, operation_date, source, items_per_pack, packs_received };
  const query = id ? db.from("relief_operations").update(values).eq("id", id) : db.from("relief_operations").insert(values);
  const { data, error } = await query.select("id").maybeSingle();

  if (error) return databaseError(error, "The operation could not be saved.");
  if (!data) return failed("The operation is unavailable.");
  updateTag(operationsCacheTag);
  revalidatePath(operationsPath);
  revalidatePath(claimsPath);
  revalidatePath("/");
  return { kind: "success", message: id ? "Operation updated." : "Operation created." };
}

export async function deleteOperation(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const id = text(form, "id");
  if (!validId(id)) return failed("Choose a valid operation.");
  const { data, error } = await db.from("relief_operations").delete().eq("id", id).select("id").maybeSingle();
  if (error) return databaseError(error, "The operation could not be deleted.");
  if (!data) return failed("The operation is unavailable.");
  updateTag(operationsCacheTag);
  revalidatePath(operationsPath);
  revalidatePath(claimsPath);
  revalidatePath("/");
  return { kind: "success", message: "Operation deleted." };
}

export async function recordClaim(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const { db } = await requireSession();
  const operation_id = text(form, "operation");
  const household_id = text(form, "household");
  if (!validId(operation_id) || !validId(household_id)) return failed("Select an operation and a household.");

  const { error } = await db.from("claims").insert({ operation_id, household_id });
  if (error?.code === "23505") {
    revalidatePath(claimsPath);
    return failed(duplicateClaimMessage);
  }
  if (error) return databaseError(error, "The claim could not be recorded.");
  revalidatePath(claimsPath);
  revalidatePath("/");
  return { kind: "success", message: "Claim recorded." };
}
