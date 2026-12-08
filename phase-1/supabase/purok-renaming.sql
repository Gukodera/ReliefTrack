begin;

-- Include assignments created before this migration, using their exact saved labels.
insert into public.puroks (name)
select purok from public.households
union
select assigned_purok from public.profiles where assigned_purok is not null and btrim(assigned_purok) <> ''
union
select account.raw_app_meta_data #>> '{relieftrack_staff,assigned_purok}'
from auth.users account
where not exists (select 1 from public.profiles where id = account.id)
  and btrim(account.raw_app_meta_data #>> '{relieftrack_staff,assigned_purok}') <> ''
on conflict (name) do nothing;

alter table public.households drop constraint if exists households_purok_directory_fkey;
alter table public.households add constraint households_purok_directory_fkey
  foreign key (purok) references public.puroks (name) on update cascade;

alter table public.profiles drop constraint if exists profiles_purok_directory_fkey;
alter table public.profiles add constraint profiles_purok_directory_fkey
  foreign key (assigned_purok) references public.puroks (name) on update cascade;

-- A directory-key cascade renames the same purok. A direct household move
-- still goes through the existing claim-history protection.
create or replace function relieftrack_private.guard_household_history() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if old.purok = new.purok then return new; end if;
    if pg_trigger_depth() > 1
       and not exists (select 1 from public.puroks where name = old.purok)
       and exists (select 1 from public.puroks where name = new.purok) then
      return new;
    end if;
  end if;
  if exists (select 1 from public.claims c where c.household_id = old.id) then
    raise sqlstate 'PT409' using message = 'A household with recorded claims cannot be deleted or moved to another purok.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

-- Serialize new report snapshots with renames, so old scope names cannot
-- be saved after a rename while a Gemini request is still in flight.
create or replace function relieftrack_private.lock_report_purok() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform 1 from public.puroks where name = new.draft_text::jsonb->>'scope' for key share;
  if not found then
    raise sqlstate 'PT409' using message = 'The report purok changed. Generate the draft again.';
  end if;
  return new;
end;
$$;

drop trigger if exists lock_report_purok on public.report_drafts;
create trigger lock_report_purok before insert on public.report_drafts
  for each row execute function relieftrack_private.lock_report_purok();

create or replace function public.rename_purok(old_name text, new_name text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not relieftrack_private.is_admin() then raise insufficient_privilege; end if;
  if new_name is null or btrim(new_name) = '' or char_length(btrim(new_name)) > 80 then
    raise invalid_parameter_value;
  end if;
  new_name := btrim(new_name);

  update public.puroks set name = new_name where name = old_name;
  if not found then return false; end if;
  if new_name = old_name then return true; end if;

  update public.report_drafts
    set draft_text = jsonb_set(draft_text::jsonb, '{scope}', to_jsonb(new_name))::text
    where draft_text::jsonb->>'scope' = old_name;
  update auth.users
    set raw_app_meta_data = jsonb_set(raw_app_meta_data, '{relieftrack_staff,assigned_purok}', to_jsonb(new_name))
    where raw_app_meta_data #>> '{relieftrack_staff,assigned_purok}' = old_name;
  return true;
end;
$$;

revoke all on function public.rename_purok(text, text) from public, anon, authenticated;
grant execute on function public.rename_purok(text, text) to authenticated;
notify pgrst, 'reload schema';

commit;
