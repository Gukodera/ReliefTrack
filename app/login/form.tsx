"use client";

import { useActionState } from "react";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { signIn } from "./actions";

export function LoginForm({ configured, signedOut }: { configured: boolean; signedOut: boolean }) {
  const [error, action, pending] = useActionState(signIn, "");
  return <form action={action} className="login-form">
    {!configured && <p className="notice" role="status">Sign-in is unavailable until Supabase is configured.</p>}
    {signedOut && <p className="notice success" role="status">You are signed out.</p>}
    {error && <p className="notice error" role="alert">{error}</p>}
    <label>Email address<input name="email" type="email" autoComplete="username" maxLength={254} required /></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
    <button className="button primary" disabled={!configured || pending}>{pending ? "Signing in…" : "Sign in"}<ArrowRight size={17} /></button>
    <p className="login-note"><LockKeyhole size={14} /> Staff accounts are issued by an administrator.</p>
  </form>;
}
