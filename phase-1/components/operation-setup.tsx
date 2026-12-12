import { Pencil, Plus } from "lucide-react";
import { RecordsList, WorkspaceHeading, recordsPage, type RecordView } from "./records-workspace";
import { deleteOperation, saveOperation } from "../app/(workspace)/modules/actions";
import { RecordDialog } from "./record-dialog";
import { DeleteRecord } from "./record-actions";
import { formatDate, maxPgInteger, operationsPath, type Operation } from "../lib/records";

export function OperationSetup({ rows, view }: { rows: Operation[]; view: RecordView }) {
  const page = recordsPage(rows, view, (row, query) =>
    [row.name, row.source].some(value => value.toLocaleLowerCase().includes(query)));

  return <section className="module-page records-workspace">
    <WorkspaceHeading title="Relief Operation Setup" subtitle="Distribution schedules and pack quantities · Simulated data only"
      action={<OperationDialog initialOpen={view.new === "1"} />} />
    <RecordsList title="Distribution operations" href={operationsPath} placeholder="Search operations" empty="No distribution operations yet." page={page}>
      <div className="table-scroll" role="region" aria-label="Distribution operations table" tabIndex={0}><table>
        <thead><tr>
          <th scope="col">Operation</th><th scope="col">Date</th><th scope="col">Source</th>
          <th scope="col">Items per pack</th><th scope="col">Packs received</th><th scope="col">Actions</th>
        </tr></thead>
        <tbody>{page.entries.map(row => <tr key={row.id}>
          <th scope="row">{row.name}</th><td>{formatDate(row.operation_date)}</td><td>{row.source}</td>
          <td>{row.items_per_pack}</td><td>{row.packs_received}</td>
          <td><div className="record-actions">
            <OperationDialog operation={row} initialOpen={view.edit === row.id} />
            <DeleteRecord id={row.id} name={row.name} remove={deleteOperation} />
          </div></td>
        </tr>)}</tbody>
      </table></div>
    </RecordsList>
  </section>;
}

function OperationDialog({ operation, initialOpen }: { operation?: Operation; initialOpen: boolean }) {
  const Icon = operation ? Pencil : Plus;
  return <RecordDialog title={operation ? "Edit operation" : "Create an operation"}
    trigger={<><Icon size={16} aria-hidden />{operation ? "Edit" : "Create operation"}</>}
    triggerLabel={operation ? "Edit " + operation.name : undefined} className={operation ? "row-action" : undefined}
    action={saveOperation} submitLabel={operation ? "Save changes" : "Create operation"} initialOpen={initialOpen}>
    {operation && <input type="hidden" name="id" value={operation.id} />}
    <div className="record-fields">
      <label>Operation name<input name="name" required maxLength={160} defaultValue={operation?.name} /></label>
      <label>Distribution date<input name="operation_date" type="date" required defaultValue={operation?.operation_date} /></label>
      <label>Source<input name="source" required maxLength={160} defaultValue={operation?.source} /></label>
      <label>Packs received<input name="packs_received" type="number" required min={0} max={maxPgInteger} defaultValue={operation?.packs_received} /></label>
      <label className="field-wide">Items per pack<textarea name="items_per_pack" required maxLength={500} rows={3}
        defaultValue={operation?.items_per_pack} /></label>
    </div>
  </RecordDialog>;
}
