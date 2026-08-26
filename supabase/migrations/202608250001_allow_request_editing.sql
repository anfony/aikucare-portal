grant update (
  partner_id, request_date, service_type, reason, symptoms, attention_address,
  address_references, latitude, longitude, medical_record_number, patient_name,
  patient_age, patient_phone
)
on table public.service_requests to authenticated;

drop policy if exists "service_requests_update_by_role_and_status"
on public.service_requests;

create policy "service_requests_update_by_role_and_status"
on public.service_requests
as restrictive
for update
to authenticated
using (
  status in ('pendiente', 'asignada')
  and (
    partner_id = (select auth.uid())
    or exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid())
        and profiles.role = 'admin'
        and profiles.active is distinct from false
    )
  )
)
with check (
  status in ('pendiente', 'asignada')
  and (
    partner_id = (select auth.uid())
    or exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid())
        and profiles.role = 'admin'
        and profiles.active is distinct from false
    )
  )
);