import { MapPin, Pencil, Plus, UsersRound } from "lucide-react";
import Link from "next/link";
import { DeleteRecord } from "../../../../components/record-actions";
import { RecordDialog } from "../../../../components/record-dialog";
import { RecordsList, WorkspaceHeading, recordsPage, type RecordView } from "../../../../components/records-workspace";
import { requireAdmin } from "../../../../lib/auth";
import { listPurokDirectory, listStaffAssignments } from "../../../../lib/record-data";
import { puroksPath, staffPath } from "../../../../lib/records";
import { deletePurok, savePurok } from "./actions";

export const metadata = { title: "Purok Directory" };

export default async function PurokDirectory({ searchParams }: { searchParams: Promise<RecordView> }) {
  const { db } = await requireAdmin();
  const [view, puroks, staff] = await Promise.all([searchParams, listPurokDirectory(db), listStaffAssignments(db)]);
  const counts = new Map<string, number>();
  for (const row of staff ?? []) counts.set(row.assigned_purok, (counts.get(row.assigned_purok) ?? 0) + 1);
  const page = recordsPage(puroks ?? [], view, (purok, query) => purok.toLocaleLowerCase().includes(query));

  return <section className="module-page records-workspace admin-setup">
    <WorkspaceHeading title="Purok Directory" subtitle="Manage the puroks used in staff assignments and household records."
      action={puroks && <PurokDialog initialOpen={view.new === "1"} />} />
    <div className="admin-setup-bar">
      <span><MapPin size={17} aria-hidden />{puroks ? `${puroks.length} ${puroks.length === 1 ? "purok" : "puroks"} in the directory` : "Purok Directory"}</span>
      <Link className="quiet-button" href={staffPath}><UsersRound size={16} aria-hidden />Staff management</Link>
    </div>
    {puroks === null ? <p className="notice error" role="alert">The Purok Directory could not be loaded. Check the database setup.</p> :
      <RecordsList title="Registered puroks" href={puroksPath} placeholder="Search puroks"
        empty="Add your first purok to start assigning staff." page={page}>
        <table className="admin-directory-table">
          <thead><tr><th scope="col">Purok name</th><th scope="col">Assigned staff</th><th scope="col">Actions</th></tr></thead>
          <tbody>{page.entries.map(purok => <tr key={purok}>
            <th scope="row"><span className="admin-record-name"><span className="admin-record-icon"><MapPin size={15} aria-hidden /></span>{purok}</span></th>
            <td>{staff === null ? "—" : counts.get(purok) ?? 0}</td>
            <td><div className="record-actions">
              <PurokDialog original={purok} initialOpen={view.edit === purok} />
              <DeleteRecord id={purok} name={purok} field="name" title="Delete purok?" remove={deletePurok}
                description={"Delete " + purok + " from the directory? Linked assignments, households, and report history prevent deletion."} />
            </div></td>
          </tr>)}</tbody>
        </table>
      </RecordsList>}
  </section>;
}

function PurokDialog({ original, initialOpen }: { original?: string; initialOpen: boolean }) {
  const Icon = original ? Pencil : Plus;
  return <RecordDialog title={original ? "Rename purok" : "Add a purok"}
    description={original ? "The corrected name will appear on staff assignments, household records, and reports." : undefined}
    trigger={<><Icon size={16} aria-hidden />{original ? "Rename" : "Add purok"}</>}
    triggerLabel={original ? "Rename " + original : undefined} className={original ? "row-action" : undefined}
    action={savePurok} submitLabel={original ? "Save changes" : "Add purok"} initialOpen={initialOpen}>
    {original && <input type="hidden" name="original" value={original} />}
    <label>Purok name<input name="name" required maxLength={80} defaultValue={original} /></label>
  </RecordDialog>;
}
