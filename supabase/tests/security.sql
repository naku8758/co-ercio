-- Co-Ercio · verificación de seguridad (NO es una migración).
--
-- Cómo ejecutarlo en Supabase SQL Editor:
--   1. Ejecuta primero 0001_initial_schema.sql y 0002_search_stats.sql.
--   2. Pega este archivo completo y ejecútalo con el rol postgres.
--   3. Todo ocurre dentro de una transacción y termina con ROLLBACK: no modifica datos reales.
--   4. Revisa el panel de "Mensajes": cada prueba debe imprimir OK. Si sale FALLÓ, revisa las RLS.
--
-- Resultado esperado: una serie de NOTICE "OK: ..." y cero excepciones FALLÓ.

begin;

-- —— Preparación (rol postgres) —————————————————————————————————
do $t$
declare
  v_a uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
  v_b uuid := 'aaaaaaaa-0000-0000-0000-000000000002';
  v_admin uuid := 'aaaaaaaa-0000-0000-0000-000000000003';
  v_product uuid := 'aaaaaaaa-0000-0000-0000-000000000004';
  v_admin_ok uuid := 'aaaaaaaa-0000-0000-0000-000000000006';
begin
  insert into auth.users (id, email, aud, role)
  values (v_a, 'cliente-a@prueba.test', 'authenticated', 'authenticated'),
         (v_b, 'cliente-b@prueba.test', 'authenticated', 'authenticated'),
         (v_admin, 'admin-prueba@prueba.test', 'authenticated', 'authenticated'),
         (v_admin_ok, 'admin-ok@prueba.test', 'authenticated', 'authenticated')
  on conflict (id) do nothing;

  insert into public.profiles (id, email, name)
  values (v_a, 'cliente-a@prueba.test', 'Cliente A'),
         (v_b, 'cliente-b@prueba.test', 'Cliente B'),
         (v_admin, 'admin-prueba@prueba.test', 'Admin prueba'),
         (v_admin_ok, 'admin-ok@prueba.test', 'Admin válido')
  on conflict (id) do nothing;

  insert into public.products (id, slug, name, price, category, description, active)
  values (v_product, 'producto-prueba-rls', 'Producto prueba RLS', 10000, 'Prueba', 'Descripción de prueba', true)
  on conflict (id) do nothing;

  insert into public.favorites (user_id, product_id)
  values (v_a, v_product), (v_b, v_product)
  on conflict do nothing;

  insert into public.inquiries (id, user_id, name, contact, message)
  values ('aaaaaaaa-0000-0000-0000-000000000005', v_b, 'Cliente B', '3001112233', 'Mensaje privado de prueba')
  on conflict (id) do nothing;

  insert into public.admins (email, pin_hash, failed_attempts, locked_until)
  values
    ('admin-prueba@prueba.test', extensions.crypt('pin-de-prueba-1234', extensions.gen_salt('bf', 4)), 0, null),
    ('admin-ok@prueba.test', extensions.crypt('pin-valido-1234', extensions.gen_salt('bf', 4)), 0, null)
  on conflict (email) do update
    set pin_hash = excluded.pin_hash, failed_attempts = 0, locked_until = null;
end
$t$;

-- —— Pruebas como anónimo ————————————————————————————————————
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
set local request.jwt.claim.sub = '';
set local request.jwt.claim.email = '';

do $t$
declare v_blocked boolean := false;
begin
  begin
    insert into public.products (slug, name, description, category)
    values ('anon-no-puede', 'Producto anónimo', 'Prueba', 'Prueba');
  exception when others then
    if sqlstate in ('42501', '23514') then v_blocked := true; else raise; end if;
  end;
  if not v_blocked then raise exception 'FALLÓ: anon pudo insertar productos'; end if;
  raise notice 'OK: anon no puede insertar productos';
end
$t$;

do $t$
begin
  begin
    update public.products set name = 'Hackeado por anon' where slug = 'producto-prueba-rls';
    if found then raise exception 'FALLÓ: anon pudo actualizar productos'; end if;
  exception when others then
    if sqlstate <> '42501' then raise; end if;  -- permiso denegado también es éxito
  end;
  begin
    delete from public.products where slug = 'producto-prueba-rls';
    if found then raise exception 'FALLÓ: anon pudo borrar productos'; end if;
  exception when others then
    if sqlstate <> '42501' then raise; end if;
  end;
  raise notice 'OK: anon no puede actualizar ni borrar productos';
end
$t$;

do $t$
declare v_blocked boolean := false;
begin
  begin
    insert into public.site_settings (id, name) values (1, 'Hackeado');
  exception when others then
    if sqlstate = '42501' then v_blocked := true; else raise; end if;
  end;
  if not v_blocked then raise exception 'FALLÓ: anon pudo insertar en site_settings'; end if;
  raise notice 'OK: anon no puede insertar en site_settings';
end
$t$;

do $t$
begin
  begin
    update public.site_settings set name = 'Hackeado' where id = 1;
    if found then raise exception 'FALLÓ: anon pudo actualizar site_settings'; end if;
  exception when others then
    if sqlstate <> '42501' then raise; end if;
  end;
  begin
    delete from public.site_settings where id = 1;
    if found then raise exception 'FALLÓ: anon pudo borrar site_settings'; end if;
  exception when others then
    if sqlstate <> '42501' then raise; end if;
  end;
  raise notice 'OK: anon no puede actualizar ni borrar site_settings';
end
$t$;

do $t$
declare v_blocked boolean := false; v_n int;
begin
  begin
    select count(*) into v_n from public.admins;
  exception when others then
    if sqlstate = '42501' then v_blocked := true; else raise; end if;
  end;
  if not v_blocked then raise exception 'FALLÓ: anon puede leer public.admins'; end if;
  raise notice 'OK: public.admins no es legible por anon';
