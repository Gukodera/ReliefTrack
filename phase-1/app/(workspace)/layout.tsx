import Link from "next/link";
import { ActionForm } from "../../components/action-form";
import { ModuleNav } from "../../components/module-nav";
import { requireSession } from "../../lib/auth";
import { signOut } from "./actions";

export const dynamic = 'force-dynamic';

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireSession();
  const admin = profile.role === "admin";

  return <div className="shell">
    <aside className="sidebar">
      <Link className="brand" href="/">ReliefTrack</Link>
      <ModuleNav admin={admin} />
      <div className="account">
        <strong>{profile.full_name}</strong>
        <p>{admin ? "Administrator" : `Staff · ${profile.assigned_purok}`}</p>
        <ActionForm action={signOut} label="Sign out" pendingLabel="Signing out…" />
      </div>
    </aside>
    <main className="workspace">{children}</main>
  </div>;
}
