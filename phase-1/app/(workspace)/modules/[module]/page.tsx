import { notFound, redirect } from "next/navigation";
import { ClaimRecording } from "../../../../components/claim-recording";
import { HouseholdRegistry } from "../../../../components/household-registry";
import { OperationSetup } from "../../../../components/operation-setup";
import { ReportWorkspace } from "../../../../components/report-workspace";
import type { RecordView } from "../../../../components/records-workspace";
import { requireAdmin, requireSession } from "../../../../lib/auth";
import { modules } from "../../../../lib/modules";
import { listHouseholds, listOperations, loadClaimData } from "../../../../lib/record-data";

type Props = {
  params: Promise<{ module: string }>;
  searchParams: Promise<RecordView & { draft?: string; print?: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { module } = await params;
  return { title: modules.find(item => item.slug === module)?.label };
}

export default async function ModulePage({ params, searchParams }: Props) {
  const { module } = await params;
  if (module === "pack-inventory") redirect("/#pack-inventory");
  const item = modules.find(entry => entry.slug === module);
  if (!item) notFound();

  const session = module === "relief-operations" ? await requireAdmin() : await requireSession();
  const view = await searchParams;

  switch (module) {
    case "dashboard": redirect("/");
    case "household-registry": {
      const rows = await listHouseholds(session.db);
      if (rows) return <HouseholdRegistry rows={rows} purok={session.profile.role === "staff" ? session.profile.assigned_purok : null}
        view={view} />;
      break;
    }
    case "relief-operations": {
      const rows = await listOperations(session.db);
      if (rows) return <OperationSetup rows={rows} view={view} />;
      break;
    }
    case "claims": {
      const data = await loadClaimData(session.db);
      if (data) return <ClaimRecording {...data} view={view} />;
      break;
    }
    case "ai-report": return <ReportWorkspace session={session} draftId={view.draft} print={view.print === "1"} />;
  }

  return <section className="panel">
    <h1>{item.label}</h1>
    <p className="notice error" role="alert">The records could not be loaded. Reload the page to try again.</p>
  </section>;
}