end
$t$;

-- —— Pruebas como usuario registrado normal ————————————————————
reset role;
set local role authenticated;
set local request.jwt.claims = '{"role":"authenticated","sub":"aaaaaaaa-0000-0000-0000-000000000001","email":"cliente-a@prueba.test"}';
set local request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-000000000001';
set local request.jwt.claim.email = 'cliente-a@prueba.test';

do $t$
declare v_n int;
begin
  select count(*) into v_n from public.favorites
   where user_id = 'aaaaaaaa-0000-0000-0000-000000000002';
  if v_n <> 0 then raise exception 'FALLÓ: se pueden ver favoritos ajenos'; end if;

  select count(*) into v_n from public.inquiries
   where user_id = 'aaaaaaaa-0000-0000-0000-000000000002';
  if v_n <> 0 then raise exception 'FALLÓ: se pueden ver consultas ajenas'; end if;

  select count(*) into v_n from public.favorites
   where user_id = 'aaaaaaaa-0000-0000-0000-000000000001';
  if v_n <> 1 then raise exception 'FALLÓ: el usuario no ve sus propios favoritos'; end if;

  raise notice 'OK: favoritos y consultas ajenas son invisibles';
end
$t$;

do $t$
declare v_blocked boolean := false;
begin
  begin
    insert into public.products (slug, name, description, category)
    values ('usuario-no-puede', 'Producto usuario', 'Prueba', 'Prueba');
  exception when others then
    if sqlstate in ('42501', '23514') then v_blocked := true; else raise; end if;
  end;
  if not v_blocked then raise exception 'FALLÓ: un usuario normal pudo insertar productos'; end if;

  update public.products set name = 'Hackeado por usuario' where slug = 'producto-prueba-rls';
  if found then raise exception 'FALLÓ: un usuario normal pudo actualizar productos'; end if;

  delete from public.products where slug = 'producto-prueba-rls';
  if found then raise exception 'FALLÓ: un usuario normal pudo borrar productos'; end if;

  raise notice 'OK: un usuario normal no escribe productos';
end
$t$;

do $t$
declare v_blocked boolean := false; v_n int;
begin
  begin
    select count(*) into v_n from public.admins;
  exception when others then
    if sqlstate = '42501' then v_blocked := true; else raise; end if;
  end;
  if not v_blocked then raise exception 'FALLÓ: un usuario normal puede leer public.admins'; end if;
  raise notice 'OK: public.admins no es legible por authenticated';
end
$t$;

do $t$
declare v_msg text := '';
begin
  begin
    perform public.admin_stats();
  exception when others then v_msg := sqlerrm;
  end;
  if v_msg not like '%permiso%' then
    raise exception 'FALLÓ: admin_stats disponible para usuario normal (%)', v_msg;
  end if;
  raise notice 'OK: admin_stats rechaza a usuarios normales';
end
$t$;

-- —— PIN, bloqueo y sesión de administrador ————————————————————
reset role;
set local role authenticated;
set local request.jwt.claims = '{"role":"authenticated","sub":"aaaaaaaa-0000-0000-0000-000000000003","email":"admin-prueba@prueba.test"}';
set local request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-000000000003';
set local request.jwt.claim.email = 'admin-prueba@prueba.test';

do $t$
declare v_ok boolean; v_msg text := ''; i int;
begin
  for i in 1..5 loop
    v_ok := public.admin_unlock('pin-incorrecto');
    if v_ok then raise exception 'FALLÓ: se aceptó un PIN incorrecto'; end if;
  end loop;
  raise notice 'OK: 5 PIN incorrectos devuelven false';

  begin
    v_ok := public.admin_unlock('pin-de-prueba-1234');
  exception when others then v_msg := sqlerrm;
  end;
  if v_msg not like '%intentos%' then
    raise exception 'FALLÓ: no hubo bloqueo tras 5 intentos (%)', v_msg;
  end if;
  raise notice 'OK: tras 5 intentos se bloquea 15 minutos con error en español';
end
$t$;

reset role;

do $t$
declare v_failed int; v_locked timestamptz;
begin
  select failed_attempts, locked_until
    into v_failed, v_locked
    from public.admins
   where email = 'admin-prueba@prueba.test';

  if v_failed <> 5 or v_locked is null or v_locked <= now() then
    raise exception 'FALLÓ: contador o bloqueo incorrecto (% / %)', v_failed, v_locked;
  end if;
  raise notice 'OK: failed_attempts = 5 y locked_until > now()';
end
$t$;

-- Ruta correcta: PIN válido, estadísticas y cierre del panel.
set local role authenticated;
set local request.jwt.claims = '{"role":"authenticated","sub":"aaaaaaaa-0000-0000-0000-000000000006","email":"admin-ok@prueba.test"}';
set local request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-000000000006';
set local request.jwt.claim.email = 'admin-ok@prueba.test';

do $t$
declare v_ok boolean; v_stats jsonb;
begin
  v_ok := public.admin_unlock('pin-valido-1234');
  if not v_ok then raise exception 'FALLÓ: se rechazó un PIN válido'; end if;
  if not public.is_admin() then raise exception 'FALLÓ: is_admin() es false tras desbloquear'; end if;

  select public.admin_stats() into v_stats;
  if v_stats ->> 'products' is null then
    raise exception 'FALLÓ: admin_stats no devolvió el resumen';
  end if;

  perform public.admin_logout();
  if public.is_admin() then raise exception 'FALLÓ: admin_logout no cerró la sesión'; end if;
  raise notice 'OK: desbloqueo, estadísticas y cierre del panel';
end
$t$;

rollback;

-- Fin. Si no aparece ningún FALLÓ, la configuración de seguridad es correcta.
