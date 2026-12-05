"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import {
  ChevronDown, ChevronRight, Download,
  LogOut, Package, Plus, Search, ShieldCheck, Sparkles
} from "lucide-react";
import { mutate, type Feedback } from "./actions";
import { Dashboard, type StockRow } from "./dashboard";
import { readReport } from "@/lib/reports";
import { sectors, type Household, type Operation, type Profile, type Totals } from "@/lib/types";
import type { WorkspaceData } from "@/lib/data";

import { sections, type Section } from '@/lib/navigation';
import { Table, FeedbackMessage, date, number } from './ui';

function ActionForm({ action, id, children, confirm, className }: {
  action: string; id?: string; children: (pending: boolean) => ReactNode; confirm?: string; className?: string;
}) {
  const [feedback, dispatch, pending] = useActionState(mutate, null);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirm && !window.confirm(confirm)) return;
    const values = new FormData(event.currentTarget);
    if (action === "staff-create") {
      const password = event.currentTarget.elements.namedItem("password");
      if (password instanceof HTMLInputElement) password.value = "";
    }
    startTransition(() => dispatch(values));
  }
  return <form action={dispatch} onSubmit={submit} className={className}>
    <input type="hidden" name="action" value={action} />
    {id && <input type="hidden" name="id" value={id} />}
    {children(pending)}
    <FeedbackMessage feedback={feedback} />
  </form>;
}

