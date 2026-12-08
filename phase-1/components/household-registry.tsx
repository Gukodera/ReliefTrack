import { RecordCard } from "./record-card";
import { RecordFeedback, RecordsList, WorkspaceHeading, recordsPage, type RecordView } from "./records-workspace";
import { deleteHousehold, saveHousehold } from "../app/(workspace)/modules/actions";
import { ActionForm } from "./action-form";
import { RecordActions } from "./record-actions";
import { householdsPath, maxPgInteger, sectors, type Household } from "../lib/records";

export function HouseholdRegistry({ rows, view, purok, admin }: {
  rows: Household[];
  view: RecordView;
  purok: string | null;
  admin: boolean;
}) {
  const editor = !admin && (view.new === "1" || Boolean(view.edit));
  const editing = editor && view.edit ? rows.find(row => row.id === view.edit) : undefined;
  const page = recordsPage(rows, view, (row, query) =>
    [row.reference_code, row.head_of_household, row.purok, row.address].some(value => value.toLocaleLowerCase().includes(query)));

  return <section className="module-page records-workspace">
    <WorkspaceHeading title={editor ? (view.edit ? "Edit household" : "Register a household") : "Household Registry"}
      subtitle={(admin ? "Read-only overview · All puroks" : "Assigned purok · " + purok) + " · Simulated data only"}
      href={householdsPath} addLabel={admin ? undefined : "Register household"} editor={editor} />
    {!admin && <RecordFeedback view={view} name="Household" created="Household registered." />}
    {editor && view.edit && !editing ? <p className="notice error" role="alert">The household is unavailable.</p> :
      editor ? <RecordCard title="Household details">
      <ActionForm key={editing?.id ?? "new"} action={saveHousehold}
        label={editing ? "Save changes" : "Register household"} pendingLabel="Saving…" cancelHref={householdsPath}>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <div className="record-fields">
          <label>Reference code<input name="reference_code" required maxLength={64} defaultValue={editing?.reference_code} /></label>
          <label>Head of household<input name="head_of_household" required maxLength={160} defaultValue={editing?.head_of_household} /></label>
          <label>Purok<input value={purok ?? ""} readOnly /></label>
          <label>Address<input name="address" required maxLength={240} defaultValue={editing?.address} /></label>
          <label>Household size<input name="household_size" type="number" required min={1} max={maxPgInteger} defaultValue={editing?.household_size} /></label>
          <label>Sector tag<select name="sector_tag" defaultValue={editing?.sector_tag ?? "none"}>
            {sectors.map(sector => <option key={sector.value} value={sector.value}>{sector.label}</option>)}
          </select></label>
        </div>
      </ActionForm>
    </RecordCard> :
    <RecordsList title="Registered households" href={householdsPath} placeholder={admin ? "Search by name, reference, or purok" : "Search households"}
      empty="No registered households in your scope." page={page}>
        <div className="table-scroll" role="region" aria-label="Registered households table" tabIndex={0}><table>
          <thead><tr>
            <th scope="col">Reference</th><th scope="col">Head of household</th><th scope="col">Purok</th>
            <th scope="col">Address</th><th scope="col">Size</th><th scope="col">Sector</th>
            {!admin && <th scope="col">Actions</th>}
          </tr></thead>
          <tbody>{page.entries.map(row => <tr key={row.id}>
            <th scope="row">{row.reference_code}</th><td>{row.head_of_household}</td><td>{row.purok}</td>
            <td>{row.address}</td><td>{row.household_size}</td><td><span className="sector-tag">{sectors.find(sector => sector.value === row.sector_tag)?.label}</span></td>
            {!admin && <td><RecordActions href={householdsPath} id={row.id} name={row.reference_code} remove={deleteHousehold} /></td>}
          </tr>)}</tbody>
        </table></div>
    </RecordsList>}
  </section>;
}
