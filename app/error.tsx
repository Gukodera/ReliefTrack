"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="login-page"><section className="login-card">
    <h1>Workspace unavailable</h1>
    <p className="muted">ReliefTrack could not load the requested data. Try again.</p>
    <button className="button primary" onClick={reset}>Try again</button>
  </section></main>;
}
