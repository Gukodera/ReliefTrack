# ReliefTrack

ReliefTrack is an IT415 project for relief distribution in Minda, Carmen. It helps distribution teams check which households have been served, prevent duplicate claims, and reconcile packs received with packs handed out. The workspace uses simulated data for testing and demonstrations.

## Users

- **Admin** sets up puroks and relief operations, manages Staff access, and reviews records across all puroks. The Admin Household Registry is read-only.
- **Staff** manage households and record claims in their assigned purok. They also review and verify AI report drafts for that purok.

## Six features

| Feature | What it does |
| --- | --- |
| Household Registry | Staff register, edit, and delete eligible household records in their purok. Admins can search and review the full registry. |
| Relief Operation Setup | Admins manage distribution dates, sources, pack contents, and quantities received. |
| Claim Recording | Records one claim per household per operation. PostgreSQL enforces both the duplicate rule and stock availability. |
| Dashboard | Shows claim activity, per-purok household coverage, operation progress, and upcoming distributions. |
| Pack Inventory | Computes received, distributed, and remaining packs for each operation on the dashboard. |
| AI Report | Gemini summarizes aggregate totals. Staff verification unlocks CSV export and the charted print view. |

## Data model

| Table | Role in the workflow |
| --- | --- |
| `profiles` | Links Auth users to the Admin or Staff role, assigned purok, and access status. |
| `households` | Stores registry details and the purok for each household. |
| `relief_operations` | Stores dated distribution operations and the packs received. |
| `claims` | Links a household and operation to the recording user. The unique pair `(operation_id, household_id)` blocks duplicates. |
| `report_drafts` | Stores the generated summary, a snapshot of its aggregate totals, and staff verification. |
| `puroks` | Provides the directory for staff assignments and household locations. |
| `activity_logs` | Records changes across the workspace for Admin review. |

