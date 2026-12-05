import { notFound } from "next/navigation";
import { requireAdmin, requireSession } from "../../../../lib/auth";
import { modules } from "../../../../lib/modules";

type Props = { params: Promise<{ module: string }> };

export async function generateMetadata({ params }: Props) {
  const { module } = await params;
  return { title: modules.find(item => item.slug === module)?.label };
}

export default async function ModulePage({ params }: Props) {
  const { module } = await params;
  const item = modules.find(entry => entry.slug === module);
  if (!item) notFound();

  const session = item.slug === "relief-operations" ? await requireAdmin() : await requireSession();
  if (item.slug !== "household-registry") return <section className="panel">
    <h1>{item.label}</h1>
    <p>This module is reserved for a later phase.</p>
  </section>;

  const { data, error } = await session.db.from("households")
    .select("id, reference_code, head_of_household, purok").order("reference_code");
  if (error) return <section className="panel">
    <h1>{item.label}</h1>
    <p className="notice error" role="alert">The household registry could not be loaded.</p>
  </section>;

  return <section className="panel">
    <h1>{item.label}</h1>
    <p>{session.profile.role === "admin" ? "All puroks" : session.profile.assigned_purok}</p>
    {data.length === 0 ? <p>No registered households in your scope.</p> :
      <div className="table-scroll"><table>
        <thead><tr><th scope="col">Reference</th><th scope="col">Head of household</th><th scope="col">Purok</th></tr></thead>
        <tbody>{data.map(household => <tr key={household.id}>
          <td>{household.reference_code}</td><td>{household.head_of_household}</td><td>{household.purok}</td>
        </tr>)}</tbody>
      </table></div>}
  </section>;
}
