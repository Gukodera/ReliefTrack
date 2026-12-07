import { RecordCard } from "./record-card";
import { ClaimForm } from "./claim-form";
import { formatDate, type Claim, type HouseholdOption, type OperationOption } from "../lib/records";

export function ClaimRecording({ households, operations, claims }: {
  households: HouseholdOption[]; operations: OperationOption[]; claims: Claim[];
}) {
  const operationNames = new Map(operations.map(operation => [operation.id, operation.name]));
  const householdCodes = new Map(households.map(household => [household.id, household.reference_code]));

  return <section className="module-page">
    <header className="page-heading">
      <h1>Claim &amp; Duplicate Check</h1>
      <p>Check service status and record a claim by operation.</p>
    </header>
    <RecordCard title="Record a claim">
      {operations.length && households.length ? <ClaimForm households={households} operations={operations} claims={claims} /> :
        <p>Recording a claim requires a distribution operation and a registered household in your scope.</p>}
    </RecordCard>
    <RecordCard title="Recorded claims" count={claims.length}>
      {claims.length === 0 ? <p>No recorded claims in your scope.</p> :
        <div className="table-scroll" role="region" aria-label="Recorded claims table" tabIndex={0}><table>
          <thead><tr><th scope="col">Operation</th><th scope="col">Household</th><th scope="col">Date claimed</th></tr></thead>
          <tbody>{claims.map(claim => <tr key={claim.id}>
            <td>{operationNames.get(claim.operation_id)}</td>
            <td>{householdCodes.get(claim.household_id)}</td>
            <td>{formatDate(claim.claimed_at)}</td>
          </tr>)}</tbody>
        </table></div>}
    </RecordCard>
  </section>;
}
