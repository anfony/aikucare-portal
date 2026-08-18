-- Fecha elegida para la solicitud. Es independiente de requested_at, que
-- conserva el momento exacto en que el registro fue creado.
alter table public.service_requests
add column if not exists request_date date;

update public.service_requests
set request_date = (requested_at at time zone 'America/Mexico_City')::date
where request_date is null;

alter table public.service_requests
alter column request_date set default (
  (now() at time zone 'America/Mexico_City')::date
),
alter column request_date set not null;

comment on column public.service_requests.request_date is
'Fecha de la solicitud elegida por el usuario; no corresponde a la fecha de creación.';
