import { ActionForm } from "../../../../components/action-form";
import { requireAdmin } from "../../../../lib/auth";
import { createStaff } from "./actions";

export const metadata = { title: "Staff management" };

export default async function StaffManagement() {
  await requireAdmin();

  return <section className="panel">
    <h1>Staff management</h1>
    <p>Create a staff account and assign it to a purok.</p>
    <ActionForm action={createStaff} label="Create staff account" pendingLabel="Creating account…">
      <label>Full name<input name="full_name" maxLength={160} required /></label>
      <label>Assigned purok<input name="assigned_purok" maxLength={80} required /></label>
      <label>Staff email address<input name="email" type="email" autoComplete="off" maxLength={254} required /></label>
      <label>Initial password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
    </ActionForm>
  </section>;
}
