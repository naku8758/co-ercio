-- Co-Ercio · migración 0000b · dependencia previa.
-- 0001 crea políticas que llaman a public.is_admin() antes de definir la función.
-- Se crea un stub seguro que 0001 reemplaza más adelante.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $fn$
  select false
$fn$;
