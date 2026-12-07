import { ClaimForm } from "./claim-form";
import { formatDate, type Claim, type HouseholdOption, type OperationOption } from "../lib/records";

export function ClaimRecording({ households, operations, claims }: {
  households: HouseholdOption[]; operations: OperationOption[]; claims: Claim[];
}) {
  const operationNames = new Map(operations.map(operation => [operation.id, operation.name]));
  const householdCodes = new Map(households.map(household => [household.id, household.reference_code]));

  return <section className="panel module-panel">
    <h1>Claim &amp; Duplicate Check</h1>
    <p>Simulated data only</p>
    <div className="record-section">
      <h2>Record a claim</h2>
      {operations.length && households.length ? <ClaimForm households={households} operations={operations} claims={claims} /> :
        <p>Recording a claim requires a distribution operation and a registered household in your scope.</p>}
    </div>
    <div className="record-section">
      <h2>Recorded claims</h2>
      {claims.length === 0 ? <p>No recorded claims in your scope.</p> :
        <div className="table-scroll"><table>
          <thead><tr><th scope="col">Operation</th><th scope="col">Household</th><th scope="col">Date claimed</th></tr></thead>
          <tbody>{claims.map(claim => <tr key={claim.id}>
            <td>{operationNames.get(claim.operation_id)}</td>
            <td>{householdCodes.get(claim.household_id)}</td>
            <td>{formatDate(claim.claimed_at)}</td>
          </tr>)}</tbody>
        </table></div>}
    </div>
  </section>;
}
