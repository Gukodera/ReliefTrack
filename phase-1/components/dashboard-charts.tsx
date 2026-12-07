import { ChartLine, ChartNoAxesColumnIncreasing } from "lucide-react";
import { calendarDate } from "../lib/calendar";

const weekday = new Intl.DateTimeFormat("en-PH", { weekday: "short", timeZone: "UTC" });
const number = new Intl.NumberFormat("en-PH");

export function DashboardCharts({ puroks, days }: {
  puroks: { purok: string; claims: number }[];
  days: { date: string; count: number }[];
}) {
  const barMax = Math.max(1, ...puroks.map(group => group.claims));
  const lineMax = Math.max(1, ...days.map(day => day.count));
  const points = days.map(({ count }, index) => ({
    x: (index + 0.5) / days.length * 100,
    y: 88 - count / lineMax * 72,
  }));

  return <div className="dashboard-columns dashboard-charts">
    <section className="dashboard-card" aria-labelledby="purok-claims-title">
      <div className="dashboard-card-heading">
        <div><h2 id="purok-claims-title">Claims by purok</h2><p>All recorded claims in your scope</p></div>
        <span className="metric-icon tone-blue"><ChartNoAxesColumnIncreasing size={19} aria-hidden /></span>
      </div>
      {puroks.length ? <ul className="purok-bars">
        {puroks.map(group => <li key={group.purok}>
          <span>{group.purok}</span>
          <div className="purok-bar-track" aria-hidden><span style={{ width: (group.claims / barMax * 100) + "%" }} /></div>
          <strong>{number.format(group.claims)}<span className="visually-hidden"> claims</span></strong>
        </li>)}
      </ul> : <p className="dashboard-empty">No registered households in your scope.</p>}
    </section>
    <section className="dashboard-card" aria-labelledby="activity-title">
      <div className="dashboard-card-heading">
        <div><h2 id="activity-title">Claim activity</h2><p>Last 7 days · Philippine time</p></div>
        <span className="metric-icon tone-violet"><ChartLine size={19} aria-hidden /></span>
      </div>
      <div className="activity-line">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={points.map(({ x, y }) => x + "," + y).join(" ")} fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <ul aria-label="Claims recorded by day">
          {days.map(({ date, count }, index) => <li key={date}>
            <span className="activity-point" style={{ top: points[index].y + "%" }}>
              {number.format(count)}<span className="visually-hidden"> claims</span>
            </span>
            <span className="activity-day">{weekday.format(calendarDate(date))}</span>
          </li>)}
        </ul>
      </div>
    </section>
  </div>;
}
