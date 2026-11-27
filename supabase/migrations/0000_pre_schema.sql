-- Co-Ercio · migración 0000 · dependencia previa.
-- La migración 0001 define is_admin_email() antes de crear public.admins.
-- Postgres valida el cuerpo de la función al crearla, así que la tabla debe existir antes.
-- Esta migración solo crea la estructura mínima; 0001 la completa y aplica RLS.

create table if not exists public.admins (
  email text primary key,
  pin_hash text,
  failed_attempts int not null default 0,
  locked_until timestamptz
);
