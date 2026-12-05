"use client";

export default function AppError({ reset }: { reset: () => void }) {
  return <section className="panel">
    <h1>ReliefTrack is unavailable</h1>
    <p>Could not load the workspace. Try again in a moment.</p>
    <button onClick={reset}>Try again</button>
  </section>;
}
