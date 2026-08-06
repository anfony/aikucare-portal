-- El cliente administrativo del servidor usa el rol service_role.
-- Este permiso no expone los perfiles médicos a usuarios del navegador.
grant usage on schema public to service_role;
grant select on table public.doctor_profiles to service_role;