Household and claim access follows the authenticated Staff member’s assigned purok. Pack stock is shared across the operation, with each claim consuming one pack. The [base schema](../README.md#supabase-schema) and the migrations below define the constraints and row-level policies.

## Set up Supabase

1. Open a fresh Supabase project. In the SQL Editor, run the [Master Brief schema](../README.md#supabase-schema) from its `begin;` through `commit;`. It creates the five specified tables, the composite claim constraint, and RLS.
2. Run the SQL below in the same SQL Editor before creating app accounts. Only Admin reads the operation table directly. The Phase 3–5 migrations expose scoped picker, inventory, and report data.

   ```sql
   begin;

   drop policy if exists read_shared_operations on public.relief_operations;
   revoke execute on function public.shared_stock() from authenticated;
   revoke execute on function public.report_totals(uuid, text) from authenticated;

   commit;
   ```
3. In **Authentication → Sign In / Providers**, turn off **Allow new users to sign up** and **Allow anonymous sign-ins**. Leave the Email provider enabled.
4. In **Authentication → Users**, create and confirm the initial Admin account. Copy its Auth user UUID and run the following in SQL Editor, substituting the UUID and display name.

   ```sql
   insert into public.profiles (id, full_name, role)
   values ('ADMIN_AUTH_USER_UUID', 'Administrator', 'admin');
   ```
5. Apply the Phase 3, 4, and 5 database setup below, in that order. Then run [purok-directory.sql](supabase/purok-directory.sql). It creates an Admin-only catalog and imports the exact labels already in household records and Staff profiles. If Staff profiles need repair, run the repair below first so their assignments are included.
6. Sign in as Admin and open **Administration → Purok Directory** to add a purok. In **Staff management**, select it when creating a Staff account. Staff can then register households in their assigned purok.
7. Run [household-registry-access.sql](supabase/household-registry-access.sql) to enable the read-only Admin Household Registry. Admins can search and review households across all puroks. Staff can add, edit, and delete records in their assigned purok, subject to the existing claim-history protections.
8. Run [purok-renaming.sql](supabase/purok-renaming.sql) to enable **Rename** in the Purok Directory. It updates the name on linked household records, Staff assignments, and report scopes in one transaction.
9. Run [staff-account-status.sql](supabase/staff-account-status.sql) before deploying Staff Management with account status controls. **Disable** blocks workspace and purok data access, including from existing sessions. **Re-enable** restores access with the same credentials. Staff records and their recorded work are retained.
10. Run [admin-record-management.sql](supabase/admin-record-management.sql) after the purok renaming migration. Admins can update staff names and assignments and delete unused puroks or staff logins. Use **Disable** for staff with recorded work so that history stays linked to the account.
11. Run [activity-log-and-cache.sql](supabase/activity-log-and-cache.sql) after the earlier migrations. **Administration → Activity Log** shows changes from the point the migration is applied, including staff status changes, claims recorded, and reports generated or verified. Database events without an attributed app user appear as **System**.

Admin purok and operation lists use a two-minute server cache when the provisioning client is configured. In-app writes invalidate those lists immediately. Account authorization, household and claim reads, reports, and the Activity Log use live data.

If Staff Management creates a login but sign-in asks for a ReliefTrack profile, run [repair-staff-profiles.sql](supabase/repair-staff-profiles.sql) in the SQL Editor for the Supabase project used by the app. It restores automatic profile creation and fills missing profiles for accounts with a name and purok already recorded by Staff Management. The staff member can then retry with the same email and password.

## Phase 3 claim recording

Run the SQL below once in the project that has the Phase 2 schema, before starting the Phase 3 app. It exposes only the operation ID, name, and date to signed-in ReliefTrack accounts. Staff still cannot read the operation table directly or open its setup screen. Claims still use household RLS and the existing unique constraint on `(operation_id, household_id)`.

```sql
begin;

create or replace function public.claim_operation_options()
returns table (id uuid, name text, operation_date date)
language sql stable security definer set search_path = ''
as $$
  select operation.id, operation.name, operation.operation_date
  from public.relief_operations operation
  where (select relieftrack_private.is_admin())
    or (select relieftrack_private.staff_purok()) is not null
$$;

revoke all on function public.claim_operation_options() from public, anon, authenticated;
grant execute on function public.claim_operation_options() to authenticated;
notify pgrst, 'reload schema';

commit;
```

Use fictional records for testing. For example, register a fictional household with reference `SIM-001`, create two simulated operations as Admin, and record one claim in each operation as Staff. Select the first pair a second time to check the duplicate message. Delete unclaimed records to check deletion. A household or operation with a recorded claim retains its claim history and the database rejects deletion.

## Phase 4 dashboard and pack inventory

After completing the Phase 3 setup, run [phase-4-dashboard.sql](supabase/phase-4-dashboard.sql) in the SQL Editor of the Supabase project used by the deployment. This adds a dashboard read function for shared stock totals using the existing stock calculation. Household and claim details continue to use row-level security.

The dashboard uses Philippine time and selects the latest operation dated today or earlier. When only future operations exist, it shows the earliest upcoming operation. Coverage counts claims for the selected operation and respects the user's assigned purok. Inventory uses all claims for each operation because packs are shared among puroks. Each claim distributes one pack.

## Phase 5 AI Report

Phase 5 originally targeted Gemini 2.5 Flash-Lite. Google restricts access to the 2.5 models to users who previously used them, so ReliefTrack now uses Gemini 3.5 Flash-Lite. [Google’s model access note](https://aistudio.google.com/docs/models/gemini-2.5-flash-lite)

1. Run [phase-5-reports.sql](supabase/phase-5-reports.sql) in the Supabase project used by the app. It enables the existing scoped totals and staff verification functions.
2. Set the server variables `GEMINI_API_KEY` and `SUPABASE_SECRET_KEY` in the deployment environment or in the ignored local `.env.local` file. The Gemini key must have access to `gemini-3.5-flash-lite`.
3. In **AI Report**, choose an operation and generate a draft. Staff report on their assigned purok. An Admin can generate a draft for a selected purok for that purok’s staff to review.
4. After an assigned Staff member clicks **Mark verified**, use **Export CSV** for the verified text and chart data or **Print / Save PDF** for the verified text and rendered charts.

The summary uses a saved snapshot of purok household totals and operation-wide pack totals. The Gemini request contains only counts. Operation and purok labels stay in ReliefTrack. The route accepts narrative sentences only when they exactly match the database totals.

## Run locally

Use Node.js 22.11 or newer in the 22.x release line. From the repository root:

```sh
cd phase-1
npm ci
npm run dev
```

Open [the local app](http://localhost:3000). Run `npm run build` to verify the production build and `npm start` to serve it.

## Environment variables

Copy `.env.example` to the Git-ignored `.env.local` and set its values. Use a test project and fictional households.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key or publishable key |
| `SUPABASE_SECRET_KEY` | Server-only Supabase secret or legacy service-role key for staff provisioning, report storage, and the Admin cache |
| `GEMINI_API_KEY` | Server-only key with access to Gemini 3.5 Flash-Lite for report generation |

## Vercel

Use `phase-1` as the Root Directory in the Vercel project and configure the environment variables above for the target environment. Keep `SUPABASE_SECRET_KEY` and `GEMINI_API_KEY` in Vercel's sensitive environment settings. [ReliefTrack](https://relieftrack-phase-1.vercel.app)
