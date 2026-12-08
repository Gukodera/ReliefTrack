begin;

drop policy if exists manage_households on public.households;
drop policy if exists admin_read_households on public.households;
drop policy if exists staff_manage_households on public.households;

create policy admin_read_households on public.households for select to authenticated
  using ((select relieftrack_private.is_admin()));

create policy staff_manage_households on public.households for all to authenticated
  using (purok = (select relieftrack_private.staff_purok()))
  with check (purok = (select relieftrack_private.staff_purok()));

commit;
