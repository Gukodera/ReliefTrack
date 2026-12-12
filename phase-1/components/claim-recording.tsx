import { Plus } from "lucide-react";
import { ClaimFields } from "./claim-form";
import { RecordDialog } from "./record-dialog";
import { recordClaim } from "../app/(workspace)/modules/actions";
import { RecordsList, WorkspaceHeading, recordsPage, type RecordView } from "./records-workspace";
import { claimsPath, formatDate, type Claim, type HouseholdOption, type OperationOption } from "../lib/records";

export function ClaimRecording({ households, operations, claims, view }: {
  households: HouseholdOption[]; operations: OperationOption[]; claims: Claim[]; view: RecordView;
}) {
  const operationNames = new Map(operations.map(operation => [operation.id, operation.name]));
  const householdCodes = new Map(households.map(household => [household.id, household.reference_code]));
  const canRecord = operations.length > 0 && households.length > 0;
  const page = recordsPage(claims, view, (row, query) =>
    [operationNames.get(row.operation_id), householdCodes.get(row.household_id)]
      .some(value => value?.toLocaleLowerCase().includes(query)));

  return <section className="module-page records-workspace">
    <WorkspaceHeading title="Claim & Duplicate Check" subtitle="Distribution claim records · Simulated data only"
      action={<RecordDialog title="Record a claim" trigger={<><Plus size={16} aria-hidden />Record a claim</>}
        action={canRecord ? recordClaim : undefined} submitLabel="Record claim" pendingLabel="Recording…" initialOpen={view.new === "1"}>
        {canRecord ? <ClaimFields households={households} operations={operations} claims={claims} /> :
          <p>Recording a claim requires a distribution operation and a registered household in your scope.</p>}
      </RecordDialog>} />
    <RecordsList title="Recorded claims" href={claimsPath} placeholder="Search claim history" empty="No recorded claims in your scope." page={page}>
      <div className="table-scroll" role="region" aria-label="Recorded claims table" tabIndex={0}><table>
        <thead><tr><th scope="col">Operation</th><th scope="col">Household reference</th><th scope="col">Date claimed</th></tr></thead>
        <tbody>{page.entries.map(claim => <tr key={claim.id}>
          <th scope="row">{operationNames.get(claim.operation_id)}</th>
          <td>{householdCodes.get(claim.household_id)}</td>
          <td>{formatDate(claim.claimed_at)}</td>
        </tr>)}</tbody>
      </table></div>
    </RecordsList>
  </section>;
}
