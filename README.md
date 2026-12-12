# ReliefTrack

ReliefTrack tracks household registrations, relief operations, claims, pack inventory, and reviewed distribution reports. It is an IT415 project for Davao del Norte State College by Prime Justin A. Borres, Harold Jay Maturan, and Jun Andre Rafinian. The workspace uses simulated data only.

The Vercel deployment builds from `phase-1/`. For the current feature list, database migrations, setup commands, and environment variables, follow the [deployed app README](phase-1/README.md). This file retains the original app setup and the base Supabase schema.

## Local setup

1. Use Node.js 22.11 or later. Run `npm ci`.
2. Create a Supabase project. Under Auth settings, disable new-user signup and anonymous sign-ins. In the SQL Editor, run the schema block below in a fresh project.
3. In Supabase **Authentication → Users**, create and confirm the first administrator account. Add its profile in SQL Editor. Substitute the real Auth user UUID and the administrator's display name in this statement.

   ```sql
   insert into public.profiles (id, full_name, role)
   values ('ADMIN_AUTH_USER_UUID', 'Administrator', 'admin');
   ```
4. Copy `.env.example` to `.env.local` and set these values.

   | Variable | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key, or legacy anon key |
   | `SUPABASE_SECRET_KEY` | Supabase secret key, or legacy service-role key. Used on the server for staff provisioning and saving AI drafts |
   | `GEMINI_API_KEY` | Server-only key for a Google project with access to `gemini-2.5-flash-lite` |

