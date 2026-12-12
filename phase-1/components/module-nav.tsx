"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, CalendarDays, ClipboardCheck, LayoutGrid, MapPin, Sparkles, UserCog, UsersRound } from "lucide-react";
import { modules } from "../lib/modules";
import { activityPath, puroksPath, staffPath } from "../lib/records";

const moduleIcons = {
  dashboard: LayoutGrid,
  "household-registry": UsersRound,
  "relief-operations": CalendarDays,
  claims: ClipboardCheck,
  "ai-report": Sparkles
};

export function ModuleNav({ admin, onNavigate }: { admin: boolean; onNavigate: () => void }) {
  const pathname = usePathname();

  return <nav className="module-nav" aria-label="ReliefTrack modules">
    <p className="nav-label">Modules</p>
    {modules.filter(module => admin || module.slug !== "relief-operations").map(({ slug, label }) => {
      const Icon = moduleIcons[slug];
      const href = slug === "dashboard" ? "/" : "/modules/" + slug;
      const active = pathname === href || (slug === "dashboard" && pathname === "/modules/dashboard");
      return <Link key={slug} href={href} aria-current={active ? "page" : undefined} onClick={onNavigate}>
        <Icon size={18} aria-hidden />{label}
      </Link>;
    })}
    {admin && <>
      <p className="nav-label nav-label-admin">Administration</p>
      <Link href={puroksPath} aria-current={pathname === puroksPath ? "page" : undefined} onClick={onNavigate}>
        <MapPin size={18} aria-hidden />Purok Directory
      </Link>
      <Link href={staffPath} aria-current={pathname === staffPath ? "page" : undefined} onClick={onNavigate}>
        <UserCog size={18} aria-hidden />Staff management
      </Link>
      <Link href={activityPath} aria-current={pathname === activityPath ? "page" : undefined} onClick={onNavigate}>
        <Activity size={18} aria-hidden />Activity Log
      </Link>
    </>}
  </nav>;
}
