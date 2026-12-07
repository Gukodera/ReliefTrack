"use client";

import Link from "next/link";
import { startTransition, useActionState, type ReactNode } from "react";

export type ActionResult = { kind: "error" | "success"; message: string } | null;

export function ActionForm({
  action, label, pendingLabel, disabled = false, cancelHref, children
}: {
  action: (previous: ActionResult, data: FormData) => Promise<ActionResult>;
  label: string;
  pendingLabel: string;
  disabled?: boolean;
  cancelHref?: string;
  children?: ReactNode;
}) {
  const [result, submit, pending] = useActionState(action, null);
  const button = <button type="submit" disabled={disabled || pending}>{pending ? pendingLabel : label}</button>;

  return <form action={submit} className={children ? "form" : undefined}
    onSubmit={cancelHref ? event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      startTransition(() => submit(data));
    } : undefined}>
    {children}
    {result && <p role={result.kind === "error" ? "alert" : "status"} className={`notice ${result.kind}`}>{result.message}</p>}
    {cancelHref ? <div className="editor-footer"><Link href={cancelHref} className="quiet-button">Cancel</Link>{button}</div> : button}
  </form>;
}
