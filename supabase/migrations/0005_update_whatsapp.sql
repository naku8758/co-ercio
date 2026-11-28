-- Co-Ercio · migración 0005 · WhatsApp real del negocio.
-- Formato exigido por WhatsApp: indicativo 57 + número, sin "+" ni espacios.

update public.site_settings
   set whatsapp = '573123678704',
       updated_at = now()
 where id = 1;
