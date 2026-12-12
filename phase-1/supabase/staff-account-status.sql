begin;

alter table public.profiles
  add column if not exists disabled_at timestamptz;

create or replace function relieftrack_private.staff_purok() returns text
language sql stable security definer set search_path = ''
as $$
  select assigned_purok
  from public.profiles
  where id = auth.uid() and role = 'staff' and disabled_at is null;
$$;

notify pgrst, 'reload schema';
commit;
