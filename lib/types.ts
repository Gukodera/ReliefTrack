export type Profile = { id: string; full_name: string; role: "admin" | "staff"; assigned_purok: string | null };
export const sectors = ["none", "senior", "PWD", "solo parent"] as const;
export type Sector = typeof sectors[number];

export type Household = {
  id: string;
  reference_code: string;
  head_of_household: string;
  purok: string;
  address: string;
  household_size: number;
  sector_tag: Sector;
  created_at: string;
};

export type Operation = {
  id: string;
  name: string;
  operation_date: string;
  source: string;
  items_per_pack: string;
  packs_received: number;
  created_at: string;
};

export type Claim = { id: string; operation_id: string; household_id: string; recorded_by: string; claimed_at: string };
export type Stock = { operation_id: string; distributed: number };
export type Totals = {
  households: number;
  served: number;
  unserved: number;
  packs_received: number;
  packs_distributed_shared: number;
  packs_remaining_shared: number;
};

export type ReportContent = { narrative: string; scope: string | null; totals: Totals };
export type Draft = {
  id: string;
  operation_id: string;
  draft_text: string;
  generated_at: string;
  verified_at: string | null;
};
