-- Co-Ercio · migración 0002 · búsqueda, métricas y RPCs públicas.
-- Requiere 0001_initial_schema.sql. Idempotente.

create schema if not exists extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- La extensión puede estar instalada en public o en extensions; envolvemos
-- unaccent como immutable para poder usarlo en índices de expresión.
do $block$
declare
  v_schema text;
begin
  select n.nspname
    into v_schema
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
   where e.extname = 'unaccent';

  if v_schema is null then
    create extension unaccent with schema extensions;
    v_schema := 'extensions';
  end if;

  execute format(
    $sql$
      create or replace function public.unaccent_immutable(p_text text)
      returns text
      language sql
      immutable
      set search_path = pg_catalog, %1$I
      as $body$ select %1$I.unaccent(p_text) $body$
    $sql$,
    v_schema
  );
end
$block$;

-- Permite resolver gin_trgm_ops esté la extensión en public o en extensions.
set search_path = public, extensions;

create index if not exists products_name_unaccent_trgm_idx
  on public.products using gin ((public.unaccent_immutable(coalesce(name, ''::text))) gin_trgm_ops);
create index if not exists products_category_unaccent_trgm_idx
  on public.products using gin ((public.unaccent_immutable(coalesce(category, ''::text))) gin_trgm_ops);
create index if not exists products_description_unaccent_trgm_idx
  on public.products using gin ((public.unaccent_immutable(coalesce(description, ''::text))) gin_trgm_ops);

reset search_path;

-- —— Catálogo ————————————————————————————————————————————————
-- Los nombres de parámetros coinciden con rpc('search_products', {...}) del cliente.
create or replace function public.search_products(
  q text default '',
  category text default null,
  sort text default 'recent',
  page int default 1,
  page_size int default 12,
  min_price numeric default null,
  max_price numeric default null,
  only_available boolean default false
)
returns jsonb
language plpgsql
stable
set search_path = public, extensions
as $fn$
declare
  v_page bigint := greatest(coalesce(page, 1)::bigint, 1);
  v_size bigint := least(greatest(coalesce(page_size, 12)::bigint, 1), 60);
  v_offset bigint := (v_page - 1) * v_size;
  v_order text := coalesce(sort, 'recent');
  v_q text;
  v_result jsonb;
begin
  -- Sin tildes, en minúsculas y con comodines del usuario escapados.
  v_q := lower(public.unaccent_immutable(btrim(coalesce(q, ''))));
  v_q := replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_');

  with filtered as (
    select p.*, count(*) over () as total
      from public.products p
     where p.active
       and (category is null or btrim(category) = '' or p.category = category)
       and (min_price is null or p.price >= min_price)
       and (max_price is null or p.price <= max_price)
       and (not coalesce(only_available, false) or coalesce(p.quantity, 0) > 0)
       and (
         v_q = ''
         or public.unaccent_immutable(coalesce(p.name, ''::text)) ilike ('%' || v_q || '%')
         or public.unaccent_immutable(coalesce(p.category, ''::text)) ilike ('%' || v_q || '%')
         or public.unaccent_immutable(coalesce(p.description, ''::text)) ilike ('%' || v_q || '%')
       )
  ), ranked as (
    select f.*, row_number() over (
      order by
        case when v_order = 'price_asc' then f.price end asc nulls last,
        case when v_order = 'price_desc' then f.price end desc nulls last,
        case when v_order = 'name' then f.name end asc nulls last,
        case when v_order = 'popular' then f.views end desc nulls last,
        case when v_order not in ('price_asc', 'price_desc', 'name', 'popular')
             then f.sort_order end asc nulls last,
        case when v_order not in ('price_asc', 'price_desc', 'name', 'popular')
             then f.created_at end desc nulls last,
        f.id asc
    ) as rn
      from filtered f
  ), page_rows as (
    select * from ranked where rn > v_offset and rn <= v_offset + v_size
  )
  select jsonb_build_object(
    'items', coalesce(
      (select jsonb_agg(to_jsonb(pr) - 'total' - 'rn' order by pr.rn) from page_rows pr),
      '[]'::jsonb
    ),
    'total', coalesce((select max(total) from ranked), 0)
  )
    into v_result;

  return v_result;
