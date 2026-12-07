import { ArrowUpRight, CalendarDays, ClipboardCheck, UsersRound } from "lucide-react";
import Link from "next/link";
import { requireSession } from "../../lib/auth";
import { claimsPath, householdsPath, operationsPath } from "../../lib/records";

const shortcuts = [
  { title: "Household Registry", description: "Register households and manage beneficiary records.", href: householdsPath, icon: UsersRound },
  { title: "Relief Operation Setup", description: "Set up distribution schedules and pack quantities.", href: operationsPath, icon: CalendarDays },
  { title: "Claim & Duplicate Check", description: "Record a claim and check whether a household has been served.", href: claimsPath, icon: ClipboardCheck }
];

export default async function Home() {
  const { profile } = await requireSession();
  const links = shortcuts.filter(item => item.href !== operationsPath || profile.role === "admin");

  return <div className="content-stack">
    <section className="welcome">
      <p className="welcome-context">{profile.assigned_purok ?? "Minda, Carmen"}</p>
      <h1>Relief distribution workspace</h1>
      <p>Manage household records and relief claims in one place.</p>
    </section>
    <section className="quick-access">
      <h2>Quick access</h2>
      <div className="shortcut-grid">
        {links.map(({ title, description, href, icon: Icon }) => <Link href={href} key={href} className="shortcut">
          <span className="shortcut-icon"><Icon size={21} aria-hidden /></span>
          <span className="shortcut-copy"><strong>{title}</strong><span>{description}</span></span>
          <ArrowUpRight className="shortcut-arrow" size={17} aria-hidden />
        </Link>)}
      </div>
    </section>
  </div>;
}
