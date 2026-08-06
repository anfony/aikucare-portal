-- Limita la lectura de solicitudes según el usuario autenticado.
-- Al ser RESTRICTIVE, esta condición se aplica junto con las políticas
-- permisivas existentes y no concede acceso por sí sola.
drop policy if exists "service_requests_select_by_role_scope"
on public.service_requests;

create policy "service_requests_select_by_role_scope"
on public.service_requests
as restrictive
for select
to authenticated
using (
  patient_id = (select auth.uid())
  or partner_id = (select auth.uid())
  or doctor_id = (select auth.uid())
  or exists (
    select 1
    from public.profiles
    where profiles.id = (select auth.uid())
      and profiles.role = 'admin'
  )
);
