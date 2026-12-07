const number = new Intl.NumberFormat("en-PH");

type Segment = { label: string; value: number; secondary?: boolean };
type Bar = { label: string; segments: Segment[] };

export function AggregateBars({ bars, empty }: { bars: Bar[]; empty: string }) {
  const max = bars.reduce((largest, bar) =>
    Math.max(largest, bar.segments.reduce((total, segment) => total + segment.value, 0)), 1);
  if (!bars.length) return <p className="dashboard-empty">{empty}</p>;

  return <ul className="purok-bars">
    {bars.map(bar => <li key={bar.label}>
      <span>{bar.label}</span>
      <div className="purok-bar-track" aria-hidden>
        {bar.segments.map(segment => <span key={segment.label} className={segment.secondary ? "bar-secondary" : undefined}
          style={{ width: (segment.value / max * 100) + "%" }} />)}
      </div>
      <span className="bar-values">{bar.segments.map(segment => <span key={segment.label}>
        <strong>{number.format(segment.value)}</strong>
        <span className={bar.segments.length === 1 ? "visually-hidden" : undefined}> {segment.label}</span>
      </span>)}</span>
    </li>)}
  </ul>;
}
