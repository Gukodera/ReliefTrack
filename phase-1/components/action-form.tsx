"use client";

import { useActionState, type ReactNode } from "react";

export type ActionResult = { kind: "error" | "success"; message: string } | null;

export function ActionForm({
  action, label, pendingLabel, disabled = false, children
}: {
  action: (previous: ActionResult, data: FormData) => Promise<ActionResult>;
  label: string;
  pendingLabel: string;
  disabled?: boolean;
  children?: ReactNode;
}) {
  const [result, submit, pending] = useActionState(action, null);
  return <form action={submit} className={children ? "form" : undefined}>
    {children}
    {result && <p role={result.kind === "error" ? "alert" : "status"} className={`notice ${result.kind}`}>{result.message}</p>}
    <button type="submit" disabled={disabled || pending}>{pending ? pendingLabel : label}</button>
  </form>;
}
