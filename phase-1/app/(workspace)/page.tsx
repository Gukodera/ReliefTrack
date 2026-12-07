import { ArrowRight, CalendarDays, ChartNoAxesColumnIncreasing, ClipboardCheck, Plus, ShieldCheck, UsersRound } from "lucide-react";
import Link from "next/link";
import { OperationCalendar } from "../../components/operation-calendar";
import { requireSession } from "../../lib/auth";
import { calendarDate, dateKey, shiftDay } from "../../lib/calendar";
import { loadClaimData } from "../../lib/record-data";
import { claimsPath, formatDate, householdsPath } from "../../lib/records";

const countFormat = new Intl.NumberFormat("en-PH");
const weekday = new Intl.DateTimeFormat("en-PH", { weekday: "short", timeZone: "UTC" });

export default async function Home() {
  const { db, profile } = await requireSession();
  const data = await loadClaimData(db);
  const today = dateKey(new Date());
  const scope = profile.role === "staff" ? profile.assigned_purok : "All puroks";

  if (!data) return <section className="panel"><h1>Operations overview</h1>
    <p className="notice error" role="alert">Dashboard records could not be loaded. You can still open modules from the sidebar.</p>
  </section>;

  const { households, operations, claims } = data;
  const registered = new Map(households.map(household => [household.id, household]));
  const operationNames = new Map(operations.map(item => [item.id, item.name]));
  const served = new Set(claims.filter(claim => registered.has(claim.household_id)).map(claim => claim.household_id)).size;
  const rate = households.length ? Math.round(100 * served / households.length) : 0;
  const upcoming = operations.filter(operation => operation.operation_date >= today).length;
  const buckets = new Map(Array.from({ length: 7 }, (_, index) => [shiftDay(today, index - 6), 0]));
  for (const claim of claims) {
    const day = dateKey(new Date(claim.claimed_at));
    const count = buckets.get(day);
    if (count !== undefined) buckets.set(day, count + 1);
  }
  const scale = Math.max(1, ...buckets.values());
  const metrics = [
    { label: "Registered households", value: households.length, icon: UsersRound, color: "blue" },
    { label: "Households served", value: served, icon: ShieldCheck, color: "green" },
    { label: "Recorded claims", value: claims.length, icon: ClipboardCheck, color: "violet" },
    { label: "Scheduled from today", value: upcoming, icon: CalendarDays, color: "gold" },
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
        <div><dt>{label}</dt><dd>{countFormat.format(value)}</dd></div>
      </div>)}
    </dl>
    <div className="dashboard-columns">
      <div className="dashboard-stack">
        <section className="dashboard-card activity-card" aria-labelledby="activity-title">
          <div className="dashboard-card-heading"><div><h2 id="activity-title">Claim activity</h2><p>Last 7 days · Philippine time</p></div>
            <span className="metric-icon tone-violet"><ChartNoAxesColumnIncreasing size={19} aria-hidden /></span></div>
          <ul className="activity-chart" aria-label="Claims recorded by day">
            {[...buckets].map(([day, count]) => <li key={day} className={day === today ? "activity-today" : undefined}>
              <div className="activity-track"><div className="activity-bar" style={{ height: count ? (count / scale * 82) + "%" : "3px" }}>
                <span>{countFormat.format(count)}<span className="visually-hidden"> claims</span></span>
              </div></div>
              <span>{weekday.format(calendarDate(day))}</span>
            </li>)}
          </ul>
        </section>
        <section className="dashboard-card" aria-labelledby="coverage-title">
          <div className="dashboard-card-heading"><div><h2 id="coverage-title">Household coverage</h2><p>Households with at least one recorded claim</p></div>
            <Link className="dashboard-link" href={householdsPath}>Registry <ArrowRight size={15} aria-hidden /></Link></div>
          <div className="coverage-body">
            <div className="coverage-ring" style={{ background: "conic-gradient(var(--dashboard-accent) " + rate + "%, #e9edf7 0)" }}>
              <strong>{households.length ? rate + "%" : "–"}</strong>
            </div>
            <dl className="coverage-legend">
              <div><dt>Served at least once</dt><dd>{countFormat.format(served)}</dd></div>
              <div><dt>No claim recorded</dt><dd>{countFormat.format(households.length - served)}</dd></div>
            </dl>
          </div>
        </section>
      </div>
      <div className="dashboard-stack">
        <OperationCalendar today={today} operations={operations} />
        <section className="dashboard-card recent-card" aria-labelledby="recent-title">
          <div className="dashboard-card-heading"><div><h2 id="recent-title">Recent claims</h2><p>Latest activity in your scope</p></div>
            <Link className="dashboard-link" href={claimsPath}>History <ArrowRight size={15} aria-hidden /></Link></div>
          {claims.length ? <ul className="recent-claims">
            {claims.slice(0, 4).map(claim => <li key={claim.id}>
              <span className="metric-icon tone-green"><ClipboardCheck size={16} aria-hidden /></span>
              <div><strong>{registered.get(claim.household_id)?.reference_code ?? "Household"}</strong>
                <span>{operationNames.get(claim.operation_id) ?? "Distribution operation"}</span></div>
              <time dateTime={claim.claimed_at}>{formatDate(claim.claimed_at)}</time>
            </li>)}
          </ul> : <p className="dashboard-empty">No claims recorded yet.</p>}
        </section>
      </div>
    </div>
  </section>;
}
