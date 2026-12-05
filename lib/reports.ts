import type { ReportContent } from "./types";

export function readReport(value: string): ReportContent {
  return JSON.parse(value) as ReportContent;
}

export function reportCsv(report: ReportContent, generatedAt: string, verifiedAt: string) {
  const rows = [
    ["Field", "Value"],
    ["Dataset", "Simulated academic data"],
    ["Purok", report.scope ?? "All puroks"],
    ["Generated at", generatedAt],
    ["Verified at", verifiedAt],
    ["Households", report.totals.households],
    ["Served households", report.totals.served],
    ["Unserved households", report.totals.unserved],
    ["Shared packs received", report.totals.packs_received],
    ["Shared packs distributed", report.totals.packs_distributed_shared],
    ["Shared packs remaining", report.totals.packs_remaining_shared],
    ["Verified narrative", report.narrative]
  ];
  return "\uFEFF" + rows.map(row => row.map(value => {
    let cell = String(value);
    if (/^\s*[=+@-]|^[\t\r\n]/.test(cell)) cell = "'" + cell;
    return '"' + cell.replaceAll('"', '""') + '"';
  }).join(",")).join("\r\n");
}
