-- Co-Ercio · datos de demostración (opcional).
-- Ejecutar DESPUÉS de las migraciones. No sobrescribe registros existentes.
-- Los precios están en COP.

insert into public.site_settings (
  id, name, tagline, about, whatsapp, email, facebook, instagram, tiktok,
  store, address, hours, announcement, logo_url, hero_video_url, hero_poster_url, banners
)
values (
  1,
  'Co-Ercio',
  'Todo lo que buscas, en un solo catálogo',
  'En Co-Ercio encontramos lo que necesitas para tu hogar y tu negocio. Escríbenos y te ayudamos.',
  '573000000000',
  'hola@co-ercio.com',
  '',
  '',
  '',
  'JFG Suministros y SAS',
  'Suba, Bogotá',
  'Lunes a sábado, 8:00 a. m. a 6:00 p. m.',
  'Envíos a todo Bogotá. Pedidos por WhatsApp.',
  '',
  '',
  '',
  '[]'::jsonb
)
on conflict (id) do nothing;

insert into public.products (
  slug, name, price, compare_at_price, quantity, category, description,
  images, videos, active, featured, brand, sku, sort_order
)
values
  (
    'set-cocina-acero-inoxidable',
    'Set de cocina en acero inoxidable',
    189000, 229000, 12, 'Hogar',
    'Juego de 5 piezas en acero inoxidable: sartén, olla, cacerola y dos tapas. Apto para inducción.',
    array['https://images.unsplash.com/photo-1556911220-bff31c812dba?w=1200&q=80']::text[],
    '{}'::text[], true, true, 'JFG', 'HOG-001', 1
  ),
  (
    'silla-oficina-ergonomica',
    'Silla de oficina ergonómica',
    459000, null, 4, 'Oficina',
    'Respaldo de malla, soporte lumbar ajustable y brazos regulables. Ideal para jornadas largas.',
    array['https://images.unsplash.com/photo-1503602642458-232111445657?w=1200&q=80']::text[],
    '{}'::text[], true, false, 'JFG', 'OFI-014', 2
  ),
  (
    'cafetera-goteo-1-5-litros',
    'Cafetera de goteo 1,5 litros',
    129000, 149000, 0, 'Hogar',
    'Cafetera de goteo con filtro reutilizable, jarra de vidrio y placa calefactora.',
    array['https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200&q=80']::text[],
    '{}'::text[], true, false, 'JFG', 'HOG-022', 3
  ),
  (
    'mochila-portatil-impermeable',
    'Mochila para portátil impermeable',
    99000, null, 20, 'Tecnología',
    'Compartimento acolchado para portátil de 15,6 pulgadas, bolsillos organizadores y cubierta impermeable.',
    array['https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=1200&q=80']::text[],
    '{}'::text[], true, false, 'JFG', 'TEC-008', 4
  ),
  (
    'lampara-escritorio-led',
    'Lámpara de escritorio LED',
    79000, 89000, 3, 'Oficina',
    'Luz LED regulable con tres temperaturas de color, brazo articulado y base estable.',
    array['https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=1200&q=80']::text[],
    '{}'::text[], true, false, 'JFG', 'OFI-031', 5
  )
on conflict (slug) do nothing;

-- —— Administrador (OBLIGATORIO, ejecutar a mano) ——————————————————
-- 1) Genera el hash de tu PIN (nunca subas el PIN a .env ni al repo):
--      select extensions.crypt('TU_PIN', extensions.gen_salt('bf', 10));
-- 2) Copia el valor devuelto y reemplaza HASH_GENERADO_AQUI en el INSERT de abajo.
-- 3) Ejecuta el INSERT con el correo Google que usarás para entrar al panel.
--    No guardes el PIN en texto plano: solo se almacena el hash bcrypt resultante.
--
-- insert into public.admins (email, pin_hash, failed_attempts, locked_until)
-- values ('tu-correo@gmail.com', 'HASH_GENERADO_AQUI', 0, null)
-- on conflict (email) do update set pin_hash = excluded.pin_hash;
