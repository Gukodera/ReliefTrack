import "server-only";

import type { requireSession } from "./auth";
import { readReport, type SavedReport } from "./reports";

type DB = Awaited<ReturnType<typeof requireSession>>["db"];
type ReportRow = Omit<SavedReport, "content"> & { draft_text: string };
const columns = "id, operation_id, generated_at, verified_at, draft_text";

function parseRow(row: ReportRow): SavedReport | null {
  const { draft_text, ...fields } = row;
  const content = readReport(draft_text);
  return content ? { ...fields, content } : null;
}

export async function listReports(db: DB) {
  const { data, error } = await db.from("report_drafts").select(columns)
    .order("generated_at", { ascending: false }).order("id").limit(30);
  if (error || !data) return null;
  return data.map(parseRow).filter(report => report !== null);
}

export async function findReport(db: DB, id: string) {
  const { data, error } = await db.from("report_drafts").select(columns).eq("id", id).maybeSingle();
  return { report: data ? parseRow(data) : null, error };
}
