import Link from "next/link";
import { deleteHousehold, saveHousehold } from "../app/(workspace)/modules/actions";
import { ActionForm } from "./action-form";
import { RecordActions } from "./record-actions";
import { householdsPath, maxPgInteger, sectors, type Household } from "../lib/records";

export function HouseholdRegistry({ rows, editId, deleted, purok }: {
  rows: Household[];
  editId?: string;
  deleted: boolean;
  purok: string | null;
}) {
  const editing = rows.find(row => row.id === editId);

  return <section className="panel module-panel">
    <h1>Household Registry</h1>
    <p>Simulated data only · {purok ?? "All puroks"}</p>
    {deleted && <p className="notice success" role="status">Household deleted.</p>}
    {editId && !editing && <p className="notice error" role="alert">The household is unavailable.</p>}

    <div className="record-section">
      <h2>{editing ? "Edit household" : "Register a household"}</h2>
      <ActionForm key={editing?.id ?? "new"} action={saveHousehold}
        label={editing ? "Save changes" : "Register household"} pendingLabel="Saving…">
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <div className="record-fields">
          <label>Reference code<input name="reference_code" required maxLength={64} defaultValue={editing?.reference_code} /></label>
          <label>Head of household<input name="head_of_household" required maxLength={160} defaultValue={editing?.head_of_household} /></label>
          <label>Purok<input name="purok" required maxLength={80} readOnly={purok !== null} defaultValue={purok ?? editing?.purok} /></label>
          <label>Address<input name="address" required maxLength={240} defaultValue={editing?.address} /></label>
          <label>Household size<input name="household_size" type="number" required min={1} max={maxPgInteger} defaultValue={editing?.household_size} /></label>
          <label>Sector tag<select name="sector_tag" defaultValue={editing?.sector_tag ?? "none"}>
            {sectors.map(sector => <option key={sector.value} value={sector.value}>{sector.label}</option>)}
          </select></label>
        </div>
        {editing && <Link className="text-link" href={householdsPath}>Cancel edit</Link>}
      </ActionForm>
    </div>

    <div className="record-section">
      <h2>Registered households</h2>
      {rows.length === 0 ? <p>No registered households in your scope.</p> :
        <div className="table-scroll"><table>
          <thead><tr>
            <th scope="col">Reference</th><th scope="col">Head of household</th><th scope="col">Purok</th>
            <th scope="col">Address</th><th scope="col">Size</th><th scope="col">Sector</th><th scope="col">Actions</th>
          </tr></thead>
          <tbody>{rows.map(row => <tr key={row.id}>
            <th scope="row">{row.reference_code}</th><td>{row.head_of_household}</td><td>{row.purok}</td>
            <td>{row.address}</td><td>{row.household_size}</td><td>{sectors.find(sector => sector.value === row.sector_tag)?.label}</td>
            <td><RecordActions href={householdsPath} id={row.id} name={row.reference_code} remove={deleteHousehold} /></td>
          </tr>)}</tbody>
        </table></div>}
    </div>
  </section>;
}
