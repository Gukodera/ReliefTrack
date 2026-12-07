begin;

-- Stock is shared across puroks. Expose totals without exposing claim or household rows.
create or replace function public.dashboard_operation_stock()
returns table (id uuid, name text, operation_date date, packs_received integer, distributed bigint)
language sql stable security definer set search_path = ''
as $$
  select operation.id, operation.name, operation.operation_date,
    operation.packs_received, stock.distributed
  from public.shared_stock() stock
  join public.relief_operations operation on operation.id = stock.operation_id
$$;

revoke all on function public.dashboard_operation_stock() from public, anon, authenticated;
grant execute on function public.dashboard_operation_stock() to authenticated;
notify pgrst, 'reload schema';

commit;
