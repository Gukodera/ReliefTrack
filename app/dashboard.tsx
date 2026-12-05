import { CalendarDays, ChevronRight, ClipboardCheck, Package, UsersRound } from "lucide-react";
import Link from "next/link";
import type { WorkspaceData } from "@/lib/data";
import type { Operation } from "@/lib/types";
import { Table, date, number } from "./ui";

export type StockRow = { operation: Operation; distributed: number; remaining: number; scoped: number };
type Point = { label: string; count: number };
const dayMs = 86_400_000;
const manila = "Asia/Manila";
const day = (value: string | number) => new Intl.DateTimeFormat("en-CA", {
  timeZone: manila, year: "numeric", month: "2-digit", day: "2-digit"
}).format(new Date(value));
const shortDay = new Intl.DateTimeFormat("en-PH", { timeZone: manila, weekday: "short" });

function Stat({ label, current, previous, Icon }: {
  label: string; current: number; previous: number | null; Icon: typeof Package;
}) {
  const change = previous === null || (previous === 0 && current !== 0) ? null :
    previous === 0 ? 0 : ((current - previous) / previous) * 100;
  return <section className="card stat">
    <div><p>{label}</p><strong>{number(current)}</strong></div>
    <span className="stat-icon"><Icon size={21} aria-hidden="true" /></span>
    <small>{change === null ? "No comparable baseline" : <><span className={change < 0 ? "delta down" : "delta"}>
      {change > 0 ? "+" : ""}{new Intl.NumberFormat("en-PH", { maximumFractionDigits: 1 }).format(change)}%</span> vs. 7 days ago</>}</small>
  </section>;
}

function PurokChart({ points }: { points: Point[] }) {
  if (!points.length) return <p className="empty chart-empty">Register households to see purok activity.</p>;
  const max = Math.max(1, ...points.map(point => point.count));
  return <ul className="bars" aria-label="Claims by purok">
    {points.map(point => <li key={point.label}>
      <span>{point.label}</span><div className="bar-track"><div style={{ width: (point.count / max) * 100 + "%" }} /></div><strong>{number(point.count)}</strong>
    </li>)}
  </ul>;
}

function ActivityChart({ points }: { points: Point[] }) {
  const max = Math.max(1, ...points.map(point => point.count));
  const x = (index: number) => 14 + index * 57;
  const y = (count: number) => 125 - (count / max) * 105;
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"}${x(index)} ${y(point.count)}`).join(" ");
  return <div className="line-chart">
    <svg viewBox="0 0 370 156" role="img" aria-label={points.map(point => point.label + " " + point.count + (point.count === 1 ? " claim" : " claims")).join(", ")}>
      <defs><linearGradient id="claim-fill" x2="0" y2="1"><stop stopColor="#6256ee" stopOpacity=".23" /><stop offset="1" stopColor="#6256ee" stopOpacity="0" /></linearGradient></defs>
      {[20, 55, 90, 125].map(value => <line key={value} x1="14" x2="356" y1={value} y2={value} className="chart-gridline" />)}
      <path d={path + " L356 125 L14 125 Z"} fill="url(#claim-fill)" />
      <path d={path} fill="none" stroke="#6355df" strokeWidth="3" strokeLinejoin="round" />
      {points.map((point, index) => <g key={point.label}>
        <circle cx={x(index)} cy={y(point.count)} r="4" fill="#6355df"><title>{point.label + " · " + point.count + (point.count === 1 ? " claim" : " claims")}</title></circle>
        <text x={x(index)} y="150" textAnchor="middle">{point.label}</text>
      </g>)}
    </svg>
  </div>;
}