5. Run `npm run dev` and open [the local app](http://localhost:3000). Sign in as Admin and open the account menu to create a staff account. Use the same purok label when creating households and assigning staff.
6. Run `npm run build` for a production build. Run `npm start` to serve that build.

## Vercel and GitHub

Push the source and lockfile to your GitHub repository. Import the repository into Vercel, choose the Next.js preset, and set the four environment variables in the target environments before deploying. Use Vercel's sensitive variables for both server keys. Confirm the deployment uses the intended Supabase project before creating staff accounts.

## What to commit

- Commit the app source, configuration, `package-lock.json`, this README, and `.env.example` with empty values.
- Keep credentials and real environment values in `.env.local` during development and in Vercel's environment settings for deployment. Keep private keys, access tokens, and staff passwords out of source files, documentation, and fixtures.
- Save local database backups under `backups/`, exported reports under `exports/`, and local datasets under `local-data/`. These folders are ignored. Use fictional records only for this project.
- Before committing, run `git status --short --ignored` to review ignored files and `git diff --cached --name-only` to review staged files. Git ignore rules apply to untracked files. If a credential was already pushed, rotate it and remove it from the repository history.

## Workflow and schema limits

- An operation shares stock across all puroks. Staff can read operation details, operation-wide stock totals, and their assigned purok's household and claim rows. Each claim consumes one pack. The database serializes claim writes on the operation to prevent overselling, and the unique constraint rejects duplicate claims even when stock is exhausted.
- Claim history is append-only. A household or operation with claims cannot be deleted, and the household cannot move to another purok. The supplied table and column set does not provide a place for an audited correction entry. A correction table or equivalent schema change requires agreement before that workflow can be implemented.
- Dashboard claim activity uses Philippine time. An active operation has a date of today or later. Percentages compare the current dashboard snapshot with the prior seven-day cutoff when a baseline is available. Historical snapshots are reconstructed from surviving records and current stock quantities, since the schema has no historical inventory ledger.
- Reports contain one purok's household totals and operation-wide stock totals. The server puts the draft narrative, review scope, and frozen totals inside `draft_text` as structured text to preserve the exact column set. An assigned staff member opens the saved draft, reviews it, and confirms verification. Only verified drafts can be exported through the app. Selected operation, purok label, credentials, and household details stay out of the Gemini request.
- Google requires prior Gemini 2.5 model usage for access to Gemini 2.5 Flash-Lite. Confirm your key's access before the demonstration. [Gemini deprecation and access notes](https://ai.google.dev/gemini-api/docs/deprecations)

## Supabase schema

Run the following block once in the Supabase SQL Editor for a fresh project.

```sql
begin;

create schema if not exists relieftrack_private;
revoke all on schema relieftrack_private from public;
grant usage on schema relieftrack_private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (btrim(full_name) <> ''),
  role text not null check (role in ('admin', 'staff')),
  assigned_purok text,
  created_at timestamptz not null default now(),
  check (role = 'admin' or (assigned_purok is not null and btrim(assigned_purok) <> ''))
);

create table public.households (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique check (btrim(reference_code) <> ''),
  head_of_household text not null check (btrim(head_of_household) <> ''),
  purok text not null check (btrim(purok) <> ''),
  address text not null check (btrim(address) <> ''),
  household_size int not null check (household_size > 0),
  sector_tag text not null check (sector_tag in ('senior', 'PWD', 'solo parent', 'none')),
  created_at timestamptz not null default now()
);

create table public.relief_operations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  operation_date date not null,
  source text not null check (btrim(source) <> ''),
  items_per_pack text not null check (btrim(items_per_pack) <> ''),
  packs_received int not null check (packs_received >= 0),
  created_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.claims (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null references public.relief_operations(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  claimed_at timestamptz not null default now(),
  recorded_by uuid not null default auth.uid() references public.profiles(id),
  unique (operation_id, household_id)
);

create table public.report_drafts (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null references public.relief_operations(id) on delete cascade,
  draft_text text not null,
  generated_at timestamptz not null default now(),
  verified_by uuid references public.profiles(id),
  verified_at timestamptz,
  check ((verified_by is null) = (verified_at is null)),
  check (jsonb_typeof(draft_text::jsonb->'scope') is not distinct from 'string'
    and coalesce(draft_text::jsonb->>'scope', '') <> ''
    and jsonb_typeof(draft_text::jsonb->'narrative') is not distinct from 'string'
    and jsonb_typeof(draft_text::jsonb->'totals') is not distinct from 'object')
);

create index households_purok_idx on public.households(purok);
create index claims_household_idx on public.claims(household_id);
create index report_drafts_scope_idx on public.report_drafts ((draft_text::jsonb->>'scope'));
create index report_drafts_operation_idx on public.report_drafts(operation_id);

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.relief_operations enable row level security;
alter table public.claims enable row level security;
alter table public.report_drafts enable row level security;

revoke all on public.profiles, public.households, public.relief_operations,
  public.claims, public.report_drafts from public, anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, delete on public.households, public.relief_operations to authenticated;
grant insert (reference_code, head_of_household, purok, address, household_size, sector_tag),
  update (reference_code, head_of_household, purok, address, household_size, sector_tag) on public.households to authenticated;
grant insert (name, operation_date, source, items_per_pack, packs_received),
  update (name, operation_date, source, items_per_pack, packs_received) on public.relief_operations to authenticated;
grant select on public.claims, public.report_drafts to authenticated;
grant insert (operation_id, household_id) on public.claims to authenticated;
grant delete on public.report_drafts to authenticated;
grant select, insert on public.report_drafts to service_role;

create function relieftrack_private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select p.role = 'admin' from public.profiles p where p.id = auth.uid()), false)
$$;

create function relieftrack_private.staff_purok() returns text
language sql stable security definer set search_path = ''
as $$
  select p.assigned_purok from public.profiles p where p.id = auth.uid() and p.role = 'staff'
$$;

revoke all on function relieftrack_private.is_admin(), relieftrack_private.staff_purok() from public;
grant execute on function relieftrack_private.is_admin(), relieftrack_private.staff_purok() to authenticated;

create policy read_own_profile on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy manage_profiles on public.profiles for all to authenticated
  using ((select relieftrack_private.is_admin())) with check ((select relieftrack_private.is_admin()));

create policy manage_households on public.households for all to authenticated
  using ((select relieftrack_private.is_admin()) or purok = (select relieftrack_private.staff_purok()))
  with check ((select relieftrack_private.is_admin()) or purok = (select relieftrack_private.staff_purok()));

create policy read_shared_operations on public.relief_operations for select to authenticated
  using ((select relieftrack_private.is_admin()) or (select relieftrack_private.staff_purok()) is not null);
create policy manage_operations on public.relief_operations for all to authenticated
  using ((select relieftrack_private.is_admin())) with check ((select relieftrack_private.is_admin()));

create policy read_claims on public.claims for select to authenticated
  using (exists (select 1 from public.households h where h.id = household_id));
create policy record_claim on public.claims for insert to authenticated
  with check (recorded_by = (select auth.uid()) and exists (select 1 from public.households h where h.id = household_id));

create policy read_reports on public.report_drafts for select to authenticated
  using ((select relieftrack_private.is_admin()) or draft_text::jsonb->>'scope' = (select relieftrack_private.staff_purok()));
create policy delete_reports on public.report_drafts for delete to authenticated
  using ((select relieftrack_private.is_admin()));

create function relieftrack_private.create_staff_profile() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare staff jsonb := new.raw_app_meta_data->'relieftrack_staff';
begin
  if staff is not null then
    insert into public.profiles (id, full_name, role, assigned_purok)
    values (new.id, staff->>'full_name', 'staff', staff->>'assigned_purok');
  end if;
  return new;
end;
$$;
create trigger create_relieftrack_staff after insert on auth.users
  for each row execute function relieftrack_private.create_staff_profile();

create function relieftrack_private.guard_claim_insert() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  household_purok text;
  received int;
begin
  select h.purok into household_purok from public.households h where h.id = new.household_id for share;
  if not found or new.recorded_by is distinct from auth.uid()
     or not (relieftrack_private.is_admin() or coalesce(relieftrack_private.staff_purok() = household_purok, false)) then
    raise insufficient_privilege;
  end if;
  select o.packs_received into received from public.relief_operations o where o.id = new.operation_id for update;
  if not found then
    raise sqlstate 'PT409' using message = 'This operation is no longer available.';
  end if;
  if exists (select 1 from public.claims c where c.operation_id = new.operation_id and c.household_id = new.household_id) then
    return new;
  end if;
  if (select count(*) from public.claims c where c.operation_id = new.operation_id) >= received then
    raise sqlstate 'PT409' using message = 'This operation has no packs remaining.';
  end if;
  return new;
end;
$$;
create trigger guard_claim_insert before insert on public.claims
  for each row execute function relieftrack_private.guard_claim_insert();

create function relieftrack_private.guard_claim_history() returns trigger
language plpgsql set search_path = ''
as $$
begin
  raise sqlstate 'PT409' using message = 'Recorded claims are append-only.';
end;
$$;
create trigger guard_claim_history before update or delete on public.claims
  for each row execute function relieftrack_private.guard_claim_history();

create function relieftrack_private.guard_household_history() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and old.purok = new.purok then return new; end if;
  if exists (select 1 from public.claims c where c.household_id = old.id) then
    raise sqlstate 'PT409' using message = 'A household with recorded claims cannot be deleted or moved to another purok.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
create trigger guard_household_history before delete or update of purok on public.households
  for each row execute function relieftrack_private.guard_household_history();

create function relieftrack_private.guard_operation_history() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare distributed bigint;
begin
  select count(*) into distributed from public.claims c where c.operation_id = old.id;
  if tg_op = 'DELETE' then
    if distributed > 0 then
      raise sqlstate 'PT409' using message = 'An operation with recorded claims cannot be deleted.';
    end if;
    return old;
  end if;
  if new.packs_received < distributed then
    raise sqlstate 'PT409' using message = 'Packs received cannot be less than packs already distributed.';
  end if;
  return new;
end;
$$;
create trigger guard_operation_history before delete or update of packs_received on public.relief_operations
  for each row execute function relieftrack_private.guard_operation_history();

create function public.shared_stock() returns table(operation_id uuid, distributed bigint)
language sql stable security definer set search_path = ''
as $$
  select o.id, count(c.id) from public.relief_operations o
  left join public.claims c on c.operation_id = o.id
  where relieftrack_private.is_admin() or relieftrack_private.staff_purok() is not null
  group by o.id
$$;

create function public.report_totals(target uuid, purok_scope text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'households', h.registered,
    'served', h.served,
    'unserved', h.registered - h.served,
    'packs_received', o.packs_received,
    'packs_distributed_shared', s.distributed,
    'packs_remaining_shared', o.packs_received - s.distributed
  )
  from public.relief_operations o
  cross join lateral (
    select count(*) as registered, count(c.id) as served
    from public.households h
    left join public.claims c on c.household_id = h.id and c.operation_id = o.id
    where h.purok = purok_scope
  ) h
  cross join lateral (
    select count(*) as distributed from public.claims c where c.operation_id = o.id
  ) s
  where o.id = target and (relieftrack_private.staff_purok() = purok_scope
    or (relieftrack_private.is_admin() and h.registered > 0))
$$;

create function public.verify_report(target uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.report_drafts
  set verified_by = auth.uid(), verified_at = now()
  where id = target and verified_at is null
    and draft_text::jsonb->>'scope' = relieftrack_private.staff_purok();
  return found;
end;
$$;
revoke all on function public.shared_stock(), public.report_totals(uuid, text),
  public.verify_report(uuid) from public, anon, authenticated;
grant execute on function public.shared_stock(), public.report_totals(uuid, text),
  public.verify_report(uuid) to authenticated;

commit;
```
