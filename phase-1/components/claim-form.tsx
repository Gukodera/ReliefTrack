"use client";

import { useEffect, useId, useRef, useState } from "react";
import { duplicateClaimMessage, formatDate, type Claim, type HouseholdOption, type OperationOption } from "../lib/records";

export function ClaimFields({ households, operations, claims }: {
  households: HouseholdOption[]; operations: OperationOption[]; claims: Claim[];
}) {
  const [operationId, setOperationId] = useState("");
  const [householdId, setHouseholdId] = useState("");
  const householdSelect = useRef<HTMLSelectElement>(null);
  const errorId = useId();
  const duplicate = claims.some(claim => claim.operation_id === operationId && claim.household_id === householdId);

  useEffect(() => {
    householdSelect.current?.setCustomValidity(duplicate ? duplicateClaimMessage : "");
  }, [duplicate]);

  return <>
    <div className="record-fields">
      <label>Operation<select name="operation" value={operationId} onChange={event => setOperationId(event.target.value)} required>
        <option value="" disabled>Select an operation</option>
        {operations.map(operation => <option key={operation.id} value={operation.id}>
          {operation.name + " · " + formatDate(operation.operation_date)}
        </option>)}
      </select></label>
      <label>Household<select ref={householdSelect} name="household" value={householdId} onChange={event => setHouseholdId(event.target.value)}
        aria-invalid={duplicate || undefined} aria-describedby={duplicate ? errorId : undefined} required>
        <option value="" disabled>Select a household</option>
        {households.map(household => <option key={household.id} value={household.id}>
          {household.reference_code + " · " + household.head_of_household}
        </option>)}
      </select></label>
    </div>
    {duplicate && <p className="notice error" id={errorId} role="alert">{duplicateClaimMessage}</p>}
  </>;
}
