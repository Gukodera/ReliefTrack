begin;

-- report_totals enforces the staff assignment or an administrator-selected purok.
-- verify_report updates only drafts in the current staff member's assigned purok.
revoke all on function public.report_totals(uuid, text), public.verify_report(uuid) from public, anon;
grant execute on function public.report_totals(uuid, text), public.verify_report(uuid) to authenticated;
grant select, insert on public.report_drafts to service_role;
notify pgrst, 'reload schema';

commit;
