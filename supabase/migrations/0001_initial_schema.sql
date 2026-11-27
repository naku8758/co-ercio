-- Co-Ercio · migración 0001 · base segura e idempotente.
-- Ejecutar en el SQL Editor de Supabase (o con supabase db push). No borra datos.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- —— Utilidades ——————————————————————————————————————————————
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, extensions
as $fn$
begin
  new.updated_at := now();
  return new;
end
$fn$;

-- Correo del usuario autenticado (JWT) presente en la lista blanca.
-- SECURITY DEFINER: el cliente no puede leer public.admins directamente.
create or replace function public.is_admin_email()
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $fn$
  select auth.uid() is not null
     and exists (
       select 1
       from public.admins a
       where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
     );
$fn$;

-- —— Tablas ——————————————————————————————————————————————————
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  name text,
  avatar text,
  phone text,
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists phone text;

create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  name text not null default 'Co-Ercio',
  tagline text not null default 'Todo lo que buscas, en un solo catálogo',
  about text not null default '',
  whatsapp text not null default '',
  email text not null default '',
  facebook text not null default '',
  instagram text not null default '',
  tiktok text not null default '',
  store text not null default '',
  address text not null default 'Suba, Bogotá',
  hours text not null default '',
  announcement text not null default '',
  logo_url text not null default '',
  hero_video_url text not null default '',
  hero_poster_url text not null default '',
  banners jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Columnas añadidas al esquema legacy sin perder la fila id=1.
alter table public.site_settings add column if not exists email text not null default '';
alter table public.site_settings add column if not exists tiktok text not null default '';
alter table public.site_settings add column if not exists address text not null default 'Suba, Bogotá';
alter table public.site_settings add column if not exists hours text not null default '';
alter table public.site_settings add column if not exists announcement text not null default '';
alter table public.site_settings add column if not exists logo_url text not null default '';
alter table public.site_settings add column if not exists hero_video_url text not null default '';
alter table public.site_settings add column if not exists hero_poster_url text not null default '';
alter table public.site_settings add column if not exists banners jsonb not null default '[]'::jsonb;
alter table public.site_settings add column if not exists created_at timestamptz not null default now();
alter table public.site_settings add column if not exists updated_at timestamptz not null default now();

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  name text not null,
  price numeric,
  compare_at_price numeric,
  quantity int,
  category text not null default '',
  description text not null default '',
  images text[] not null default '{}',
  videos text[] not null default '{}',
  link text,
  catalog_link text,
  active boolean not null default true,
  featured boolean not null default false,
  brand text,
  sku text,
  sort_order int not null default 0,
  views int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- El esquema legacy no tenía slug; se rellena de forma determinista.
alter table public.products add column if not exists slug text;
alter table public.products add column if not exists compare_at_price numeric;
alter table public.products add column if not exists featured boolean not null default false;
alter table public.products add column if not exists brand text;
alter table public.products add column if not exists sku text;
alter table public.products add column if not exists sort_order int not null default 0;
alter table public.products add column if not exists views int not null default 0;
alter table public.products add column if not exists updated_at timestamptz not null default now();

update public.products
   set slug = trim(both '-' from regexp_replace(lower(coalesce(name, 'producto')), '[^a-z0-9]+', '-', 'g'))
              || '-' || left(id::text, 8)
 where slug is null or btrim(slug) = '';

alter table public.products alter column slug set not null;
create unique index if not exists products_slug_uidx on public.products (slug);

