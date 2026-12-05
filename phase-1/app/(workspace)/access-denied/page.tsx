import Link from "next/link";

export const metadata = { title: "Access denied" };

export default function AccessDenied() {
  return <section className="panel">
    <h1>Administrator access required</h1>
    <p>Your staff account cannot open this page.</p>
    <Link className="text-link" href="/">Return to ReliefTrack</Link>
  </section>;
}
