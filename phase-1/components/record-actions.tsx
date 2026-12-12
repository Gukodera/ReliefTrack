import { Trash2 } from "lucide-react";
import type { ActionResult } from "./action-form";
import { RecordDialog } from "./record-dialog";

export function DeleteRecord({ id, name, remove, field = "id", title = "Delete this record?", description }: {
  id: string;
  name: string;
  remove: (previous: ActionResult, form: FormData) => Promise<ActionResult>;
  field?: string;
  title?: string;
  description?: string;
}) {
  return <RecordDialog title={title} description={description ?? name + " will be removed from the list."}
    trigger={<Trash2 size={15} aria-hidden />} triggerLabel={"Delete " + name} className="row-action delete-action"
    action={remove} submitLabel="Confirm delete" pendingLabel="Deleting…" destructive>
    <input type="hidden" name={field} value={id} />
  </RecordDialog>;
}
