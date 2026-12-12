export const householdsPath = "/modules/household-registry";
export const operationsPath = "/modules/relief-operations";
export const claimsPath = "/modules/claims";
export const puroksPath = "/admin/puroks";
export const staffPath = "/admin/staff";
export const activityPath = "/admin/activity";

export const duplicateClaimMessage = "Household already served in this operation.";
export const sectors = [
  { value: "none", label: "None" },
  { value: "senior", label: "Senior" },
  { value: "PWD", label: "PWD" },
  { value: "solo parent", label: "Solo parent" }
] as const;

export type HouseholdOption = {
  id: string;
  reference_code: string;
  head_of_household: string;
};

export type Household = HouseholdOption & {
  purok: string;
  address: string;
  household_size: number;
  sector_tag: typeof sectors[number]["value"];
};

export type OperationOption = {
  id: string;
  name: string;
  operation_date: string;
};

export type Operation = OperationOption & {
  source: string;
  items_per_pack: string;
  packs_received: number;
};

export type Claim = {
  id: string;
  operation_id: string;
  household_id: string;
  claimed_at: string;
};

export const formatDate = (value: string) => new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium", timeZone: "Asia/Manila"
}).format(new Date(value));

export const maxPgInteger = 2147483647;