function TextField({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  return <label>{label}<input required maxLength={160} {...props} /></label>;
}

function HouseholdFields({ profile, row }: { profile: Profile; row?: Household }) {
  return <div className="fields">
    <TextField label="Reference code" name="reference_code" maxLength={64} defaultValue={row?.reference_code} />
    <TextField label="Head of household" name="head_of_household" defaultValue={row?.head_of_household} />
    <TextField label="Purok" name="purok" maxLength={80} defaultValue={row?.purok ?? profile.assigned_purok ?? ""} readOnly={profile.role === "staff"} />
    <TextField label="Address" name="address" maxLength={240} defaultValue={row?.address} />
    <TextField label="Household size" name="household_size" type="number" min={1} max={2147483647} defaultValue={row?.household_size} />
    <label>Sector tag<select name="sector_tag" defaultValue={row?.sector_tag ?? "none"}>{sectors.map(sector => <option key={sector}>{sector}</option>)}</select></label>
  </div>;
}

function HouseholdEditor({ profile, row }: { profile: Profile; row?: Household }) {
  return <ActionForm action="household-save" id={row?.id} className="editor">{pending => <>
    <HouseholdFields profile={profile} row={row} />
    <button className="button primary" disabled={pending}>{pending ? "Saving…" : row ? "Save changes" : "Register household"}</button>
  </>}</ActionForm>;
}

function DeleteRecord({ row, action }: { row: Household | Operation; action: string }) {
  const label = "reference_code" in row ? row.reference_code : row.name;
  return <ActionForm action={action} id={row.id} confirm={`Delete ${label}?`}>{pending =>
    <button className="button danger" disabled={pending}>{pending ? "Deleting…" : "Delete"}</button>
  }</ActionForm>;
}

function HouseholdRegistry({ households, profile }: { households: Household[]; profile: Profile }) {
  return <div className="stack">
    <details className="card create"><summary><Plus size={18} /> Register household</summary><HouseholdEditor profile={profile} /></details>
    <section className="card panel"><h2>Registered households</h2>
      <Table columns={["Reference", "Head of household", "Purok", "Size", "Sector", "Actions"]} empty="No matching households."
        rows={households.map(row => [
          <strong key="reference">{row.reference_code}</strong>, row.head_of_household, row.purok, row.household_size, row.sector_tag,
          <details className="row-editor" key={row.id}><summary>View / edit</summary>
            <HouseholdEditor key={JSON.stringify(row)} profile={profile} row={row} /><DeleteRecord row={row} action="household-delete" />
          </details>
        ])} />
    </section>
  </div>;
}

function OperationEditor({ operation }: { operation?: Operation }) {
  return <ActionForm action="operation-save" id={operation?.id} className="editor">{pending => <>
    <div className="fields">
      <TextField label="Operation name" name="name" defaultValue={operation?.name} />
      <TextField label="Distribution date" name="operation_date" type="date" defaultValue={operation?.operation_date} />
      <TextField label="Supply source" name="source" defaultValue={operation?.source} />
      <TextField label="Packs received" name="packs_received" type="number" min={0} max={2147483647} defaultValue={operation?.packs_received} />
      <label className="full-field">Items per pack<textarea name="items_per_pack" required maxLength={500} rows={3} defaultValue={operation?.items_per_pack} /></label>
    </div>
    <button className="button primary" disabled={pending}>{pending ? "Saving…" : operation ? "Save changes" : "Create operation"}</button>
  </>}</ActionForm>;
}

function OperationSetup({ operations, admin }: { operations: Operation[]; admin: boolean }) {
  return <div className="stack">
    {admin && <details className="card create"><summary><Plus size={18} /> Create operation</summary><OperationEditor /></details>}
    <section className="card panel"><h2>Distribution operations</h2>
      <Table columns={["Operation", "Distribution date", "Source", "Items per pack", "Packs received", ...(admin ? ["Actions"] : [])]}
        empty="No matching operations." rows={operations.map(row => [
          <strong key="name">{row.name}</strong>, date(row.operation_date), row.source, row.items_per_pack, number(row.packs_received),
          ...(admin ? [<details className="row-editor" key={row.id}><summary>Edit</summary>
            <OperationEditor key={JSON.stringify(row)} operation={row} /><DeleteRecord row={row} action="operation-delete" />
          </details>] : [])
        ])} />
    </section>
  </div>;
}

export function OperationSelect({ operations }: { operations: Operation[] }) {
  return <label>Operation<select name="operation" required defaultValue="">
    <option value="" disabled>Select an operation</option>
    {operations.map(operation => <option key={operation.id} value={operation.id}>{operation.name} · {date(operation.operation_date)}</option>)}
  </select></label>;
}

function Claims({ data, match }: { data: WorkspaceData; match: (...values: string[]) => boolean }) {
  const byHousehold = new Map(data.households.map(row => [row.id, row]));
  const byOperation = new Map(data.operations.map(row => [row.id, row]));
  return <div className="stack">
    <section className="card panel"><h2>Record a claim</h2>
      {(!data.households.length || !data.operations.length) ? <p className="empty">Recording a claim requires a registered household and an operation.</p> :
        <ActionForm action="claim-record" className="editor">{pending => <>
          <div className="fields"><OperationSelect operations={data.operations} />
            <label>Household<select name="household" required defaultValue="">
              <option value="" disabled>Select a household</option>
              {data.households.map(row => <option key={row.id} value={row.id}>{row.reference_code} · {row.head_of_household}</option>)}
            </select></label>
          </div><button className="button primary" disabled={pending}>{pending ? "Recording…" : "Record claim"}</button>
        </>}</ActionForm>}
    </section>
    <section className="card panel"><h2>Claim history</h2><Table columns={["Household", "Purok", "Operation", "Claim date"]} empty="No matching claims."
      rows={data.claims.flatMap(claim => {
        const household = byHousehold.get(claim.household_id);
        const operation = byOperation.get(claim.operation_id);
        return household && operation && match(household.reference_code, household.head_of_household, household.purok, operation.name)
          ? [[household.reference_code, household.purok, operation.name, date(claim.claimed_at)]] : [];
      })} /></section>
  </div>;
}

function Inventory({ rows, staff }: { rows: StockRow[]; staff: boolean }) {
  return <section className="card panel">
    <h2>Pack inventory</h2><p className="muted">Each recorded claim uses one pack from the operation’s shared stock.</p>
    <Table columns={["Operation", "Shared received", "Shared distributed", "Shared remaining", ...(staff ? ["Distributed in your purok"] : [])]}
      empty="No matching operations." rows={rows.map(row => [
        <strong key="operation">{row.operation.name}</strong>, number(row.operation.packs_received), number(row.distributed),
        number(row.remaining), ...(staff ? [number(row.scoped)] : [])
      ])} />
  </section>;
}

const totalLabels: Record<keyof Totals, string> = {
  households: "Registered", served: "Served", unserved: "Unserved",
  packs_received: "Shared received", packs_distributed_shared: "Shared distributed", packs_remaining_shared: "Shared remaining"
};

function Reports({ data, match }: { data: WorkspaceData; match: (...values: string[]) => boolean }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [pending, setPending] = useState(false);
  const admin = data.profile.role === "admin";
  const puroks = [...new Set(data.households.map(row => row.purok))].sort();
  const operations = new Map(data.operations.map(row => [row.id, row]));

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setPending(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/report", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operation: values.get("operation"), scope: values.get("scope") })
      });
      const result = await response.json();
      setFeedback(response.ok ? { kind: "success", message: "Draft saved for staff review." } :
        { kind: "error", message: result.error ?? "The report could not be generated." });
      if (response.ok) router.refresh();
    } catch {
      setFeedback({ kind: "error", message: "Could not reach the report service. Try again." });
    } finally {
      setPending(false);
    }
  }

  const drafts = data.drafts.flatMap(draft => {
    const report = readReport(draft.draft_text);
    const operation = operations.get(draft.operation_id);
    return operation && match(operation.name, report.scope ?? "") ? [{ draft, report, operation }] : [];
  });

  return <div className="stack">
    <section className="card panel">
      <h2>Generate a distribution report</h2>
      <p className="muted">Gemini receives aggregate totals only. An assigned staff member reviews the saved draft before export.</p>
      {!data.operations.length || (admin && !puroks.length) ? <p className="empty">Report generation requires an operation and a purok.</p> :
        <form method="post" className="editor" onSubmit={generate}>
          <div className="fields"><OperationSelect operations={data.operations} />
            {admin && <label>Reviewing purok<select name="scope" required defaultValue="">
              <option value="" disabled>Select a purok</option>{puroks.map(purok => <option key={purok}>{purok}</option>)}
            </select></label>}
          </div>
          <button className="button primary" disabled={pending}><Sparkles size={16} />{pending ? "Generating…" : "Generate draft"}</button>
          <FeedbackMessage feedback={feedback} />
        </form>}
    </section>
    <section className="card panel"><h2>Report drafts</h2>
      {!drafts.length && <p className="empty">No matching reports.</p>}
      <div className="stack">{drafts.map(({ draft, report, operation }) => <details className="report" key={draft.id}>
        <summary><strong>{operation.name} · {report.scope}</strong><span className="pill">{draft.verified_at ? "Verified" : "Awaiting review"}</span></summary>
        <div className="report-body">
          <p className="muted">Generated {date(draft.generated_at)}</p>
          <div className="report-totals">{(Object.keys(totalLabels) as (keyof Totals)[]).map(key =>
            <div key={key}><span>{totalLabels[key]}</span><strong>{number(report.totals[key])}</strong></div>
          )}</div>
          <p className="narrative">{report.narrative}</p>
          {draft.verified_at ? <a className="button secondary" href={`/api/report?id=${draft.id}`}><Download size={16} /> Export CSV</a> :
            !admin && <ActionForm action="report-verify" id={draft.id} className="editor">{saving => <>
              <label className="check"><input type="checkbox" name="reviewed" required />I reviewed the narrative against the saved totals.</label>
              <button className="button primary" disabled={saving}>{saving ? "Verifying…" : "Mark verified"}</button>
            </>}</ActionForm>}
        </div>
      </details>)}</div>
    </section>
  </div>;
}

