-- ════════════════════════════════════════════════════════════════
-- NAMNA — foto pequeña para las tarjetas del catálogo
--
-- `imagenes.mini` guarda la URL de la version recortada a 3:4 que crea
-- el panel. Vacia = todavia no existe y la web usa la foto grande.
--
-- Aplicar ANTES de publicar el panel: lee esta columna.
-- Idempotente.
-- ════════════════════════════════════════════════════════════════

alter table public.imagenes add column if not exists mini text;

-- Las columnas nuevas de una vista solo se pueden añadir al final.
create or replace view public.catalogo
with (security_invoker = true)
as
select
  p.id, p.nombre,
  p.descripcion_es, p.descripcion_en,
  p.categoria_es,  p.categoria_en,
  p.precio, p.stock, p.visible, p.orden,
  coalesce(
    (select jsonb_agg(i.url order by i.orden)
       from public.imagenes i
      where i.producto_id = p.id and i.archivada = false),
    '[]'::jsonb
  ) as imagenes,
  p.creado_en, p.actualizado_en,
  coalesce(
    (select jsonb_agg(coalesce(i.mini, i.url) order by i.orden)
       from public.imagenes i
      where i.producto_id = p.id and i.archivada = false),
    '[]'::jsonb
  ) as miniaturas
from public.productos p
where p.archivado = false
order by p.orden, p.creado_en desc;

notify pgrst, 'reload schema';
