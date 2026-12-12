import { MapPin, UserRound, UsersRound } from "lucide-react";
import Link from "next/link";
import { ActionForm } from "../../../../components/action-form";
import { RecordCard } from "../../../../components/record-card";
import { RecordFeedback, RecordsList, WorkspaceHeading, recordsPage, type RecordView } from "../../../../components/records-workspace";
import { requireAdmin } from "../../../../lib/auth";
import { listPurokDirectory, listStaffAssignments } from "../../../../lib/record-data";
import { puroksPath, staffPath } from "../../../../lib/records";
import { createStaff } from "./actions";

export const metadata = { title: "Staff management" };

export default async function StaffManagement({ searchParams }: { searchParams: Promise<RecordView> }) {
  const { db } = await requireAdmin();
  const view = await searchParams;
  const editor = view.new === "1";
  const [puroks, staff] = await Promise.all([
    editor ? listPurokDirectory(db) : Promise.resolve(null),
    editor ? Promise.resolve(null) : listStaffAssignments(db),
  ]);

  return <section className="module-page records-workspace admin-setup">
    <WorkspaceHeading title={editor ? "Create a staff account" : "Staff management"}
      subtitle="Review staff accounts and their purok assignments."
      href={staffPath} addLabel="Create staff account" editor={editor} />
    {!editor && <div className="admin-setup-bar">
      <span><UsersRound size={17} aria-hidden />{staff ? `${staff.length} staff ${staff.length === 1 ? "account" : "accounts"}` : "Staff accounts"}</span>
      <Link className="quiet-button" href={puroksPath}><MapPin size={16} aria-hidden />Purok Directory</Link>
    </div>}
    <RecordFeedback view={view} name="Staff account" created="Staff account created." />
    {editor ? <RecordCard title="Account details">
      {puroks === null ? <p className="notice error" role="alert">Puroks could not be loaded. Reload the page to try again.</p> :
        !puroks.length ? <>
          <p className="admin-form-note">Add a purok to the directory before assigning staff.</p>
          <Link className="dashboard-link" href={puroksPath}>Open Purok Directory</Link>
        </> : <ActionForm action={createStaff} label="Create staff account" pendingLabel="Creating account…" cancelHref={staffPath}>
          <div className="record-fields">
            <label>Full name<input name="full_name" maxLength={160} required /></label>
            <label>Assigned purok<select name="assigned_purok" defaultValue="" required>
              <option value="" disabled>Select a purok</option>
              {puroks.map(purok => <option key={purok} value={purok}>{purok}</option>)}
            </select></label>
            <label>Staff email address<input name="email" type="email" autoComplete="off" maxLength={254} required /></label>
            <label>Initial password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72}
              aria-describedby="staff-password-help" required />
              <small id="staff-password-help">Use at least 12 characters.</small>
            </label>
          </div>
        </ActionForm>}
    </RecordCard> : staff === null ? <p className="notice error" role="alert">Staff accounts could not be loaded. Reload the page to try again.</p> :
      <StaffTable staff={staff} view={view} />}
  </section>;
}

function StaffTable({ staff, view }: { staff: { id: string; full_name: string; assigned_purok: string }[]; view: RecordView }) {
  const page = recordsPage(staff, view, (row, query) =>
    [row.full_name, row.assigned_purok].some(value => value.toLocaleLowerCase().includes(query)));

  return <RecordsList title="Staff accounts" href={staffPath} placeholder="Search by name or purok"
    empty="Create a staff account to assign someone to a purok." page={page}>
    <table className="admin-directory-table">
      <thead><tr><th scope="col">Staff member</th><th scope="col">Assigned purok</th></tr></thead>
      <tbody>{page.entries.map(row => <tr key={row.id}>
        <th scope="row"><span className="admin-record-name"><span className="admin-record-icon"><UserRound size={15} aria-hidden /></span>{row.full_name}</span></th>
        <td>{row.assigned_purok}</td>
      </tr>)}</tbody>
    </table>
  </RecordsList>;
}
