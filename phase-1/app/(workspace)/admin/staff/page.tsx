import Link from "next/link";
import { ActionForm } from "../../../../components/action-form";
import { requireAdmin } from "../../../../lib/auth";
import { listPurokDirectory } from "../../../../lib/record-data";
import { puroksPath } from "../../../../lib/records";
import { createStaff } from "./actions";

export const metadata = { title: "Staff management" };

export default async function StaffManagement() {
  const { db } = await requireAdmin();
  const puroks = await listPurokDirectory(db);

  return <section className="panel">
    <h1>Staff management</h1>
    <p>Create a staff account and assign it to a purok.</p>
    {!puroks ? <p className="notice error" role="alert">Puroks could not be loaded. Reload the page to try again.</p> :
      !puroks.length ? <>
        <p className="dashboard-empty">Add a purok to the directory before assigning staff.</p>
        <Link className="dashboard-link" href={puroksPath}>Open Purok Directory</Link>
      </> :
      <ActionForm action={createStaff} label="Create staff account" pendingLabel="Creating account…">
        <label>Full name<input name="full_name" maxLength={160} required /></label>
        <label>Assigned purok<select name="assigned_purok" defaultValue="" required>
          <option value="" disabled>Select a purok</option>
          {puroks.map(purok => <option key={purok} value={purok}>{purok}</option>)}
        </select></label>
        <label>Staff email address<input name="email" type="email" autoComplete="off" maxLength={254} required /></label>
        <label>Initial password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
      </ActionForm>}
  </section>;
}
