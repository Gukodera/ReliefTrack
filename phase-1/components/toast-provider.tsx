"use client";

import { CheckCircle2, CircleAlert, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { ActionResult } from "./action-form";

type Message = NonNullable<ActionResult> & { id: number };
const ToastContext = createContext<(notice: NonNullable<ActionResult>) => void>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<Message | null>(null);
  const publish = useCallback((notice: NonNullable<ActionResult>) => {
    setMessage({ ...notice, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(null), message.kind === "error" ? 8000 : 5000);
    return () => window.clearTimeout(timer);
  }, [message]);

  const Icon = message?.kind === "error" ? CircleAlert : CheckCircle2;
  return <ToastContext.Provider value={publish}>
    {children}
    <div className="toast-region">
      {message && <div key={message.id} className={"toast toast-" + message.kind}>
        <Icon size={21} aria-hidden />
        <span role={message.kind === "error" ? "alert" : "status"}>{message.message}</span>
        <button type="button" className="icon-button" aria-label="Dismiss notification" onClick={() => setMessage(null)}><X size={17} /></button>
      </div>}
    </div>
  </ToastContext.Provider>;
}
