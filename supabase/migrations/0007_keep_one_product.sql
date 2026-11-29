-- Co-Ercio · migración 0007 · catálogo inicial con un solo producto.
-- El resto se agregará desde el panel de administración. Se conserva
-- "Audífonos Bluetooth Nova" como ejemplo editable. Las tablas relacionadas
-- (favoritos, consultas, vistas e historial de precios) se limpian por cascade.

delete from public.products
 where slug <> 'audifonos-bluetooth-nova';
