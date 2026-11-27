-- Co-Ercio · migración 0004 · quitar productos del seed anterior.
-- 0003 importó los 22 productos de la demo; estos 5 slugs quedaron del seed inicial.

delete from public.products
where slug in (
  'cafetera-goteo-1-5-litros',
  'lampara-escritorio-led',
  'mochila-portatil-impermeable',
  'silla-oficina-ergonomica',
  'set-cocina-acero-inoxidable'
);
