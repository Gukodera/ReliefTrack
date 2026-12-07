import { ArrowRight, CalendarDays, ClipboardCheck, PackageOpen, Plus, UsersRound } from "lucide-react";
import Link from "next/link";
import { DashboardCharts } from "../../components/dashboard-charts";
import { DashboardInventory } from "../../components/dashboard-inventory";
import { OperationCalendar } from "../../components/operation-calendar";
import { requireSession } from "../../lib/auth";
import { dateKey } from "../../lib/calendar";
import { summarizeDashboard } from "../../lib/dashboard";
import { loadDashboardData } from "../../lib/record-data";
import { claimsPath, formatDate, householdsPath } from "../../lib/records";

const countFormat = new Intl.NumberFormat("en-PH");

export default async function Home() {
  const { db, profile } = await requireSession();
  const data = await loadDashboardData(db);
  const today = dateKey(new Date());
  const scope = profile.role === "staff" ? profile.assigned_purok : "All puroks";

  if (!data) return <section className="panel"><h1>Operations overview</h1>
    <p className="notice error" role="alert">Dashboard records could not be loaded. You can still open modules from the sidebar.</p>
  </section>;

  const { households, operations, claims, stock } = data;
  const { current, scheduled, registered, served, days, puroks } = summarizeDashboard(households, operations, claims, today);
  const operationNames = new Map(scheduled.map(operation => [operation.id, operation.name]));
  const stockById = stock ? new Map(stock.map(item => [item.id, item])) : null;
  const currentStock = current && stockById?.get(current.id);
  const rate = households.length ? Math.round(100 * served / households.length) : 0;
  const metrics = [
    { label: "Households registered", value: households.length, icon: UsersRound, color: "blue" },
    { label: "Claims recorded", value: claims.length, icon: ClipboardCheck, color: "violet" },
    { label: "Packs remaining", value: currentStock ? currentStock.packs_received - currentStock.distributed : null, icon: PackageOpen, color: "gold" },
    { label: "Operations active today", value: scheduled.filter(operation => operation.operation_date === today).length, icon: CalendarDays, color: "green" },
  ];

  return <section className="dashboard">
    <header className="dashboard-intro">
      <div><p className="dashboard-scope">{scope} <span>·</span> Simulated data only</p><h1>Operations overview</h1>
        <p>Track distribution activity and upcoming operations.</p></div>
      <Link href={claimsPath + "?new=1"} className="primary-link"><Plus size={18} aria-hidden />Record a claim</Link>
    </header>
    <dl className="dashboard-metrics">
      {metrics.map(({ label, value, icon: Icon, color }) => <div key={label} className="metric">
        <span className={"metric-icon tone-" + color}><Icon size={20} aria-hidden /></span>
        <div><dt>{label}</dt><dd>{value === null ? "—" : countFormat.format(value)}</dd></div>
      </div>)}
    </dl>

    <DashboardCharts puroks={puroks} days={days} />

    <div className="dashboard-columns">
      <div className="dashboard-stack">
        <DashboardInventory operations={scheduled} stock={stockById} current={current} />
        <section className="dashboard-card" aria-labelledby="coverage-title">
          <div className="dashboard-card-heading">
            <div><h2 id="coverage-title">Household coverage</h2><p>{current?.name ?? "Awaiting a distribution operation"}</p></div>
            <Link className="dashboard-link" href={householdsPath}>Registry <ArrowRight size={15} aria-hidden /></Link>
          </div>
          {current && (puroks.length ? <>
            <div className="coverage-body">
              <div className="coverage-ring" style={{ background: "conic-gradient(var(--dashboard-accent) " + rate + "%, #e9edf7 0)" }}>
                <strong aria-label={rate + "% of households served"}>{rate}%</strong>
              </div>
              <dl className="coverage-legend">
                <div><dt>Served in this operation</dt><dd>{countFormat.format(served)}</dd></div>
                <div><dt>Unserved in this operation</dt><dd>{countFormat.format(households.length - served)}</dd></div>
              </dl>
            </div>
            <table className="dashboard-table coverage-table">
              <caption className="visually-hidden">Households served and unserved by purok</caption>
              <thead><tr><th scope="col">Purok</th><th scope="col">Served</th><th scope="col">Unserved</th></tr></thead>
              <tbody>{puroks.map(group => <tr key={group.purok}>
                <th scope="row">{group.purok}</th>
                <td>{countFormat.format(group.served)}</td>
                <td>{countFormat.format(group.registered - group.served)}</td>
              </tr>)}</tbody>
            </table>
          </> : <p className="dashboard-empty">No registered households in your scope.</p>)}
        </section>
      </div>
      <div className="dashboard-stack">
        <section className="dashboard-card recent-card" aria-labelledby="recent-title">
          <div className="dashboard-card-heading"><div><h2 id="recent-title">Recent claims</h2><p>Latest activity in your scope</p></div>
            <Link className="dashboard-link" href={claimsPath}>History <ArrowRight size={15} aria-hidden /></Link></div>
          {claims.length ? <ol className="recent-claims" aria-label="Recent claims timeline">
            {claims.slice(0, 4).map(claim => <li key={claim.id}>
              <span className="metric-icon tone-green"><ClipboardCheck size={16} aria-hidden /></span>
              <div><strong>{registered.get(claim.household_id)?.reference_code ?? "Household"}</strong>
                <span>{operationNames.get(claim.operation_id) ?? "Distribution operation"}</span></div>
              <time dateTime={claim.claimed_at}>{formatDate(claim.claimed_at)}</time>
            </li>)}
          </ol> : <p className="dashboard-empty">No claims recorded yet.</p>}
        </section>
        <OperationCalendar today={today} operations={scheduled} />
      </div>
    </div>
  </section>;
}
