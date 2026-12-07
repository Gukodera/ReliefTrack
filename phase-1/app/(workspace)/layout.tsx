import { WorkspaceShell } from "../../components/workspace-shell";
import { requireSession } from "../../lib/auth";
import { signOut } from "./actions";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireSession();

  return <WorkspaceShell fullName={profile.full_name} admin={profile.role === "admin"}
    purok={profile.assigned_purok} signOut={signOut}>
    {children}
  </WorkspaceShell>;
}
