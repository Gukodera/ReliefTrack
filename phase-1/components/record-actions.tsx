import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { ActionForm, type ActionResult } from "./action-form";

export function RecordActions({ href, id, name, remove }: {
  href: string;
  id: string;
  name: string;
  remove: (previous: ActionResult, form: FormData) => Promise<ActionResult>;
}) {
  return <div className="record-actions">
    <Link className="row-action" href={href + "?edit=" + id} aria-label={"Edit " + name}>
      <Pencil size={14} aria-hidden />Edit
    </Link>
    <details>
      <summary className="row-action delete-action" aria-label={"Delete " + name}><Trash2 size={14} aria-hidden />Delete</summary>
      <div className="delete-confirm">
        <p>Delete {name}?</p>
        <ActionForm action={remove} label="Confirm delete" pendingLabel="Deleting…">
          <input type="hidden" name="id" value={id} />
        </ActionForm>
      </div>
    </details>
  </div>;
}
