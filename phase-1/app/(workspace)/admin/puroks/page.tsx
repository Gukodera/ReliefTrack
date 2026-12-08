import Link from "next/link";
import { ActionForm } from "../../../../components/action-form";
import { RecordCard } from "../../../../components/record-card";
import { requireAdmin } from "../../../../lib/auth";
import { listPurokDirectory } from "../../../../lib/record-data";
import { staffPath } from "../../../../lib/records";
import { addPurok } from "./actions";

export const metadata = { title: "Purok Directory" };

export default async function PurokDirectory() {
  const { db } = await requireAdmin();
  const puroks = await listPurokDirectory(db);

  return <section className="module-page records-workspace">
    <header className="records-heading">
      <div><h1>Purok Directory</h1><p>Set up puroks for staff assignments and household registration.</p></div>
      <Link className="quiet-button" href={staffPath}>Staff management</Link>
    </header>
    {puroks === null ? <p className="notice error" role="alert">The Purok Directory could not be loaded. Check the database setup.</p> : <>
      <RecordCard title="Add a purok">
        <ActionForm action={addPurok} label="Add purok" pendingLabel="Adding purok…">
          <label>Purok name<input name="name" required maxLength={80} /></label>
        </ActionForm>
      </RecordCard>
      <RecordCard title="Available puroks" count={puroks.length}>
        {puroks.length ? <ul>{puroks.map(purok => <li key={purok}>{purok}</li>)}</ul>
          : <p>No puroks yet. Add one to start assigning staff.</p>}
      </RecordCard>
    </>}
  </section>;
}
