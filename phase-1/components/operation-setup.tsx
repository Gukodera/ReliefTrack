import { RecordCard } from "./record-card";
import Link from "next/link";
import { deleteOperation, saveOperation } from "../app/(workspace)/modules/actions";
import { ActionForm } from "./action-form";
import { RecordActions } from "./record-actions";
import { formatDate, maxPgInteger, operationsPath, type Operation } from "../lib/records";

export function OperationSetup({ rows, editId, deleted }: { rows: Operation[]; editId?: string; deleted: boolean }) {
  const editing = rows.find(row => row.id === editId);

  return <section className="module-page">
    <header className="page-heading">
      <h1>Relief Operation Setup</h1>
      <p>Manage distribution schedules and pack quantities.</p>
    </header>
    {deleted && <p className="notice success" role="status">Operation deleted.</p>}
    {editId && !editing && <p className="notice error" role="alert">The operation is unavailable.</p>}

    <RecordCard title={editing ? "Edit operation" : "Create a distribution operation"}>
      <ActionForm key={editing?.id ?? "new"} action={saveOperation}
        label={editing ? "Save changes" : "Create operation"} pendingLabel="Saving…">
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <div className="record-fields">
          <label>Operation name<input name="name" required maxLength={160} defaultValue={editing?.name} /></label>
          <label>Distribution date<input name="operation_date" type="date" required defaultValue={editing?.operation_date} /></label>
          <label>Source<input name="source" required maxLength={160} defaultValue={editing?.source} /></label>
          <label>Packs received<input name="packs_received" type="number" required min={0} max={maxPgInteger} defaultValue={editing?.packs_received} /></label>
          <label className="field-wide">Items per pack<textarea name="items_per_pack" required maxLength={500} rows={3}
            defaultValue={editing?.items_per_pack} /></label>
        </div>
        {editing && <Link className="text-link" href={operationsPath}>Cancel edit</Link>}
      </ActionForm>
    </RecordCard>

    <RecordCard title="Distribution operations" count={rows.length}>
      {rows.length === 0 ? <p>No distribution operations yet.</p> :
        <div className="table-scroll" role="region" aria-label="Distribution operations table" tabIndex={0}><table>
          <thead><tr>
            <th scope="col">Operation</th><th scope="col">Date</th><th scope="col">Source</th>
            <th scope="col">Items per pack</th><th scope="col">Packs received</th><th scope="col">Actions</th>
          </tr></thead>
          <tbody>{rows.map(row => <tr key={row.id}>
            <th scope="row">{row.name}</th><td>{formatDate(row.operation_date)}</td><td>{row.source}</td>
            <td>{row.items_per_pack}</td><td>{row.packs_received}</td>
            <td><RecordActions href={operationsPath} id={row.id} name={row.name} remove={deleteOperation} /></td>
          </tr>)}</tbody>
        </table></div>}
    </RecordCard>
  </section>;
}
