"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "../../../../components/action-form";
import { requireAdmin } from "../../../../lib/auth";
import { puroksPath, staffPath } from "../../../../lib/records";

export async function addPurok(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const input = form.get("name");
  const name = typeof input === "string" ? input.trim() : "";
  if (!name || name.length > 80) return { kind: "error", message: "Enter a purok name of up to 80 characters." };

  const { error } = await db.from("puroks").insert({ name });
  if (error?.code === "23505") return { kind: "error", message: "That purok already exists." };
  if (error) return { kind: "error", message: "The purok could not be added. Check the directory setup and try again." };

  revalidatePath(puroksPath);
  revalidatePath(staffPath);
  return { kind: "success", message: "Purok added." };
}