function Account({ profile }: { profile: Profile }) {
  return <details className="account">
    <summary aria-label={"Account menu for " + profile.full_name}><span className="avatar" aria-hidden="true">{profile.full_name.trim().slice(0, 1).toUpperCase()}</span><span className="account-name">{profile.full_name}</span><ChevronDown size={15} /></summary>
    <div className="card account-menu"><strong>{profile.full_name}</strong>
      <p className="muted">{profile.role === "admin" ? "Administrator" : `Staff · ${profile.assigned_purok}`}</p>
      {profile.role === "admin" && <details className="create-staff"><summary><Plus size={15} /> Create staff account</summary>
        <ActionForm action="staff-create" className="editor">{pending => <>
          <TextField label="Staff full name" name="full_name" />
          <TextField label="Assigned purok" name="assigned_purok" maxLength={80} />
          <TextField label="Staff email" name="email" type="email" maxLength={254} />
          <TextField label="Initial password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} />
          <button className="button primary" disabled={pending}>{pending ? "Creating…" : "Create account"}</button>
        </>}</ActionForm>
      </details>}
      <ActionForm action="signout">{pending => <button className="button secondary" disabled={pending}><LogOut size={15} />{pending ? "Signing out…" : "Sign out"}</button>}</ActionForm>
    </div>
  </details>;
}

