"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { formatDate, type OperationOption } from "../lib/records";
import { reportApiPath, reportsPath } from "../lib/reports";

async function sendReportRequest(method: "POST" | "PATCH", body: Record<string, FormDataEntryValue | null>) {
  const response = await fetch(reportApiPath, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || typeof result?.id !== "string") {
    throw new Error(result?.error ?? "The report request failed. Try again.");
  }
  return result.id as string;
}

export function ReportGenerator({ operations, puroks, staffScope }: {
  operations: OperationOption[];
  puroks: string[];
  staffScope: string | null;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const id = await sendReportRequest("POST", { operation: form.get("operation"), purok: form.get("purok") });
      router.push(reportsPath + "?draft=" + id);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The draft could not be generated.");
    } finally {
      setPending(false);
    }
  }

  return <section className="record-card report-controls">
    <h2>Generate a draft</h2>
    {operations.length && (staffScope !== null || puroks.length) ? <form className="form" onSubmit={generate}>
      <div className="record-fields">
        <label>Relief operation<select name="operation" defaultValue="" required disabled={pending}>
          <option value="" disabled>Select an operation</option>
          {operations.map(operation => <option key={operation.id} value={operation.id}>
            {operation.name} · {formatDate(operation.operation_date)}
          </option>)}
        </select></label>
        {staffScope !== null ? <label>Report purok<input value={staffScope} readOnly /></label> :
          <label>Report purok<select name="purok" defaultValue="" required disabled={pending}>
            <option value="" disabled>Select a purok</option>
            {puroks.map(purok => <option key={purok} value={purok}>{purok}</option>)}
          </select></label>}
      </div>
      <button type="submit" disabled={pending}>{pending ? "Generating…" : "Generate draft"}</button>
      {error && <p className="notice error" role="alert">{error}</p>}
    </form> : <p className="dashboard-empty">{!operations.length
      ? "No operations yet — ask an Admin to create one."
      : "Register a household in the purok to start a report."}</p>}
  </section>;
}

export function ReportReview({ id, verified, staff }: { id: string; verified: boolean; staff: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ kind: "success" | "error"; text: string }>();

  async function verify() {
    setPending(true);
    setMessage(undefined);
    try {
      await sendReportRequest("PATCH", { id });
      setMessage({ kind: "success", text: "Report verified." });
      router.refresh();
    } catch (failure) {
      setMessage({ kind: "error", text: failure instanceof Error ? failure.message : "The draft could not be verified." });
    } finally {
      setPending(false);
    }
  }

  return <section className="record-card report-review" aria-label="Report review and export">
    <div className="report-actions">
      {!verified && staff && <button type="button" onClick={verify} disabled={pending || message?.kind === "success"}>
        {pending ? "Verifying…" : "Mark verified"}
      </button>}
      {verified ? <>
        <a className="primary-link" href={reportApiPath + "?id=" + id}>Export CSV</a>
        <Link className="quiet-button" href={reportsPath + "?draft=" + id + "&print=1"}>Print / Save PDF</Link>
      </> : <>
        <button type="button" disabled>Export CSV</button>
        <button type="button" className="quiet-button" disabled>Print / Save PDF</button>
      </>}
    </div>
    {!verified && <p>A staff member assigned to this purok must verify the draft before export.</p>}
    {message && <p className={"notice " + message.kind} role={message.kind === "error" ? "alert" : "status"}>{message.text}</p>}
  </section>;
}

export function PrintReportButton() {
  return <button type="button" onClick={() => window.print()}>Print / Save PDF</button>;
}
