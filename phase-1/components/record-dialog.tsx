"use client";

import { X } from "lucide-react";
import { startTransition, useActionState, useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { ActionResult } from "./action-form";
import { useToast } from "./toast-provider";

export function RecordDialog({
  trigger, title, description, className = "primary-link", triggerLabel, initialOpen = false,
  action, submitLabel, pendingLabel = "Saving…", destructive = false, children,
}: {
  trigger: ReactNode;
  title: string;
  description?: string;
  className?: string;
  triggerLabel?: string;
  initialOpen?: boolean;
  action?: (previous: ActionResult, data: FormData) => Promise<ActionResult>;
  submitLabel?: string;
  pendingLabel?: string;
  destructive?: boolean;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(initialOpen);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const blocked = useRef(false);
  useEffect(() => {
    if (initialOpen) setOpen(true);
  }, [initialOpen]);
  useEffect(() => {
    if (open && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [open]);

  function close() {
    if (!blocked.current) dialog.current?.close();
  }

  return <>
    <button type="button" className={className} aria-label={triggerLabel} onClick={() => setOpen(true)}>{trigger}</button>
    <dialog ref={dialog} className={"crud-dialog" + (destructive ? " crud-confirm" : "")}
      aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined}
      onCancel={event => { if (blocked.current) event.preventDefault(); }}
      onClose={() => setOpen(false)}>
      {open && <>
        <header className="crud-dialog-header">
          <div><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div>
          <button type="button" className="icon-button" onClick={close} aria-label="Close dialog"><X size={20} /></button>
        </header>
        {action ? <DialogMutation action={action} submitLabel={submitLabel ?? title} pendingLabel={pendingLabel}
          destructive={destructive} close={close} setBlocked={value => { blocked.current = value; }}>{children}</DialogMutation>
          : <div className="crud-dialog-info">{children}</div>}
      </>}
    </dialog>
  </>;
}

function DialogMutation({ action, submitLabel, pendingLabel, destructive, close, setBlocked, children }: {
  action: (previous: ActionResult, data: FormData) => Promise<ActionResult>;
  submitLabel: string; pendingLabel: string; destructive: boolean;
  close: () => void; setBlocked: (value: boolean) => void; children: ReactNode;
}) {
  const publish = useToast();
  const submitting = useRef(false);
  const [result, dispatch, pending] = useActionState(async (previous: ActionResult, data: FormData) => {
    let next: ActionResult;
    try {
      next = await action(previous, data);
    } catch {
      next = { kind: "error", message: "The request did not finish. Check your session and try again." };
    } finally {
      submitting.current = false;
      setBlocked(false);
    }
    if (next) {
      publish(next);
      if (next.kind === "success") close();
    }
    return next;
  }, null);

  return <form className="form crud-form" method="post" aria-busy={pending} onSubmit={event => {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBlocked(true);
    const data = new FormData(event.currentTarget);
    startTransition(() => dispatch(data));
  }}>
    <div className="crud-fields">{children}</div>
    {result?.kind === "error" && <p className="notice error" role="alert">{result.message}</p>}
    <div className="editor-footer">
      <button type="button" className="quiet-button" disabled={pending} autoFocus={destructive} onClick={close}>Cancel</button>
      <button type="submit" className={destructive ? "danger-button" : undefined} disabled={pending}>{pending ? pendingLabel : submitLabel}</button>
    </div>
  </form>;
}
