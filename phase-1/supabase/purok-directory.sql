begin;

create table if not exists public.puroks (
  name text primary key check (btrim(name) <> '')
);

alter table public.puroks enable row level security;
revoke all on public.puroks from public, anon, authenticated;
grant select, insert on public.puroks to authenticated;

drop policy if exists admin_read_puroks on public.puroks;
create policy admin_read_puroks on public.puroks for select to authenticated
  using ((select relieftrack_private.is_admin()));

drop policy if exists admin_add_puroks on public.puroks;
create policy admin_add_puroks on public.puroks for insert to authenticated
  with check ((select relieftrack_private.is_admin()));

-- Keep existing labels exactly as stored because Staff access compares them as text.
insert into public.puroks (name)
select purok from public.households
union
select assigned_purok from public.profiles where role = 'staff'
on conflict (name) do nothing;

notify pgrst, 'reload schema';
commit;
