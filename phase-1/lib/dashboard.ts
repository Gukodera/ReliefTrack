import { dateKey, shiftDay } from "./calendar";
import type { Claim, Household, OperationOption } from "./records";

export type DashboardHousehold = Pick<Household, "id" | "reference_code" | "purok">;
export type OperationStock = OperationOption & { packs_received: number; distributed: number };

export function summarizeDashboard(
  households: DashboardHousehold[], operations: OperationOption[], claims: Claim[], today: string
) {
  const scheduled = operations.toSorted((a, b) =>
    b.operation_date.localeCompare(a.operation_date) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  const current = scheduled.find(operation => operation.operation_date <= today) ??
    scheduled.find(operation => operation.operation_date === scheduled.at(-1)?.operation_date);

  const registered = new Map(households.map(household => [household.id, household]));
  const puroks = new Map<string, { purok: string; registered: number; served: number; claims: number }>();
  const served = new Set<string>();
  const days = new Map(Array.from({ length: 7 }, (_, index) => [shiftDay(today, index - 6), 0]));

  for (const household of households) {
    const group = puroks.get(household.purok);
    if (group) group.registered++;
    else puroks.set(household.purok, { purok: household.purok, registered: 1, served: 0, claims: 0 });
  }

  for (const claim of claims) {
    const day = dateKey(new Date(claim.claimed_at));
    const total = days.get(day);
    if (total !== undefined) days.set(day, total + 1);

    const household = registered.get(claim.household_id);
    const group = household && puroks.get(household.purok);
    if (!group) continue;
    group.claims++;
    if (claim.operation_id === current?.id && !served.has(claim.household_id)) {
      served.add(claim.household_id);
      group.served++;
    }
  }

  return {
    current,
    scheduled,
    registered,
    served: served.size,
    days: [...days].map(([date, count]) => ({ date, count })),
    puroks: [...puroks.values()].sort((a, b) => a.purok.localeCompare(b.purok, "en-PH")),
  };
}
