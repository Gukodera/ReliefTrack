"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { recordClaim } from "../app/(workspace)/modules/actions";
import type { ActionResult } from "./action-form";
import { duplicateClaimMessage, formatDate, type Claim, type HouseholdOption, type OperationOption } from "../lib/records";

export function ClaimForm({ households, operations, claims }: {
  households: HouseholdOption[];
  operations: OperationOption[];
  claims: Claim[];
}) {
  const [operationId, setOperationId] = useState("");
  const [householdId, setHouseholdId] = useState("");
  const [result, dispatch, pending] = useActionState(async (previous: ActionResult, form: FormData) => {
    const next = await recordClaim(previous, form);
    if (next?.kind === "success") setHouseholdId("");
    return next;
  }, null);

  const duplicate = claims.some(claim => claim.operation_id === operationId && claim.household_id === householdId);
  const validSelection = operations.some(row => row.id === operationId) && households.some(row => row.id === householdId);
  const blocked = pending || duplicate || !validSelection;
  const message = duplicate ? { kind: "error", message: duplicateClaimMessage } : result;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (blocked) return;
    const form = new FormData(event.currentTarget);
    startTransition(() => dispatch(form));
  }

  return <form className="form" method="post" onSubmit={submit}>
    <div className="record-fields">
      <label>Operation<select name="operation" value={operationId} onChange={event => setOperationId(event.target.value)} required>
        <option value="" disabled>Select an operation</option>
        {operations.map(operation => <option key={operation.id} value={operation.id}>
          {operation.name + " · " + formatDate(operation.operation_date)}
        </option>)}
      </select></label>
      <label>Household<select name="household" value={householdId} onChange={event => setHouseholdId(event.target.value)} required>
        <option value="" disabled>Select a household</option>
        {households.map(household => <option key={household.id} value={household.id}>
          {household.reference_code + " · " + household.head_of_household}
        </option>)}
      </select></label>
    </div>
    {message && <p className={`notice ${message.kind}`} role={message.kind === "error" ? "alert" : "status"}>{message.message}</p>}
    <button type="submit" disabled={blocked}>{pending ? "Recording…" : "Record claim"}</button>
  </form>;
}
