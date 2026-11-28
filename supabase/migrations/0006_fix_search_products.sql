-- Co-Ercio · migración 0006 · corrige la ambigüedad de parámetros en search_products.
-- La versión de 0002 usaba directamente `category`, `min_price`, `max_price` y
-- `only_available` dentro de una consulta sobre public.products, por lo que
-- PostgreSQL 42702 ("column reference is ambiguous") al filtrar el catálogo.
-- Los parámetros se copian a variables locales con otro nombre para evitar la
-- colisión con las columnas de la tabla.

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
  v_category text := category;
  v_min_price numeric := min_price;
  v_max_price numeric := max_price;
  v_only_available boolean := only_available;
  v_q text;
  v_result jsonb;
begin
  v_q := lower(public.unaccent_immutable(btrim(coalesce(q, ''))));
  v_q := replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_');

  with filtered as (
    select p.*, count(*) over () as total
      from public.products p
     where p.active
       and (v_category is null or btrim(v_category) = '' or p.category = v_category)
       and (v_min_price is null or p.price >= v_min_price)
       and (v_max_price is null or p.price <= v_max_price)
       and (not v_only_available or coalesce(p.quantity, 0) > 0)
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
