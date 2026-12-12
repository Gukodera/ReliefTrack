"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, FlaskConical, Menu, PackageOpen, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ActionForm, type ActionResult } from "./action-form";
import { ModuleNav } from "./module-nav";
import { ToastProvider } from "./toast-provider";
import { modules } from "../lib/modules";
import { activityPath, puroksPath, staffPath } from "../lib/records";

export function WorkspaceShell({ fullName, admin, purok, signOut, children }: {
  fullName: string;
  admin: boolean;
  purok: string | null;
  signOut: () => Promise<ActionResult>;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const activeModule = modules.find(module => pathname === "/modules/" + module.slug);
  const title = activeModule?.label ?? (pathname === staffPath ? "Staff management" :
    pathname === puroksPath ? "Purok Directory" :
    pathname === activityPath ? "Activity Log" :
    pathname === "/access-denied" ? "Access denied" : "Dashboard");
  const initials = fullName.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
  const closeMenu = () => setMenuOpen(false);

  return <ToastProvider><div className="shell">
    <header className="workspace-bar">
      <button type="button" className="menu-toggle" aria-controls="workspace-sidebar" aria-expanded={menuOpen}
        aria-label={menuOpen ? "Close navigation" : "Open navigation"} onClick={() => setMenuOpen(!menuOpen)}>
        {menuOpen ? <X size={21} aria-hidden /> : <Menu size={21} aria-hidden />}
      </button>
      <Link className="mobile-brand" href="/" onClick={closeMenu}>ReliefTrack</Link>
      <div className="breadcrumbs" aria-label="Current location">
        <Link href="/" onClick={closeMenu}>Workspace</Link><ChevronRight size={14} aria-hidden /><span>{title}</span>
      </div>
      <span className="demo-label"><FlaskConical size={15} aria-hidden />Simulated data only</span>
    </header>
    <aside id="workspace-sidebar" className={menuOpen ? "sidebar is-open" : "sidebar"}>
      <Link className="brand" href="/" onClick={closeMenu}>
        <span className="brand-icon"><PackageOpen size={22} aria-hidden /></span>
        <span>ReliefTrack<small>Minda, Carmen</small></span>
      </Link>
      <div className="account">
        <span className="avatar" aria-hidden>{initials}</span>
        <div><strong>{fullName}</strong><p>{admin ? "Administrator" : `Staff · ${purok}`}</p></div>
      </div>
      <ModuleNav admin={admin} onNavigate={closeMenu} />
      <div className="sidebar-footer">
        <ActionForm action={signOut} label="Sign out" pendingLabel="Signing out…" />
      </div>
    </aside>
    <main className="workspace">{children}</main>
  </div></ToastProvider>;
}
