"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, CalendarDays, ClipboardCheck, LayoutGrid, Sparkles, UserCog, UsersRound } from "lucide-react";
import { modules } from "../lib/modules";

const moduleIcons = {
  dashboard: LayoutGrid,
  "household-registry": UsersRound,
  "relief-operations": CalendarDays,
  claims: ClipboardCheck,
  "pack-inventory": Boxes,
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
      <Link href="/admin/staff" aria-current={pathname === "/admin/staff" ? "page" : undefined} onClick={onNavigate}>
        <UserCog size={18} aria-hidden />Staff management
      </Link>
    </>}
  </nav>;
}
