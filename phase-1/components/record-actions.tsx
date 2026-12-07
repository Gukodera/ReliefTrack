import Link from "next/link";
import { ActionForm, type ActionResult } from "./action-form";

export function RecordActions({ href, id, name, remove }: {
  href: string;
  id: string;
  name: string;
  remove: (previous: ActionResult, form: FormData) => Promise<ActionResult>;
}) {
  return <div className="record-actions">
    <Link className="text-link" href={href + "?edit=" + id} aria-label={"Edit " + name}>Edit</Link>
    <details>
      <summary aria-label={"Delete " + name}>Delete</summary>
      <p>Delete {name}?</p>
      <ActionForm action={remove} label="Confirm delete" pendingLabel="Deleting…">
        <input type="hidden" name="id" value={id} />
      </ActionForm>
    </details>
  </div>;
}
