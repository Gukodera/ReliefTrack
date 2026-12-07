export const reportsPath = "/modules/ai-report";
export const reportApiPath = "/api/report";

export type ReportTotals = {
  households: number;
  served: number;
  unserved: number;
  packs_received: number;
  packs_distributed_shared: number;
  packs_remaining_shared: number;
};

export type ReportContent = {
  scope: string;
  narrative: string;
  totals: ReportTotals;
};

export type SavedReport = {
  id: string;
  operation_id: string;
  generated_at: string;
  verified_at: string | null;
  content: ReportContent;
};

export function isReportId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

export function readTotals(value: unknown): ReportTotals | null {
  if (!value || typeof value !== "object") return null;
  const totals = value as ReportTotals;
  const { households, served, unserved, packs_received, packs_distributed_shared, packs_remaining_shared } = totals;
  if (![households, served, unserved, packs_received, packs_distributed_shared, packs_remaining_shared]
    .every(count => Number.isSafeInteger(count) && count >= 0) ||
    households !== served + unserved || packs_received !== packs_distributed_shared + packs_remaining_shared) return null;
  return { households, served, unserved, packs_received, packs_distributed_shared, packs_remaining_shared };
}

export function readReport(value: string): ReportContent | null {
  try {
    const data = JSON.parse(value);
    const totals = readTotals(data?.totals);
    if (!totals || typeof data.scope !== "string" || typeof data.narrative !== "string") return null;
    return { scope: data.scope, narrative: data.narrative, totals };
  } catch {
    return null;
  }
}

export function reportCsv(report: SavedReport) {
  const { content: { scope, narrative, totals }, generated_at, verified_at } = report;
  const rows = [
    ["Section", "Series", "Value"],
    ["Report", "Dataset", "Simulated data only"],
    ["Report", "Generated at", generated_at],
    ["Report", "Verified at", verified_at ?? ""],
    ["Report", "Verified summary", narrative],
    ["Household coverage by purok", "Purok", scope],
    ["Household coverage by purok", "Registered", totals.households],
    ["Household coverage by purok", "Served", totals.served],
    ["Household coverage by purok", "Unserved", totals.unserved],
    ["Operation pack stock", "Received", totals.packs_received],
    ["Operation pack stock", "Distributed", totals.packs_distributed_shared],
    ["Operation pack stock", "Remaining", totals.packs_remaining_shared],
  ];
  return "\uFEFF" + rows.map(row => row.map(value => {
    let cell = String(value);
    if (/^\s*[=+@-]|^[\t\r\n]/.test(cell)) cell = "'" + cell;
    return '"' + cell.replaceAll('"', '""') + '"';
  }).join(",")).join("\r\n");
}
