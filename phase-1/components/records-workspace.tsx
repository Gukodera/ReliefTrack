import { ArrowLeft, ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export type RecordView = { edit?: string; new?: string; deleted?: string; saved?: string; q?: string; page?: string };

export function recordsPage<T>(rows: T[], view: RecordView, matches: (row: T, query: string) => boolean) {
  const query = typeof view.q === "string" ? view.q.trim().slice(0, 100) : "";
  const filtered = query ? rows.filter(row => matches(row, query.toLocaleLowerCase())) : rows;
  const size = 12;
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(view.page)) || 1));
  const first = (page - 1) * size;
  return { entries: filtered.slice(first, first + size), query, page, pages, count: filtered.length, first };
}

export function WorkspaceHeading({ title, subtitle, href, addLabel, editor }: {
  title: string; subtitle: string; href: string; addLabel?: string; editor: boolean;
}) {
  return <header className="records-heading">
    <div>
      {editor && <Link className="dashboard-link back-link" href={href}><ArrowLeft size={16} aria-hidden />Back to records</Link>}
      <h1>{title}</h1><p>{subtitle}</p>
    </div>
    {!editor && addLabel && <Link className="primary-link" href={href + "?new=1"}><Plus size={18} aria-hidden />{addLabel}</Link>}
  </header>;
}

export function RecordsList({ title, href, placeholder, empty, page, children }: {
  title: string; href: string; placeholder: string; empty: string;
  page: { query: string; page: number; pages: number; count: number; first: number; entries: unknown[] };
  children: ReactNode;
}) {
  const pageHref = (next: number) => {
    const query = new URLSearchParams({ page: String(next) });
    if (page.query) query.set("q", page.query);
    return href + "?" + query.toString();
  };

  return <section className="records-list" aria-label={title}>
    <div className="records-toolbar">
      <div><h2>{title} <span className="record-count">{page.count}</span></h2></div>
      <form action={href} className="records-search" key={page.query}>
        <div><Search size={17} aria-hidden /><input name="q" aria-label={placeholder} placeholder={placeholder} defaultValue={page.query} maxLength={100} /></div>
        <button type="submit" className="quiet-button">Search</button>
        {page.query && <Link href={href} className="dashboard-link">Clear</Link>}
      </form>
    </div>
    {page.count ? children : <p className="records-empty">{page.query ? "No records match your search." : empty}</p>}
    {!!page.count && <footer className="records-footer">
      <span>{page.first + 1}–{page.first + page.entries.length} of {page.count} {page.count === 1 ? "record" : "records"}</span>
      {page.pages > 1 && <nav className="record-pagination" aria-label="Record pages">
        {page.page > 1 && <Link href={pageHref(page.page - 1)} className="quiet-button" aria-label="Previous page"><ChevronLeft size={17} /></Link>}
        <span>Page {page.page} of {page.pages}</span>
        {page.page < page.pages && <Link href={pageHref(page.page + 1)} className="quiet-button" aria-label="Next page"><ChevronRight size={17} /></Link>}
      </nav>}
    </footer>}
  </section>;
}

export function RecordFeedback({ view, name, created }: { view: RecordView; name: string; created: string }) {
  const message = view.deleted === "1" ? name + " deleted." :
    view.saved === "updated" ? name + " updated." : view.saved === "created" ? created : null;
  return message && <p className="notice success" role="status">{message}</p>;
}
