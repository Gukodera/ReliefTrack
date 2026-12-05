import "server-only";
import { requireSession } from "./auth";
import type { Claim, Draft, Household, Operation, Stock } from "./types";

type Result<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

async function allRows<T>(fetchPage: (from: number, to: number) => Result<T>) {
  const rows: T[] = [];
  const size = 500;
  for (let start = 0; ; start += size) {
    const { data, error } = await fetchPage(start, start + size - 1);
    if (error || !data) throw new Error("Could not load the workspace records.");
    rows.push(...data);
    if (data.length < size) return rows;
  }
}

export async function loadWorkspace(includeReports: boolean) {
  const { db, profile } = await requireSession();
  const [households, operations, claims, stock, drafts] = await Promise.all([
    allRows<Household>((from, to) => db.from("households").select("*").order("id").range(from, to)),
    allRows<Operation>((from, to) => db.from("relief_operations").select("*").order("id").range(from, to)),
    allRows<Claim>((from, to) => db.from("claims").select("*").order("id").range(from, to)),
    allRows<Stock>((from, to) => db.rpc("shared_stock").order("operation_id").range(from, to)),
    includeReports ? allRows<Draft>((from, to) => db.from("report_drafts")
      .select("id, operation_id, draft_text, generated_at, verified_at").order("id").range(from, to)) : []
  ]);
  return {
    profile,
    households: households.sort((a, b) => a.reference_code.localeCompare(b.reference_code)),
    operations: operations.sort((a, b) => b.operation_date.localeCompare(a.operation_date) || a.name.localeCompare(b.name)),
    claims: claims.sort((a, b) => b.claimed_at.localeCompare(a.claimed_at)),
    stock,
    drafts: drafts.sort((a, b) => b.generated_at.localeCompare(a.generated_at))
  };
}

export type WorkspaceData = Awaited<ReturnType<typeof loadWorkspace>>;
