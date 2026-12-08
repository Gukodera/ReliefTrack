import { MapPin, Pencil, UsersRound } from "lucide-react";
import Link from "next/link";
import { ActionForm } from "../../../../components/action-form";
import { RecordCard } from "../../../../components/record-card";
import { RecordFeedback, RecordsList, WorkspaceHeading, recordsPage, type RecordView } from "../../../../components/records-workspace";
import { requireAdmin } from "../../../../lib/auth";
import { listPurokDirectory, listStaffAssignments } from "../../../../lib/record-data";
import { puroksPath, staffPath } from "../../../../lib/records";
import { savePurok } from "./actions";

export const metadata = { title: "Purok Directory" };

export default async function PurokDirectory({ searchParams }: { searchParams: Promise<RecordView> }) {
  const { db } = await requireAdmin();
  const [view, puroks, staff] = await Promise.all([searchParams, listPurokDirectory(db), listStaffAssignments(db)]);
  const editor = view.new === "1" || typeof view.edit === "string";
  const original = typeof view.edit === "string" ? view.edit : undefined;
  const counts = new Map<string, number>();
  for (const row of staff ?? []) counts.set(row.assigned_purok, (counts.get(row.assigned_purok) ?? 0) + 1);

  return <section className="module-page records-workspace admin-setup">
    <WorkspaceHeading title={editor ? (original ? "Rename purok" : "Add a purok") : "Purok Directory"}
      subtitle="Manage the purok names used in staff assignments and household records."
      href={puroksPath} addLabel="Add purok" editor={editor} />
    {!editor && <div className="admin-setup-bar">
      <span><MapPin size={17} aria-hidden />{puroks ? `${puroks.length} ${puroks.length === 1 ? "purok" : "puroks"} in the directory` : "Purok Directory"}</span>
      <Link className="quiet-button" href={staffPath}><UsersRound size={16} aria-hidden />Staff management</Link>
    </div>}
    <RecordFeedback view={view} name="Purok" created="Purok added." />
    {puroks === null ? <p className="notice error" role="alert">The Purok Directory could not be loaded. Check the database setup.</p> :
      editor ? (original && !puroks.includes(original) ? <p className="notice error" role="alert">This purok is no longer in the directory.</p> :
        <RecordCard title={original ? "Correct the purok name" : "Purok details"}>
          {original && <p className="admin-form-note">Staff assignments, household records, and report labels will use the corrected name.</p>}
          <ActionForm action={savePurok} label={original ? "Save changes" : "Add purok"} pendingLabel="Saving…" cancelHref={puroksPath}>
            {original && <input type="hidden" name="original" value={original} />}
            <label>Purok name<input name="name" required maxLength={80} defaultValue={original} /></label>
          </ActionForm>
        </RecordCard>) :
        <PurokTable puroks={puroks} view={view} counts={staff === null ? null : counts} />}
  </section>;
}

function PurokTable({ puroks, view, counts }: { puroks: string[]; view: RecordView; counts: Map<string, number> | null }) {
  const page = recordsPage(puroks, view, (purok, query) => purok.toLocaleLowerCase().includes(query));
  return <RecordsList title="Registered puroks" href={puroksPath} placeholder="Search puroks"
    empty="Add your first purok to start assigning staff." page={page}>
    <table className="admin-directory-table">
      <thead><tr><th scope="col">Purok name</th><th scope="col">Assigned staff</th><th scope="col">Actions</th></tr></thead>
      <tbody>{page.entries.map(purok => <tr key={purok}>
        <th scope="row"><span className="admin-record-name"><span className="admin-record-icon"><MapPin size={15} aria-hidden /></span>{purok}</span></th>
        <td>{counts ? counts.get(purok) ?? 0 : "—"}</td>
        <td><Link className="row-action" href={puroksPath + "?" + new URLSearchParams({ edit: purok })} aria-label={"Rename " + purok}>
          <Pencil size={14} aria-hidden />Rename
        </Link></td>
      </tr>)}</tbody>
    </table>
  </RecordsList>;
}
