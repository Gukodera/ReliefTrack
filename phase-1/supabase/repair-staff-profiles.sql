begin;

create or replace function relieftrack_private.create_staff_profile() returns trigger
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

drop trigger if exists create_relieftrack_staff on auth.users;
create trigger create_relieftrack_staff after insert on auth.users
  for each row execute function relieftrack_private.create_staff_profile();

-- Only accounts with complete Staff Management metadata can be backfilled.
insert into public.profiles (id, full_name, role, assigned_purok)
select account.id,
  staff.metadata->>'full_name',
  'staff',
  staff.metadata->>'assigned_purok'
from auth.users account
cross join lateral (select account.raw_app_meta_data->'relieftrack_staff' as metadata) staff
where jsonb_typeof(staff.metadata->'full_name') = 'string'
  and jsonb_typeof(staff.metadata->'assigned_purok') = 'string'
  and btrim(staff.metadata->>'full_name') <> ''
  and btrim(staff.metadata->>'assigned_purok') <> ''
on conflict (id) do nothing;

commit;