do $block$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_price_nonneg' and conrelid = 'public.products'::regclass) then
    alter table public.products add constraint products_price_nonneg check (price is null or price >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_compare_price_nonneg' and conrelid = 'public.products'::regclass) then
    alter table public.products add constraint products_compare_price_nonneg check (compare_at_price is null or compare_at_price >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_quantity_nonneg' and conrelid = 'public.products'::regclass) then
    alter table public.products add constraint products_quantity_nonneg check (quantity is null or quantity >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_views_nonneg' and conrelid = 'public.products'::regclass) then
    alter table public.products add constraint products_views_nonneg check (views >= 0);
  end if;
end
$block$;

create index if not exists products_active_order_idx on public.products (active, sort_order, id);
create index if not exists products_category_active_idx on public.products (category) where active;
create index if not exists products_featured_idx on public.products (featured) where active;
create index if not exists products_views_idx on public.products (views desc);
create index if not exists products_created_idx on public.products (created_at desc);

create table if not exists public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
create index if not exists favorites_product_idx on public.favorites (product_id);

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  product_id uuid references public.products (id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  contact text not null check (char_length(btrim(contact)) between 1 and 200),
  message text not null check (char_length(btrim(message)) between 1 and 2000),
  status text not null default 'nueva' check (status in ('nueva', 'atendida')),
  created_at timestamptz not null default now()
);
create index if not exists inquiries_user_idx on public.inquiries (user_id, created_at desc);
create index if not exists inquiries_product_idx on public.inquiries (product_id);
create index if not exists inquiries_status_idx on public.inquiries (status, created_at desc);

create table if not exists public.admins (
  email text primary key,
  pin_hash text,
  failed_attempts int not null default 0 check (failed_attempts >= 0),
  locked_until timestamptz
);
alter table public.admins add column if not exists pin_hash text;
alter table public.admins add column if not exists failed_attempts int not null default 0;
alter table public.admins add column if not exists locked_until timestamptz;

create table if not exists public.admin_sessions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  unlocked_until timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.admin_sessions add column if not exists unlocked_until timestamptz;
alter table public.admin_sessions add column if not exists expires_at timestamptz;
alter table public.admin_sessions add column if not exists created_at timestamptz not null default now();

create table if not exists public.admin_log (
  id bigint generated always as identity primary key,
  user_id uuid,
  email text,
  action text not null,
  detail text,
  created_at timestamptz not null default now()
);
create index if not exists admin_log_created_idx on public.admin_log (created_at desc);
create index if not exists admin_log_user_idx on public.admin_log (user_id);

create table if not exists public.product_views (
  id bigint generated always as identity primary key,
  product_id uuid not null references public.products (id) on delete cascade,
  session_id text not null check (char_length(session_id) between 1 and 128),
  created_at timestamptz not null default now()
);
create index if not exists product_views_recent_idx on public.product_views (product_id, session_id, created_at desc);

create table if not exists public.price_history (
  id bigint generated always as identity primary key,
  product_id uuid not null references public.products (id) on delete cascade,
  price numeric,
  compare_at_price numeric,
  changed_at timestamptz not null default now()
);
create index if not exists price_history_product_idx on public.price_history (product_id, changed_at desc);

-- —— RLS —————————————————————————————————————————————————————
alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.products enable row level security;
alter table public.favorites enable row level security;
alter table public.inquiries enable row level security;
alter table public.admins enable row level security;
alter table public.admin_sessions enable row level security;
alter table public.admin_log enable row level security;
alter table public.product_views enable row level security;
alter table public.price_history enable row level security;
-- storage.objects ya tiene RLS activo y es propiedad de supabase_storage_admin;
-- ALTER TABLE desde la rol postgres no está permitido en proyectos hosted.

do $block$
begin
  if to_regclass('public.admin_pin') is not null then
    alter table public.admin_pin enable row level security;
    execute 'revoke all on table public.admin_pin from public, anon, authenticated';
  end if;
  if to_regclass('public.pin_attempts') is not null then
    alter table public.pin_attempts enable row level security;
    execute 'revoke all on table public.pin_attempts from public, anon, authenticated';
  end if;
end
$block$;

-- Sustituye las políticas del esquema legacy (si fue ejecutado).
drop policy if exists "settings_read" on public.site_settings;
drop policy if exists "settings_write" on public.site_settings;
drop policy if exists "products_read" on public.products;
drop policy if exists "products_write" on public.products;
drop policy if exists "profile_own" on public.profiles;
drop policy if exists "media_read" on storage.objects;
drop policy if exists "media_write" on storage.objects;
drop policy if exists "media_update" on storage.objects;
drop policy if exists "media_delete" on storage.objects;

create policy "site_settings_public_read" on public.site_settings
  for select to anon, authenticated using (id = 1);
create policy "site_settings_admin_write" on public.site_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "products_public_read" on public.products
  for select to anon, authenticated using (active);
-- El panel necesita ver también los productos ocultos.
create policy "products_admin_read" on public.products
  for select to authenticated using (public.is_admin());
create policy "products_admin_write" on public.products
  for all to authenticated
  using (public.is_admin_email() and public.is_admin())
  with check (public.is_admin_email() and public.is_admin());

create policy "profiles_own_read" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profiles_own_update" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "favorites_own_read" on public.favorites
  for select to authenticated using (user_id = auth.uid());
create policy "favorites_own_insert" on public.favorites
  for insert to authenticated with check (user_id = auth.uid());
create policy "favorites_own_delete" on public.favorites
  for delete to authenticated using (user_id = auth.uid());

create policy "inquiries_anon_insert" on public.inquiries
  for insert to anon, authenticated
  with check (
    (user_id is null or user_id = auth.uid())
    and char_length(btrim(name)) between 1 and 120
    and char_length(btrim(contact)) between 1 and 200
    and char_length(btrim(message)) between 1 and 2000
    and status = 'nueva'
  );
create policy "inquiries_own_read" on public.inquiries
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "inquiries_admin_update" on public.inquiries
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Sin políticas: nadie del cliente puede leer ni escribir estas tablas.
revoke all on table public.admins, public.admin_log, public.admin_sessions,
  public.product_views, public.price_history from public, anon, authenticated;

create policy "product_views_admin_read" on public.product_views
  for select to authenticated using (public.is_admin());
create policy "price_history_admin_read" on public.price_history
  for select to authenticated using (public.is_admin());

-- Menos privilegios para anon en tablas públicas.
revoke insert, update, delete on public.products, public.site_settings from anon;
revoke all on table public.favorites from anon;
revoke select, update, delete on public.inquiries from anon;

-- —— Storage ————————————————————————————————————————————————
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

do $block$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'storage' and table_name = 'buckets' and column_name = 'file_size_limit'
  ) then
    execute $sql$
      update storage.buckets
         set file_size_limit = 26214400
       where id = 'media'
    $sql$;
  end if;
end
$block$;

create policy "media_public_select" on storage.objects
  for select to anon, authenticated using (bucket_id = 'media');
create policy "media_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin_email() and public.is_admin());
create policy "media_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and public.is_admin_email() and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin_email() and public.is_admin());
create policy "media_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and public.is_admin_email() and public.is_admin());

-- —— Funciones de sesión de administrador ——————————————————————
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $fn$
  select public.is_admin_email()
     and exists (
       select 1
       from public.admin_sessions s
       where s.user_id = auth.uid()
         and s.unlocked_until is not null
         and s.unlocked_until > now()
     );
$fn$;

-- El nombre del parámetro es `pin` para coincidir con rpc('admin_unlock', { pin }).
create or replace function public.admin_unlock(pin text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_hash text;
  v_locked_until timestamptz;
  v_failed int;
  v_attempts int;
begin
  if auth.uid() is null or v_email = '' then
    raise exception 'Debes iniciar sesión con Google para abrir el panel.'
      using errcode = '42501';
  end if;

  select a.pin_hash, a.locked_until, coalesce(a.failed_attempts, 0)
    into v_hash, v_locked_until, v_failed
    from public.admins a
   where lower(a.email) = v_email;

  if not found or v_hash is null then
    insert into public.admin_log (user_id, email, action, detail)
    values (auth.uid(), v_email, 'desbloqueo_rechazado', 'Correo no autorizado o PIN sin configurar');
    return false;
  end if;

  if v_locked_until is not null and v_locked_until > now() then
    insert into public.admin_log (user_id, email, action, detail)
    values (auth.uid(), v_email, 'desbloqueo_bloqueado', 'Intentos agotados');
    raise exception 'Demasiados intentos fallidos. Intenta de nuevo en % minutos.',
      greatest(1, ceil(extract(epoch from (v_locked_until - now())) / 60)::int)
      using errcode = '22023';
  end if;

  if extensions.crypt(coalesce(pin, ''), v_hash) = v_hash then
    update public.admins
       set failed_attempts = 0, locked_until = null
     where lower(email) = v_email;

    insert into public.admin_sessions (user_id, unlocked_until, expires_at, created_at)
    values (auth.uid(), now() + interval '2 hours', now() + interval '2 hours', now())
    on conflict (user_id) do update set
      unlocked_until = excluded.unlocked_until,
      expires_at = excluded.expires_at,
      created_at = now();

    insert into public.admin_log (user_id, email, action, detail)
    values (auth.uid(), v_email, 'desbloqueo_ok', 'Panel desbloqueado por 2 horas');
    return true;
  end if;

  v_attempts := v_failed + 1;
  update public.admins
     set failed_attempts = v_attempts,
         locked_until = case when v_attempts >= 5 then now() + interval '15 minutes' else null end
   where lower(email) = v_email;

  insert into public.admin_log (user_id, email, action, detail)
  values (auth.uid(), v_email, 'pin_incorrecto', 'Intento ' || v_attempts || ' de 5');
  return false;
end
$fn$;

create or replace function public.admin_logout()
returns void
language plpgsql
security definer
set search_path = public, extensions
as $fn$
begin
  if auth.uid() is null then
    return;
  end if;
  delete from public.admin_sessions where user_id = auth.uid();
  insert into public.admin_log (user_id, email, action, detail)
  values (auth.uid(), auth.jwt() ->> 'email', 'cierre_panel', 'Sesión de administrador cerrada');
end
$fn$;

-- —— Perfiles y auditoría ————————————————————————————————————
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $fn$
begin
  insert into public.profiles (id, email, name, avatar, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture'),
    new.phone
  )
  on conflict (id) do nothing;
  return new;
end
$fn$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists site_settings_set_updated_at on public.site_settings;
create trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

create or replace function public.record_price_history()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $fn$
begin
  if new.price is distinct from old.price or new.compare_at_price is distinct from old.compare_at_price then
    insert into public.price_history (product_id, price, compare_at_price)
    values (new.id, new.price, new.compare_at_price);
  end if;
  return new;
end
$fn$;

drop trigger if exists products_price_history on public.products;
create trigger products_price_history
  after update on public.products
  for each row execute function public.record_price_history();

-- —— Permisos de ejecución ———————————————————————————————————
revoke all on function public.admin_unlock(text), public.admin_logout(),
  public.is_admin(), public.is_admin_email()
  from public, anon;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_admin_email() to authenticated;
grant execute on function public.admin_unlock(text) to authenticated;
grant execute on function public.admin_logout() to authenticated;
