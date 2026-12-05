import { loadWorkspace } from "@/lib/data";
import { Workspace } from './workspace';
import { sections } from '@/lib/navigation';

export default async function Home({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const section = sections.find(item => item.id === view)?.id ?? "dashboard";
  const data = await loadWorkspace(section === "reports");
  return <Workspace key={section} section={section} data={data} now={new Date().toISOString()} />;
}
