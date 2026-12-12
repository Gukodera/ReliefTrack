begin;

-- Only the server-side client needs shared reads for the Admin cache.
grant select on public.puroks, public.relief_operations to service_role;

create table if not exists public.activity_logs (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default clock_timestamp(),
  actor_id uuid,
  actor_name text not null,
  entity text not null check (entity in ('puroks', 'staff', 'households', 'operations', 'claims', 'reports')),
  action text not null check (action in ('Created', 'Updated', 'Renamed', 'Deleted', 'Recorded', 'Generated', 'Verified', 'Disabled', 'Re-enabled')),
  subject text not null
);

create index if not exists activity_logs_entity_id_idx on public.activity_logs (entity, id desc);
alter table public.activity_logs enable row level security;
revoke all on public.activity_logs from public, anon, authenticated;
grant select on public.activity_logs to authenticated;

drop policy if exists admin_read_activity on public.activity_logs;
create policy admin_read_activity on public.activity_logs for select to authenticated
  using ((select relieftrack_private.is_admin()));

create or replace function relieftrack_private.record_activity() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  record_data jsonb;
  category text;
  activity text;
  label text;
  actor uuid := auth.uid();
  actor_hint text;
  actor_label text;
begin
  record_data := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  activity := case tg_op when 'INSERT' then 'Created' when 'DELETE' then 'Deleted' else 'Updated' end;

  if tg_op = 'UPDATE' and to_jsonb(old) = record_data then return new; end if;

  case tg_table_name
    when 'puroks' then
      category := 'puroks';
      label := record_data->>'name';
      if tg_op = 'UPDATE' then
        activity := 'Renamed';
        label := (to_jsonb(old)->>'name') || ' → ' || label;
      end if;
    when 'profiles' then
      if record_data->>'role' <> 'staff' then return null; end if;
      -- The directory rename already records one event for its cascades.
      if tg_op = 'UPDATE' and old.assigned_purok is distinct from new.assigned_purok
        and old.assigned_purok is not null
        and not exists (select 1 from public.puroks where name = old.assigned_purok) then return null; end if;
      category := 'staff';
      label := record_data->>'full_name';
      if tg_op = 'UPDATE' and old.disabled_at is distinct from new.disabled_at then
        activity := case when new.disabled_at is null then 'Re-enabled' else 'Disabled' end;
      elsif tg_op = 'INSERT' and actor is null then
        select raw_app_meta_data->>'relieftrack_created_by' into actor_hint
        from auth.users where id = new.id;
      end if;
    when 'households' then
      if tg_op = 'UPDATE' and old.purok is distinct from new.purok
        and not exists (select 1 from public.puroks where name = old.purok) then return null; end if;
      category := 'households';
      label := record_data->>'reference_code';
    when 'relief_operations' then
      category := 'operations';
      label := record_data->>'name';
    when 'claims' then
      category := 'claims';
      activity := 'Recorded';
      select reference_code into label from public.households where id = new.household_id;
      actor := coalesce(actor, new.recorded_by);
    when 'report_drafts' then
      category := 'reports';
      label := 'Distribution report · ' || ((record_data->>'draft_text')::jsonb->>'scope');
      if tg_op = 'INSERT' then
        activity := 'Generated';
        actor_hint := (new.draft_text::jsonb)->>'generated_by';
      elsif tg_op = 'UPDATE' then
        if old.verified_at is not null or new.verified_at is null then return null; end if;
        activity := 'Verified';
        actor := coalesce(actor, new.verified_by);
      end if;
    else return null;
  end case;

  if actor is null and actor_hint ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
    actor := actor_hint::uuid;
  end if;
  select full_name into actor_label from public.profiles where id = actor;
  insert into public.activity_logs (actor_id, actor_name, entity, action, subject)
  values (actor, coalesce(actor_label, 'System'), category, activity, coalesce(label, 'Record'));
  return null;
end;
$$;

revoke all on function relieftrack_private.record_activity() from public, anon, authenticated;

drop trigger if exists audit_puroks on public.puroks;
create trigger audit_puroks after insert or update or delete on public.puroks
  for each row execute function relieftrack_private.record_activity();
drop trigger if exists audit_staff on public.profiles;
create trigger audit_staff after insert or update or delete on public.profiles
  for each row execute function relieftrack_private.record_activity();
drop trigger if exists audit_households on public.households;
create trigger audit_households after insert or update or delete on public.households
  for each row execute function relieftrack_private.record_activity();
drop trigger if exists audit_operations on public.relief_operations;
create trigger audit_operations after insert or update or delete on public.relief_operations
  for each row execute function relieftrack_private.record_activity();
drop trigger if exists audit_claims on public.claims;
create trigger audit_claims after insert on public.claims
  for each row execute function relieftrack_private.record_activity();
drop trigger if exists audit_reports on public.report_drafts;
create trigger audit_reports after insert or update of verified_at or delete on public.report_drafts
  for each row execute function relieftrack_private.record_activity();

notify pgrst, 'reload schema';
commit;
