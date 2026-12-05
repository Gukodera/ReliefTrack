import { notFound } from "next/navigation";
import { modules } from "../../../lib/modules";

type Props = { params: Promise<{ module: string }> };

export function generateStaticParams() {
  return modules.map(item => ({ module: item.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props) {
  const { module } = await params;
  return { title: modules.find(item => item.slug === module)?.label };
}

export default async function ModulePage({ params }: Props) {
  const { module } = await params;
  const item = modules.find(entry => entry.slug === module);
  if (!item) notFound();

  return <section className="panel">
    <p className="phase">Phase 1 · Project scaffolding</p>
    <h1>{item.label}</h1>
    <p>This module is reserved for a later phase.</p>
  </section>;
}
