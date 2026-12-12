import { MapPin, Pencil, Plus, UserRound, UsersRound } from "lucide-react";
import Link from "next/link";
import { DeleteRecord } from "../../../../components/record-actions";
import { RecordDialog } from "../../../../components/record-dialog";
import { RecordsList, WorkspaceHeading, recordsPage, type RecordView } from "../../../../components/records-workspace";
import { requireAdmin } from "../../../../lib/auth";
import { listPurokDirectory, listStaffAssignments } from "../../../../lib/record-data";
import { puroksPath, staffPath } from "../../../../lib/records";
import { createStaff, deleteStaff, setStaffStatus, updateStaff } from "./actions";

export const metadata = { title: "Staff management" };

export default async function StaffManagement({ searchParams }: { searchParams: Promise<RecordView> }) {
  const { db } = await requireAdmin();
  const [view, puroks, staff] = await Promise.all([searchParams, listPurokDirectory(db), listStaffAssignments(db)]);
  const activeCount = staff?.filter(row => !row.disabled_at).length ?? 0;
  const page = recordsPage(staff ?? [], view, (row, query) =>
    [row.full_name, row.assigned_purok, row.disabled_at ? "Disabled" : "Active"]
      .some(value => value.toLocaleLowerCase().includes(query)));

  return <section className="module-page records-workspace admin-setup">
    <WorkspaceHeading title="Staff management" subtitle="Manage staff access and review purok assignments."
      action={<StaffDetailsDialog puroks={puroks} initialOpen={view.new === "1"} />} />
    <div className="admin-setup-bar">
      <span><UsersRound size={17} aria-hidden />{staff ? `${activeCount} active · ${staff.length - activeCount} disabled` : "Staff accounts"}</span>
      <Link className="quiet-button" href={puroksPath}><MapPin size={16} aria-hidden />Purok Directory</Link>
    </div>
    {staff === null ? <p className="notice error" role="alert">Staff accounts could not be loaded. Reload the page to try again.</p> :
      <RecordsList title="Staff accounts" href={staffPath} placeholder="Search by name, purok, or status"
        empty="Create a staff account to assign someone to a purok." page={page}>
        <div className="table-scroll" role="region" aria-label="Staff accounts table" tabIndex={0}>
          <table className="admin-directory-table staff-table">
            <thead><tr><th scope="col">Staff member</th><th scope="col">Assigned purok</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
            <tbody>{page.entries.map(row => {
              const disabled = Boolean(row.disabled_at);
              const verb = disabled ? "Re-enable" : "Disable";
              return <tr key={row.id}>
                <th scope="row"><span className="admin-record-name"><span className="admin-record-icon"><UserRound size={15} aria-hidden /></span>{row.full_name}</span></th>
                <td>{row.assigned_purok}</td>
                <td><span className={disabled ? "staff-status staff-disabled" : "staff-status"}>{disabled ? "Disabled" : "Active"}</span></td>
                <td><div className="record-actions">
                  <StaffDetailsDialog puroks={puroks} staff={row} initialOpen={view.edit === row.id} />
                  <RecordDialog title={verb + " staff account?"} trigger={verb} triggerLabel={verb + " " + row.full_name}
                  description={disabled ? row.full_name + " will regain access to their assigned purok." :
                    row.full_name + " will lose access to ReliefTrack. Their recorded work will be kept."}
                  className={disabled ? "row-action" : "row-action delete-action"} action={setStaffStatus}
                  submitLabel={verb + " account"} pendingLabel="Updating…" destructive={!disabled}>
                  <input type="hidden" name="id" value={row.id} />
                  <input type="hidden" name="status" value={disabled ? "enable" : "disable"} />
                  </RecordDialog>
                  <DeleteRecord id={row.id} name={row.full_name} title="Delete staff account?" remove={deleteStaff}
                    description={"Permanently delete " + row.full_name + "’s login? Accounts with recorded work can be disabled instead."} />
                </div></td>
              </tr>;
            })}</tbody>
          </table>
        </div>
      </RecordsList>}
  </section>;
}

function StaffDetailsDialog({ puroks, initialOpen, staff }: {
  puroks: string[] | null; initialOpen: boolean;
  staff?: { id: string; full_name: string; assigned_purok: string };
}) {
  const Icon = staff ? Pencil : Plus;
  return <RecordDialog title={staff ? "Edit staff details" : "Create a staff account"}
    description={staff ? "Changing the assigned purok changes which households and reports this staff member can access." : undefined}
    trigger={<><Icon size={16} aria-hidden />{staff ? "Edit" : "Create staff account"}</>}
    triggerLabel={staff ? "Edit " + staff.full_name : undefined} className={staff ? "row-action" : undefined}
    action={puroks?.length ? staff ? updateStaff : createStaff : undefined}
    submitLabel={staff ? "Save changes" : "Create staff account"} pendingLabel={staff ? "Saving…" : "Creating account…"}
    initialOpen={initialOpen}>
    {puroks === null ? <p className="notice error" role="alert">Puroks could not be loaded. Reload the page to try again.</p> :
      !puroks.length ? <>
        <p className="admin-form-note">Add a purok to the directory before assigning staff.</p>
        <Link className="dashboard-link" href={puroksPath}>Open Purok Directory</Link>
      </> : <div className="record-fields">
        {staff && <input type="hidden" name="id" value={staff.id} />}
        <label>Full name<input name="full_name" maxLength={160} defaultValue={staff?.full_name} required /></label>
        <label>Assigned purok<select name="assigned_purok" defaultValue={staff?.assigned_purok ?? ""} required>
          <option value="" disabled>Select a purok</option>
          {puroks.map(purok => <option key={purok} value={purok}>{purok}</option>)}
        </select></label>
        {!staff && <><label>Staff email address<input name="email" type="email" autoComplete="off" maxLength={254} required /></label>
        <label>Initial password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72}
          aria-describedby="staff-password-help" required />
          <small id="staff-password-help">Use at least 12 characters.</small>
        </label></>}
      </div>}
  </RecordDialog>;
}
