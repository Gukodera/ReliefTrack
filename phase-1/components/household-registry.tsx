import { Pencil, Plus } from "lucide-react";
import { RecordsList, WorkspaceHeading, recordsPage, type RecordView } from "./records-workspace";
import { deleteHousehold, saveHousehold } from "../app/(workspace)/modules/actions";
import { DeleteRecord } from "./record-actions";
import { RecordDialog } from "./record-dialog";
import { householdsPath, maxPgInteger, sectors, type Household } from "../lib/records";

export function HouseholdRegistry({ rows, view, purok, admin }: {
  rows: Household[];
  view: RecordView;
  purok: string | null;
  admin: boolean;
}) {
  const page = recordsPage(rows, view, (row, query) =>
    [row.reference_code, row.head_of_household, row.purok, row.address].some(value => value.toLocaleLowerCase().includes(query)));

  return <section className="module-page records-workspace">
    <WorkspaceHeading title="Household Registry"
      subtitle={(admin ? "Read-only overview · All puroks" : "Assigned purok · " + purok) + " · Simulated data only"}
      action={!admin && <HouseholdDialog purok={purok} initialOpen={view.new === "1"} />} />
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
          {!admin && <td><div className="record-actions">
            <HouseholdDialog household={row} purok={purok} initialOpen={view.edit === row.id} />
            <DeleteRecord id={row.id} name={row.reference_code} remove={deleteHousehold} />
          </div></td>}
        </tr>)}</tbody>
      </table></div>
    </RecordsList>
  </section>;
}

function HouseholdDialog({ household, purok, initialOpen }: { household?: Household; purok: string | null; initialOpen: boolean }) {
  const Icon = household ? Pencil : Plus;
  return <RecordDialog title={household ? "Edit household" : "Register a household"}
    trigger={<><Icon size={16} aria-hidden />{household ? "Edit" : "Register household"}</>}
    triggerLabel={household ? "Edit " + household.reference_code : undefined}
    className={household ? "row-action" : undefined} initialOpen={initialOpen}
    action={saveHousehold} submitLabel={household ? "Save changes" : "Register household"}>
    {household && <input type="hidden" name="id" value={household.id} />}
    <div className="record-fields">
      <label>Reference code<input name="reference_code" required maxLength={64} defaultValue={household?.reference_code} /></label>
      <label>Head of household<input name="head_of_household" required maxLength={160} defaultValue={household?.head_of_household} /></label>
      <label>Purok<input value={purok ?? ""} readOnly /></label>
      <label>Address<input name="address" required maxLength={240} defaultValue={household?.address} /></label>
      <label>Household size<input name="household_size" type="number" required min={1} max={maxPgInteger} defaultValue={household?.household_size} /></label>
      <label>Sector tag<select name="sector_tag" defaultValue={household?.sector_tag ?? "none"}>
        {sectors.map(sector => <option key={sector.value} value={sector.value}>{sector.label}</option>)}
      </select></label>
    </div>
  </RecordDialog>;
}