export function Workspace({ section, data, now }: { section: Section; data: WorkspaceData; now: string }) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase();
  const match = (...values: string[]) => values.some(value => value.toLocaleLowerCase().includes(query));
  const admin = data.profile.role === "admin";
  const households = data.households.filter(row => match(row.reference_code, row.head_of_household, row.purok, row.address));
  const operations = data.operations.filter(row => match(row.name, row.source));
  const shared = new Map(data.stock.map(row => [row.operation_id, row.distributed]));
  const scoped = new Map<string, number>();
  for (const claim of data.claims) scoped.set(claim.operation_id, (scoped.get(claim.operation_id) ?? 0) + 1);
  const rows = operations.map(operation => {
    const distributed = shared.get(operation.id) ?? 0;
    return { operation, distributed, remaining: operation.packs_received - distributed, scoped: scoped.get(operation.id) ?? 0 };
  });
  const label = sections.find(item => item.id === section)?.label;

  return <div className="workspace">
    <aside className="sidebar">
      <Link href="/" className="brand"><span className="brand-symbol"><Package size={20} /></span><span>ReliefTrack<small>Minda, Carmen</small></span></Link>
      <nav aria-label="ReliefTrack modules">{sections.map(({ id, label: title, icon: Icon }) =>
        <Link key={id} href={id === "dashboard" ? "/" : `/?view=${id}`} aria-current={id === section ? "page" : undefined}>
          <Icon size={18} aria-hidden="true" /><span>{title}</span>
        </Link>
      )}</nav>
      <div className="sidebar-foot"><ShieldCheck size={17} /> Simulated data only</div>
    </aside>
    <main className="main">
      <header className="topbar">
        <div><div className="breadcrumb">Workspace <ChevronRight size={13} /> {label}</div><h1>{label}</h1></div>
        <div className="tools">
          <label className="search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Search this module" placeholder="Search this module" value={search} onChange={event => setSearch(event.target.value)} /></label>
          <Account profile={data.profile} />
        </div>
      </header>
      {section === "dashboard" && <Dashboard data={data} now={now} rows={rows} match={match} />}
      {section === "households" && <HouseholdRegistry households={households} profile={data.profile} />}
      {section === "operations" && <OperationSetup operations={operations} admin={admin} />}
      {section === "claims" && <Claims data={data} match={match} />}
      {section === "inventory" && <Inventory rows={rows} staff={!admin} />}
      {section === "reports" && <Reports data={data} match={match} />}
    </main>
  </div>;
}
