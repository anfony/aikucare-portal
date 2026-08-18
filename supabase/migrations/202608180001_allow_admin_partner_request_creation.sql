-- Permite que administradores y partners activos creen solicitudes para un
-- partner activo. La función SECURITY DEFINER evita que las políticas RLS de
-- profiles impidan validar al partner seleccionado.
create or replace function public.can_create_service_request_for_partner(
  target_partner_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1
      from public.profiles as creator
      where creator.id = (select auth.uid())
        and creator.role in ('admin', 'partner')
        and creator.active is distinct from false
    )
    and exists (
      select 1
      from public.profiles as selected_partner
      where selected_partner.id = target_partner_id
        and selected_partner.role = 'partner'
        and selected_partner.active is true
    );
$$;

revoke all
on function public.can_create_service_request_for_partner(uuid)
from public;

grant execute
on function public.can_create_service_request_for_partner(uuid)
to authenticated, service_role;

grant insert on table public.service_requests to authenticated;

-- Sustituye cualquier política INSERT anterior para evitar que una política
-- restrictiva antigua siga exigiendo partner_id = auth.uid().
do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'service_requests'
      and cmd = 'INSERT'
  loop
    execute format(
      'drop policy %I on public.service_requests',
      existing_policy.policyname
    );
  end loop;
end;
$$;

create policy "service_requests_insert_by_admin_or_partner"
on public.service_requests
as permissive
for insert
to authenticated
with check (
  patient_id is null
  and public.can_create_service_request_for_partner(partner_id)
);
