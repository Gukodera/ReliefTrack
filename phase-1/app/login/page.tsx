import { PackageOpen } from "lucide-react";
import { redirect } from "next/navigation";
import { ActionForm } from "../../components/action-form";
import { getSession } from "../../lib/auth";
import { supabaseConfig } from "../../lib/supabase";
import { signIn } from "./actions";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ signedOut?: string }> }) {
  if (await getSession()) redirect("/");
  const configured = Boolean(supabaseConfig());
  const { signedOut } = await searchParams;

  return <main className="login">
    <section className="panel">
      <div className="brand"><span className="brand-icon"><PackageOpen size={22} aria-hidden /></span><span>ReliefTrack<small>Minda, Carmen</small></span></div>
      <h1>Sign in</h1>
      <p>Use the email and password issued for your staff or administrator account.</p>
      {signedOut === "1" && <p className="notice success" role="status">You are signed out.</p>}
      {!configured && <p className="notice" role="status">Sign-in is unavailable until Supabase is configured.</p>}
      <ActionForm action={signIn} label="Sign in" pendingLabel="Signing in…" disabled={!configured}>
        <label>Email address<input name="email" type="email" autoComplete="username" maxLength={254} required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      </ActionForm>
    </section>
  </main>;
}
