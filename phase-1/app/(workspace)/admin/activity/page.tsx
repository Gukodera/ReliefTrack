import Link from "next/link";
import { WorkspaceHeading } from "../../../../components/records-workspace";
import { requireAdmin } from "../../../../lib/auth";
import { activityPath } from "../../../../lib/records";

export const metadata = { title: "Activity Log" };

const categories = {
  puroks: "Puroks", staff: "Staff", households: "Households",
  operations: "Operations", claims: "Claims", reports: "Reports",
};
const dateTime = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila",
});
const pageSize = 25;

export default async function ActivityLog({ searchParams }: {
  searchParams: Promise<{ entity?: string; before?: string }>;
}) {
  const { db } = await requireAdmin();
  const params = await searchParams;
  const category = typeof params.entity === "string" && Object.hasOwn(categories, params.entity)
    ? params.entity as keyof typeof categories : undefined;
  const before = typeof params.before === "string" && /^[1-9][0-9]{0,17}$/.test(params.before) ? params.before : undefined;
  let query = db.from("activity_logs").select("id, occurred_at, actor_name, entity, action, subject")
    .order("id", { ascending: false }).limit(pageSize + 1);
  if (category) query = query.eq("entity", category);
  if (before) query = query.lt("id", before);
  const { data, error } = await query;
  const rows = data?.slice(0, pageSize) ?? [];
  const latestHref = activityPath + (category ? "?entity=" + category : "");
  const olderParams = new URLSearchParams();
  if (category) olderParams.set("entity", category);
  if (rows.length) olderParams.set("before", String(rows[rows.length - 1].id));

  return <section className="module-page records-workspace">
    <WorkspaceHeading title="Activity Log" subtitle="Review system-wide record changes and staff actions." />
    <section className="records-list" aria-labelledby="activity-list-title">
      <div className="records-toolbar">
        <h2 id="activity-list-title">Recorded activity</h2>
        <span>Philippine time</span>
      </div>
      <nav className="activity-filters" aria-label="Filter activity by category">
        <Link className="quiet-button" href={activityPath} aria-current={!category ? "page" : undefined}>All activity</Link>
        {Object.entries(categories).map(([key, label]) => <Link key={key} className="quiet-button"
          href={activityPath + "?entity=" + key} aria-current={category === key ? "page" : undefined}>{label}</Link>)}
      </nav>
      {error ? <p className="records-empty" role="alert">The Activity Log could not be loaded. Check that the database migration has been applied.</p> :
        !rows.length ? <p className="records-empty">No activity to show for this view.</p> :
        <div className="table-scroll" role="region" tabIndex={0} aria-label="Activity history table"><table className="activity-table">
          <thead><tr><th scope="col">When</th><th scope="col">Action</th><th scope="col">Record</th><th scope="col">By</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.id}>
            <td><time dateTime={row.occurred_at}>{dateTime.format(new Date(row.occurred_at))}</time></td>
            <td><span className="sector-tag">{row.action}</span></td>
            <th scope="row">{row.subject}<small>{categories[row.entity as keyof typeof categories]}</small></th>
            <td>{row.actor_name}</td>
          </tr>)}</tbody>
        </table></div>}
      {(before || (data?.length ?? 0) > pageSize) && <nav className="records-footer" aria-label="Activity history pages">
        {before && <Link className="quiet-button" href={latestHref}>Back to latest</Link>}
        {(data?.length ?? 0) > pageSize && <Link className="quiet-button" href={activityPath + "?" + olderParams}>Older activity</Link>}
      </nav>}
    </section>
  </section>;
}
