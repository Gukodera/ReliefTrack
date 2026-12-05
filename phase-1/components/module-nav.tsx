"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { modules } from "../lib/modules";

export function ModuleNav({ admin }: { admin: boolean }) {
  const pathname = usePathname();
  const links: { href: string; label: string }[] = modules.filter(module => admin || module.slug !== "relief-operations")
    .map(module => ({ href: "/modules/" + module.slug, label: module.label }));
  if (admin) links.push({ href: "/admin/staff", label: "Staff management" });

  return <nav aria-label="ReliefTrack modules">
    {links.map(({ href, label }) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
      {label}
    </Link>)}
  </nav>;
}
