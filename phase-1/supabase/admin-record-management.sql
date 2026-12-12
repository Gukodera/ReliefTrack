begin;

create or replace function public.update_staff_details(target uuid, staff_name text, purok_name text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not relieftrack_private.is_admin() then raise insufficient_privilege; end if;
  if staff_name is null or btrim(staff_name) = '' or char_length(btrim(staff_name)) > 160 then
    raise invalid_parameter_value;
  end if;

  perform 1 from public.puroks where name = purok_name for key share;
  if not found then raise sqlstate 'PT409' using message = 'Select an existing purok.'; end if;

  update public.profiles set full_name = btrim(staff_name), assigned_purok = purok_name
  where id = target and role = 'staff';
  if not found then return false; end if;

  update auth.users
    set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object(
      'relieftrack_staff', jsonb_build_object('full_name', btrim(staff_name), 'assigned_purok', purok_name)
    )
    where id = target;
  return true;
end;
$$;

create or replace function public.delete_unused_purok(target_name text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not relieftrack_private.is_admin() then raise insufficient_privilege; end if;
  perform 1 from public.puroks where name = target_name for update;
  if not found then return false; end if;

  if exists (select 1 from public.report_drafts where draft_text::jsonb->>'scope' = target_name)
    or exists (
      select 1 from auth.users account where account.raw_app_meta_data #>> '{relieftrack_staff,assigned_purok}' = target_name
        and not exists (select 1 from public.profiles where id = account.id)
    ) then
    raise sqlstate 'PT409' using message = 'This purok is linked to report history or a pending staff profile.';
  end if;

  -- The directory foreign keys protect households and staff assignments.
  delete from public.puroks where name = target_name;
  return true;
end;
$$;

revoke all on function public.update_staff_details(uuid, text, text), public.delete_unused_purok(text)
  from public, anon, authenticated;
grant execute on function public.update_staff_details(uuid, text, text), public.delete_unused_purok(text)
  to authenticated;
notify pgrst, 'reload schema';

commit;
