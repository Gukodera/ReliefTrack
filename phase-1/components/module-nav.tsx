"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { modules } from "../lib/modules";

export function ModuleNav() {
  const pathname = usePathname();
  return <nav aria-label="ReliefTrack modules">
    {modules.map(module => {
      const href = "/modules/" + module.slug;
      return <Link key={module.slug} href={href} aria-current={pathname === href ? "page" : undefined}>
        {module.label}
      </Link>;
    })}
  </nav>;
}
