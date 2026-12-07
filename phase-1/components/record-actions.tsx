"use client";

import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { ActionForm, type ActionResult } from "./action-form";

export function RecordActions({ href, id, name, remove }: {
  href: string;
  id: string;
  name: string;
  remove: (previous: ActionResult, form: FormData) => Promise<ActionResult>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return <div className="record-actions">
    <Link className="row-action" href={href + "?edit=" + id} aria-label={"Edit " + name}>
      <Pencil size={15} aria-hidden />Edit
    </Link>
    <button type="button" className="row-action delete-action" aria-label={"Delete " + name} onClick={() => dialog.current?.showModal()}>
      <Trash2 size={15} aria-hidden />
    </button>
    <dialog className="record-dialog" ref={dialog} aria-labelledby={"delete-" + id}>
      <h2 id={"delete-" + id}>Delete this record?</h2>
      <p>{name} will be removed from the list.</p>
      <ActionForm action={remove} label="Confirm delete" pendingLabel="Deleting…">
        <input type="hidden" name="id" value={id} />
        <button type="button" className="quiet-button" onClick={() => dialog.current?.close()} autoFocus>Cancel</button>
      </ActionForm>
    </dialog>
  </div>;
}
