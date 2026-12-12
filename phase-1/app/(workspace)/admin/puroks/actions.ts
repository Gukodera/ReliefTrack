"use server";

import { revalidatePath, updateTag } from "next/cache";
import type { ActionResult } from "../../../../components/action-form";
import { requireAdmin } from "../../../../lib/auth";
import { puroksCacheTag } from "../../../../lib/record-data";
import { claimsPath, householdsPath, puroksPath, staffPath } from "../../../../lib/records";
import { reportsPath } from "../../../../lib/reports";

export async function savePurok(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const input = form.get("name");
  const name = typeof input === "string" ? input.trim() : "";
  if (!name || name.length > 80) return { kind: "error", message: "Enter a purok name of up to 80 characters." };

  const original = form.get("original");
  if (original !== null && (typeof original !== "string" || !original.trim())) {
    return { kind: "error", message: "Select a purok to rename." };
  }
  const renaming = typeof original === "string";
  const { data, error } = renaming
    ? await db.rpc("rename_purok", { old_name: original, new_name: name })
    : await db.from("puroks").insert({ name });
  if (error?.code === "23505") return { kind: "error", message: "That purok already exists." };
  if (error) return { kind: "error", message: "The purok could not be saved. Check the directory setup and try again." };
  if (renaming && data !== true) return { kind: "error", message: "The purok was already renamed. Return to the directory and choose it again." };

  updateTag(puroksCacheTag);
  revalidatePath(puroksPath);
  revalidatePath(staffPath);
  if (renaming) {
    revalidatePath("/");
    revalidatePath(householdsPath);
    revalidatePath(claimsPath);
    revalidatePath(reportsPath);
  }
  return { kind: "success", message: renaming ? "Purok renamed." : "Purok added." };
}

export async function deletePurok(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const name = form.get("name");
  if (typeof name !== "string" || !name.trim()) return { kind: "error", message: "Choose a purok to delete." };
  const { data, error } = await db.rpc("delete_unused_purok", { target_name: name });
  if (error?.code === "23503") return { kind: "error", message: "This purok is still assigned to staff or households." };
  if (error?.code === "PT409") return { kind: "error", message: error.message };
  if (error) return { kind: "error", message: "The purok could not be deleted. Try again." };
  if (!data) return { kind: "error", message: "This purok is no longer in the directory." };

  updateTag(puroksCacheTag);
  revalidatePath(puroksPath);
  revalidatePath(staffPath);
  return { kind: "success", message: "Purok deleted." };
}
