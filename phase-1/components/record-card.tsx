import type { ReactNode } from "react";

export function RecordCard({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return <section className="record-card">
    <div className="record-card-header">
      <h2>{title}</h2>
      {count !== undefined && <span className="record-count">{count.toLocaleString("en-PH")} {count === 1 ? "record" : "records"}</span>}
    </div>
    {children}
  </section>;
}
