import { Package } from "lucide-react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { supabaseConfig } from "@/lib/env";
import { LoginForm } from "./form";

export const metadata = { title: "Staff sign-in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ signedOut?: string }> }) {
  if (await getSession()) redirect("/");
  return <main className="login-page">
    <section className="login-card">
      <div className="brand"><span className="brand-symbol"><Package size={21} /></span><span>ReliefTrack</span></div>
      <h1>Staff sign-in</h1>
      <p className="muted">Relief distribution workspace for Minda, Carmen.</p>
      <LoginForm configured={Boolean(supabaseConfig())} signedOut={(await searchParams).signedOut === "1"} />
    </section>
    <p className="login-footer">IT415 academic project · Simulated data only</p>
  </main>;
}