export function Dashboard({ data, now, rows, match }: { data: WorkspaceData; now: string; rows: StockRow[]; match: (...values: string[]) => boolean }) {
  const time = Date.parse(now);
  const today = day(time);
  const cutoff = time - 7 * dayMs;
  const before = (value: string) => Date.parse(value) <= cutoff;
  const active = data.operations.filter(operation => operation.operation_date >= today);
  const houseById = new Map(data.households.map(row => [row.id, row]));
  const operationById = new Map(data.operations.map(row => [row.id, row]));
  const stockById = new Map(data.stock.map(row => [row.operation_id, row.distributed]));
  const remaining = data.operations.reduce((sum, operation) => sum + operation.packs_received - (stockById.get(operation.id) ?? 0), 0);
  const previousClaimCounts = new Map<string, number>();
  const purok = new Map<string, { registered: number; claims: number; served: Set<string> }>();
  const claimsPerDay = new Map<string, number>();
  for (const household of data.households) {
    const entry = purok.get(household.purok) ?? { registered: 0, claims: 0, served: new Set<string>() };
    entry.registered += 1;
    purok.set(household.purok, entry);
  }
  for (const claim of data.claims) {
    const claimDay = day(claim.claimed_at);
    claimsPerDay.set(claimDay, (claimsPerDay.get(claimDay) ?? 0) + 1);
    if (before(claim.claimed_at)) previousClaimCounts.set(claim.operation_id, (previousClaimCounts.get(claim.operation_id) ?? 0) + 1);
    const entry = purok.get(houseById.get(claim.household_id)?.purok ?? "");
    if (entry) {
      entry.claims += 1;
      entry.served.add(claim.household_id);
    }
  }
  const priorStock = data.profile.role === "staff" ? null : data.operations.filter(row => before(row.created_at))
    .reduce((sum, row) => sum + row.packs_received - (previousClaimCounts.get(row.id) ?? 0), 0);
  const timeSeries = Array.from({ length: 7 }, (_, index) => {
    const value = time - (6 - index) * dayMs;
    return { label: shortDay.format(value), count: claimsPerDay.get(day(value)) ?? 0 };
  });
  const puroks = [...purok].sort(([a], [b]) => a.localeCompare(b));
  const recent = data.claims.filter(claim => {
    const household = houseById.get(claim.household_id);
    return household && match(household.reference_code, household.purok, operationById.get(claim.operation_id)?.name ?? "");
  }).slice(0, 5);

  return <div className="stack">
    <div className="overview">
      <div><h2>Distribution overview</h2><p className="muted">{data.profile.role === "admin" ? "All puroks" : data.profile.assigned_purok} · Shared operation stock</p></div>
      <span className="date-label"><CalendarDays size={16} />{date(now)}</span>
    </div>
    <div className="stats">
      <Stat Icon={UsersRound} label="Households Registered" current={data.households.length} previous={data.households.filter(row => before(row.created_at)).length} />
      <Stat Icon={ClipboardCheck} label="Claims Recorded" current={data.claims.length} previous={data.claims.filter(row => before(row.claimed_at)).length} />
      <Stat Icon={Package} label="Packs Remaining" current={remaining} previous={priorStock} />
      <Stat Icon={CalendarDays} label="Operations Active" current={active.length}
        previous={data.operations.filter(row => before(row.created_at) && row.operation_date >= day(cutoff)).length} />
    </div>
    <div className="dashboard-grid">
      <section className="card panel"><h2>Claims per purok</h2><p className="muted">Recorded packs distributed by household purok</p>
        <PurokChart points={puroks.map(([label, entry]) => ({ label, count: entry.claims }))} />
      </section>
      <section className="card panel"><h2>Claims over time</h2><p className="muted">Daily claims · Last 7 days</p><ActivityChart points={timeSeries} /></section>
    </div>
    <div className="dashboard-grid lower">
      <section className="card panel">
        <div className="panel-heading"><h2>Relief operations</h2><Link href="/?view=operations">View operations <ChevronRight size={15} /></Link></div>
        <Table columns={["Operation", "Date", "Received", "Distributed", "Remaining"]} empty="No matching operations."
          rows={rows.slice(0, 6).map(row => [<strong key="name">{row.operation.name}</strong>, date(row.operation.operation_date),
            number(row.operation.packs_received), number(row.distributed), number(row.remaining)])} />
      </section>
      <section className="card panel">
        <div className="panel-heading"><h2>Recent claims</h2><Link href="/?view=claims">View claims <ChevronRight size={15} /></Link></div>
        {recent.length ? <ol className="timeline">{recent.map(claim => <li key={claim.id}>
          <span className="timeline-icon"><ClipboardCheck size={15} /></span><div><strong>{houseById.get(claim.household_id)?.reference_code}</strong>
            <p>{operationById.get(claim.operation_id)?.name} · {date(claim.claimed_at)}</p></div>
        </li>)}</ol> : <p className="empty">No matching claims.</p>}
      </section>
    </div>
    <section className="card panel"><h2>Household coverage by purok</h2>
      <p className="muted">A household counts as served if it has claimed in at least one operation.</p>
      <Table columns={["Purok", "Registered", "Served", "Unserved"]} empty="No registered households in this scope."
        rows={puroks.map(([name, entry]) => [name, number(entry.registered), number(entry.served.size), number(entry.registered - entry.served.size)])} />
    </section>
  </div>;
}
