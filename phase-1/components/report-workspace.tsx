import Link from "next/link";
import { findReport, listReports } from "../lib/report-data";
import { listOperationOptions, listPuroks } from "../lib/record-data";
import { formatDate } from "../lib/records";
import { isReportId, reportsPath } from "../lib/reports";
import type { requireSession } from "../lib/auth";
import { PrintReportButton, ReportGenerator, ReportReview } from "./report-controls";
import { ReportDocument } from "./report-document";

export async function ReportWorkspace({ session, draftId, print }: {
  session: Awaited<ReturnType<typeof requireSession>>;
  draftId?: string;
  print: boolean;
}) {
  const { profile, db } = session;
  const staff = profile.role === "staff";
  const [options, puroks, drafts, selected] = await Promise.all([
    listOperationOptions(db),
    staff || print ? Promise.resolve([]) : listPuroks(db),
    print ? Promise.resolve([]) : listReports(db),
    isReportId(draftId) ? findReport(db, draftId) : Promise.resolve(null),
  ]);
  if (!options || !puroks || !drafts || selected?.error) return <section className="panel">
    <h1>AI Report</h1><p className="notice error" role="alert">Report records could not be loaded. Try reloading the page.</p>
  </section>;

  const operations = options.sort((a, b) => b.operation_date.localeCompare(a.operation_date) || a.name.localeCompare(b.name));
  const operationById = new Map(operations.map(operation => [operation.id, operation]));
  const report = draftId ? selected?.report : drafts[0];
  if (print) return <section className="report-page report-print-page dashboard">
    <header className="report-print-heading">
      <div><h1>ReliefTrack distribution report</h1><p>Simulated data only</p></div>
      <div className="report-actions report-print-controls">
        <Link className="quiet-button" href={reportsPath + (isReportId(draftId) ? "?draft=" + draftId : "")}>Back to AI Report</Link>
        {report?.verified_at && <PrintReportButton />}
      </div>
    </header>
    {report?.verified_at ? <ReportDocument report={report} operation={operationById.get(report.operation_id)} />
      : <p className="notice error" role="alert">A verified report is required for print export.</p>}
  </section>;

  return <section className="report-page module-page records-workspace">
    <header className="records-heading">
      <div><h1>AI Report</h1><p>Distribution summaries for staff review · Simulated data only</p></div>
    </header>
    <ReportGenerator operations={operations} puroks={puroks} staffScope={staff ? profile.assigned_purok : null} />
    {drafts.length > 0 && <section className="record-card report-controls" aria-labelledby="saved-reports">
      <h2 id="saved-reports">Recent reports</h2>
      <ul className="report-list">
        {drafts.map(draft => <li key={draft.id}><Link href={reportsPath + "?draft=" + draft.id}
          aria-current={draft.id === report?.id ? "page" : undefined}>
          <span>{operationById.get(draft.operation_id)?.name ?? "Distribution operation"}</span>
          <span>{draft.content.scope} · {formatDate(draft.generated_at)}</span>
          <span className="record-count">{draft.verified_at ? "Verified" : "Draft"}</span>
        </Link></li>)}
      </ul>
    </section>}
    {draftId && !report && <p className="notice error" role="alert">Report unavailable.</p>}
    {report && <>
      <ReportDocument report={report} operation={operationById.get(report.operation_id)} />
      <ReportReview key={report.id} id={report.id} verified={Boolean(report.verified_at)} staff={staff} />
    </>}
  </section>;
}
