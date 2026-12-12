import "server-only";
import type { Claim, Household, HouseholdOption, Operation, OperationOption } from "./records";
import { unstable_cache } from "next/cache";
import { createProvisioningClient, requireAdmin, type requireSession } from "./auth";
import type { DashboardHousehold, OperationStock } from "./dashboard";

type DB = Awaited<ReturnType<typeof requireSession>>["db"];
type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

async function readAll<T>(query: (first: number, last: number) => Page<T>) {
  const rows: T[] = [];
  const pageSize = 500;

  for (let first = 0; ; first += pageSize) {
    const { data, error } = await query(first, first + pageSize - 1);
    if (error || !data) return null;
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

export async function listHouseholds(db: DB) {
  const rows = await readAll<Household>((first, last) => db.from("households")
    .select("id, reference_code, head_of_household, purok, address, household_size, sector_tag")
    .order("id").range(first, last));
  return rows?.sort((a, b) => a.reference_code.localeCompare(b.reference_code)) ?? null;
}

async function listOperations(db: DB) {
  const rows = await readAll<Operation>((first, last) => db.from("relief_operations")
    .select("id, name, operation_date, source, items_per_pack, packs_received").order("id").range(first, last));
  return rows?.sort((a, b) => b.operation_date.localeCompare(a.operation_date) || a.name.localeCompare(b.name)) ?? null;
}

export async function loadClaimData(db: DB) {
  const [households, operations, claims] = await Promise.all([
    readAll<HouseholdOption>((first, last) => db.from("households")
      .select("id, reference_code, head_of_household").order("id").range(first, last)),
    listOperationOptions(db),
    listClaims(db)
  ]);

  if (!households || !operations || !claims) return null;
  return {
    households: households.sort((a, b) => a.reference_code.localeCompare(b.reference_code)),
    operations: operations.sort((a, b) => b.operation_date.localeCompare(a.operation_date) || a.name.localeCompare(b.name)),
    claims
  };
}

export function listOperationOptions(db: DB) {
  return readAll<OperationOption>((first, last) => db.rpc("claim_operation_options", {}, { get: true }).order("id").range(first, last));
}

export async function listPuroks(db: DB) {
  const rows = await readAll<{ purok: string }>((first, last) =>
    db.from("households").select("purok").order("id").range(first, last));
  return rows ? [...new Set(rows.map(row => row.purok))].sort((a, b) => a.localeCompare(b, "en-PH")) : null;
}

async function listPurokDirectory(db: DB) {
  const rows = await readAll<{ name: string }>((first, last) =>
    db.from("puroks").select("name").order("name").range(first, last));
  return rows?.map(row => row.name).sort((a, b) => a.localeCompare(b, "en-PH")) ?? null;
}

export const operationsCacheTag = "relieftrack-admin-operations";
export const puroksCacheTag = "relieftrack-admin-puroks";

function cacheAdminList<T>(read: (db: DB) => Promise<T | null>, tag: string) {
  const cached = unstable_cache(async (projectUrl: string) => {
    const db = createProvisioningClient();
    if (!db || !projectUrl) throw new Error("Shared cache is unavailable.");
    const records = await read(db);
    if (records === null) throw new Error("The cached query failed.");
    return records;
  }, [tag], { tags: [tag], revalidate: 120 });

  return async () => {
    const { db } = await requireAdmin();
    try {
      return await cached(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
    } catch {
      // Use the same Admin session when the service key or cache is unavailable.
      return read(db);
    }
  };
}

export const listAdminOperations = cacheAdminList(listOperations, operationsCacheTag);
export const listAdminPuroks = cacheAdminList(listPurokDirectory, puroksCacheTag);

export async function listStaffAssignments(db: DB) {
  const rows = await readAll<{ id: string; full_name: string; assigned_purok: string; disabled_at: string | null }>((first, last) =>
    db.from("profiles").select("id, full_name, assigned_purok, disabled_at").eq("role", "staff")
      .order("id").range(first, last));
  return rows?.sort((a, b) => a.full_name.localeCompare(b.full_name, "en-PH")) ?? null;
}

async function listClaims(db: DB) {
  const claims = await readAll<Claim>((first, last) => db.from("claims")
    .select("id, operation_id, household_id, claimed_at").order("id").range(first, last));
  return claims?.sort((a, b) => b.claimed_at.localeCompare(a.claimed_at)) ?? null;
}

export async function loadDashboardData(db: DB) {
  const [households, stock, claims] = await Promise.all([
    readAll<DashboardHousehold>((first, last) => db.from("households")
      .select("id, reference_code, purok").order("id").range(first, last)),
    readAll<OperationStock>((first, last) =>
      db.rpc("dashboard_operation_stock", {}, { get: true }).order("id").range(first, last)),
    listClaims(db)
  ]);
  const operations = stock ?? await listOperationOptions(db);
  if (!households || !operations || !claims) return null;
  return { households, operations, claims, stock };
}
