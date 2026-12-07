import { AggregateBars } from "./aggregate-bars";
import type { OperationOption } from "../lib/records";
import type { SavedReport } from "../lib/reports";

const dateTime = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila",
});

export function ReportDocument({ report, operation }: { report: SavedReport; operation?: OperationOption }) {
  const { scope, narrative, totals } = report.content;
  return <article className={"report-document" + (report.verified_at ? " report-verified" : " report-unverified")}>
    <section className="dashboard-card" aria-labelledby="report-summary">
      <div className="dashboard-card-heading">
        <div><h2 id="report-summary">{report.verified_at ? "Verified distribution summary" : "Draft distribution summary"}</h2>
          <p>{operation?.name ?? "Distribution operation"} · {scope}</p></div>
        <span className="record-count">{report.verified_at ? "Verified" : "Draft"}</span>
      </div>
      <p className="report-narrative">{narrative}</p>
      <dl className="report-dates">
        <div><dt>Generated</dt><dd><time dateTime={report.generated_at}>{dateTime.format(new Date(report.generated_at))}</time></dd></div>
        {report.verified_at && <div><dt>Verified</dt><dd><time dateTime={report.verified_at}>{dateTime.format(new Date(report.verified_at))}</time></dd></div>}
      </dl>
    </section>
    <div className="dashboard-columns dashboard-charts">
      <section className="dashboard-card" aria-labelledby="report-coverage">
        <div className="dashboard-card-heading"><div><h2 id="report-coverage">Served vs unserved by purok</h2>
          <p>{totals.households} registered in this report’s scope</p></div></div>
        <AggregateBars empty="No households in scope." bars={[{ label: scope, segments: [
          { label: "served", value: totals.served },
          { label: "unserved", value: totals.unserved, secondary: true },
        ] }]} />
      </section>
      <section className="dashboard-card" aria-labelledby="report-stock">
        <div className="dashboard-card-heading"><div><h2 id="report-stock">Packs distributed vs remaining</h2>
          <p>{totals.packs_received} received across the operation</p></div></div>
        <AggregateBars empty="No stock recorded." bars={[{ label: "Operation stock", segments: [
          { label: "distributed", value: totals.packs_distributed_shared },
          { label: "remaining", value: totals.packs_remaining_shared, secondary: true },
        ] }]} />
      </section>
    </div>
  </article>;
}
