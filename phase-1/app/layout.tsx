import type { Metadata } from "next";
import Link from "next/link";
import { ModuleNav } from "../components/module-nav";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ReliefTrack", template: "%s | ReliefTrack" },
  description: "Phase 1 scaffold for the ReliefTrack barangay distribution workspace."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en">
    <body>
      <div className="shell">
        <aside className="sidebar">
          <Link className="brand" href="/">ReliefTrack</Link>
          <ModuleNav />
        </aside>
        <main className="workspace">{children}</main>
      </div>
    </body>
  </html>;
}