end
$fn$;

create or replace function public.product_categories()
returns table (name text, count int)
language sql
stable
set search_path = public, extensions
as $fn$
  select coalesce(p.category, '')::text as name,
         count(*)::int as count
    from public.products p
   where p.active
     and coalesce(p.category, '') <> ''
   group by 1
   order by 1;
$fn$;

-- —— Visitas ——————————————————————————————————————————————————
-- Una visita por producto y sesión cada 10 minutos. SECURITY DEFINER para
-- poder escribir product_views y actualizar products.views sin permisos de cliente.
create or replace function public.track_product_view(p_product uuid, p_session text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_session text := left(btrim(coalesce(p_session, 'anon')), 128);
begin
  if p_product is null
     or not exists (select 1 from public.products where id = p_product and active) then
    return;
  end if;

  if v_session = '' then
    v_session := 'anon';
  end if;

  -- Evita dos visitas simultáneas de la misma sesión.
  perform pg_advisory_xact_lock(hashtext(v_session || ':' || p_product::text));

  if exists (
    select 1
      from public.product_views v
     where v.product_id = p_product
       and v.session_id = v_session
       and v.created_at > now() - interval '10 minutes'
  ) then
    return;
  end if;

  insert into public.product_views (product_id, session_id)
  values (p_product, v_session);

  update public.products
     set views = coalesce(views, 0) + 1
   where id = p_product;
end
$fn$;

-- —— Estadísticas del panel ——————————————————————————————————
create or replace function public.admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $fn$
declare
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'No tienes permiso para ver las estadísticas del panel.'
      using errcode = '42501';
  end if;

  select jsonb_build_object(
    'products', (select count(*) from public.products),
    'active', (select count(*) from public.products where active),
    'out_of_stock', (select count(*) from public.products where coalesce(quantity, 0) <= 0),
    'low_stock', (
      select count(*) from public.products
       where coalesce(quantity, 0) > 0 and coalesce(quantity, 0) <= 3
    ),
    'inquiries_new', (select count(*) from public.inquiries where status = 'nueva'),
    'inquiries_total', (select count(*) from public.inquiries),
    'users', (select count(*) from public.profiles),
    'views', (select coalesce(sum(views), 0) from public.products),
    'top_products', coalesce((
      select jsonb_agg(
               jsonb_build_object(
                 'name', t.name,
                 'views', coalesce(t.views, 0),
                 'slug', t.slug
               )
               order by coalesce(t.views, 0) desc, t.slug
             )
        from (
          select name, views, slug
            from public.products
           order by coalesce(views, 0) desc, slug
           limit 5
        ) t
    ), '[]'::jsonb),
    'recent_inquiries', coalesce((
      select jsonb_agg(to_jsonb(r) order by r.created_at desc)
        from (
          select i.*, (
            select jsonb_build_object('name', p.name, 'slug', p.slug)
              from public.products p
             where p.id = i.product_id
          ) as products
            from public.inquiries i
           order by i.created_at desc
           limit 5
        ) r
    ), '[]'::jsonb),
    'categories', coalesce((
      select jsonb_agg(
               jsonb_build_object('name', c.name, 'count', c.total)
               order by c.name
             )
        from (
          select coalesce(p.category, '') as name, count(*)::int as total
            from public.products p
           where p.active and coalesce(p.category, '') <> ''
           group by 1
        ) c
    ), '[]'::jsonb)
  )
    into v_result;

  return v_result;
end
$fn$;

-- —— Permisos ————————————————————————————————————————————————
revoke all on function public.admin_stats() from public, anon;

grant execute on function public.search_products(
  text, text, text, int, int, numeric, numeric, boolean
) to anon, authenticated;
grant execute on function public.product_categories() to anon, authenticated;
grant execute on function public.track_product_view(uuid, text) to anon, authenticated;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.unaccent_immutable(text) to anon, authenticated;
