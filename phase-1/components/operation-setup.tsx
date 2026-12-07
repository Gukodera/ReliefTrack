import { RecordCard } from "./record-card";
import { RecordFeedback, RecordsList, WorkspaceHeading, recordsPage, type RecordView } from "./records-workspace";
import { deleteOperation, saveOperation } from "../app/(workspace)/modules/actions";
import { ActionForm } from "./action-form";
import { RecordActions } from "./record-actions";
import { formatDate, maxPgInteger, operationsPath, type Operation } from "../lib/records";

export function OperationSetup({ rows, view }: { rows: Operation[]; view: RecordView }) {
  const editing = rows.find(row => row.id === view.edit);

  const editor = view.new === "1" || Boolean(view.edit);
  const page = recordsPage(rows, view, (row, query) =>
    [row.name, row.source].some(value => value.toLocaleLowerCase().includes(query)));

  return <section className="module-page records-workspace">
    <WorkspaceHeading title={editor ? (view.edit ? "Edit operation" : "Create an operation") : "Relief Operation Setup"}
      subtitle="Distribution schedules and pack quantities · Simulated data only" href={operationsPath} addLabel="Create operation" editor={editor} />
    <RecordFeedback view={view} name="Operation" created="Operation created." />
    {view.edit && !editing ? <p className="notice error" role="alert">The operation is unavailable.</p> :
      editor ? <RecordCard title="Distribution details">
      <ActionForm key={editing?.id ?? "new"} action={saveOperation}
        label={editing ? "Save changes" : "Create operation"} pendingLabel="Saving…" cancelHref={operationsPath}>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <div className="record-fields">
          <label>Operation name<input name="name" required maxLength={160} defaultValue={editing?.name} /></label>
          <label>Distribution date<input name="operation_date" type="date" required defaultValue={editing?.operation_date} /></label>
          <label>Source<input name="source" required maxLength={160} defaultValue={editing?.source} /></label>
          <label>Packs received<input name="packs_received" type="number" required min={0} max={maxPgInteger} defaultValue={editing?.packs_received} /></label>
          <label className="field-wide">Items per pack<textarea name="items_per_pack" required maxLength={500} rows={3}
            defaultValue={editing?.items_per_pack} /></label>
        </div>
      </ActionForm>
    </RecordCard> :
    <RecordsList title="Distribution operations" href={operationsPath} placeholder="Search operations" empty="No distribution operations yet." page={page}>
        <div className="table-scroll" role="region" aria-label="Distribution operations table" tabIndex={0}><table>
          <thead><tr>
            <th scope="col">Operation</th><th scope="col">Date</th><th scope="col">Source</th>
            <th scope="col">Items per pack</th><th scope="col">Packs received</th><th scope="col">Actions</th>
          </tr></thead>
          <tbody>{page.entries.map(row => <tr key={row.id}>
            <th scope="row">{row.name}</th><td>{formatDate(row.operation_date)}</td><td>{row.source}</td>
            <td>{row.items_per_pack}</td><td>{row.packs_received}</td>
            <td><RecordActions href={operationsPath} id={row.id} name={row.name} remove={deleteOperation} /></td>
          </tr>)}</tbody>
        </table></div>
    </RecordsList>}
  </section>;
}
