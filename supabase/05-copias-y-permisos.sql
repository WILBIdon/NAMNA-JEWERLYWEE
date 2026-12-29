-- ════════════════════════════════════════════════════════════════
-- NAMNA — copia diaria de los datos y dos ajustes de permisos
--
-- El plan gratuito de Supabase no guarda copias. Esto guarda cada
-- madrugada una foto de productos, imagenes, textos e imagenes_sitio
-- dentro de la propia base. Solo se guarda si algo ha cambiado, asi
-- que no hace falta purgar: nada se borra.
--
-- LO QUE NO CUBRE: los archivos de las fotos (Storage) ni la perdida
-- del proyecto entero. Para eso hace falta una copia fuera de Supabase.
--
-- Idempotente.
-- ════════════════════════════════════════════════════════════════

-- ── Copias ──
-- Esquema aparte: la API publica solo expone `public`.
create schema if not exists copias;
revoke all on schema copias from public, anon, authenticated;

create table if not exists copias.diarias (
  id        bigint generated always as identity primary key,
  creada_en timestamptz not null default now(),
  datos     jsonb not null
);
alter table copias.diarias enable row level security;
revoke all on copias.diarias from public, anon, authenticated;

create or replace function copias.hacer_copia()
returns text
language plpgsql
set search_path = ''
as $$
declare
  actual jsonb;
  ultima jsonb;
begin
  select jsonb_build_object(
    'productos',      (select coalesce(jsonb_agg(to_jsonb(t) order by t.id), '[]')    from public.productos t),
    'imagenes',       (select coalesce(jsonb_agg(to_jsonb(t) order by t.id), '[]')    from public.imagenes t),
    'textos',         (select coalesce(jsonb_agg(to_jsonb(t) order by t.id), '[]')    from public.textos t),
    'imagenes_sitio', (select coalesce(jsonb_agg(to_jsonb(t) order by t.clave), '[]') from public.imagenes_sitio t)
  ) into actual;

  select datos into ultima from copias.diarias order by id desc limit 1;

  if ultima is not distinct from actual then
    return 'Sin cambios desde la ultima copia.';
  end if;

  insert into copias.diarias (datos) values (actual);
  return 'Copia guardada.';
end;
$$;
revoke all on function copias.hacer_copia() from public, anon, authenticated;

create extension if not exists pg_cron with schema pg_catalog;

-- 03:17 UTC. Con el mismo nombre, volver a ejecutarlo lo reemplaza.
select cron.schedule('namna-copia-diaria', '17 3 * * *', 'select copias.hacer_copia()');

select copias.hacer_copia();

-- ── Permisos ──
-- 03 lo quito a `public`, pero Supabase se lo da a `anon` por separado.
-- Ninguna politica de `anon` usa es_admin().
revoke execute on function public.es_admin() from anon;

alter function public.tocar_actualizado() set search_path = '';

-- ════════════════════════════════════════════════════════════════
-- COMO SE RECUPERA (cambia el 1 por el id de la copia buena)
--
--   Ver las copias:
--     select id, creada_en from copias.diarias order by id desc;
--
--   Ver como estaba un producto:
--     select p.* from copias.diarias c,
--       jsonb_populate_recordset(null::public.productos, c.datos->'productos') p
--     where c.id = 1 and p.id = 'N. Ruby D';
--
--   Devolver el precio de ese producto a como estaba:
--     update public.productos v set precio = p.precio
--     from copias.diarias c,
--       jsonb_populate_recordset(null::public.productos, c.datos->'productos') p
--     where c.id = 1 and p.id = 'N. Ruby D' and v.id = p.id;
--
--   Volver a crear los productos que falten, sin pisar los que hay:
--     insert into public.productos
--     select p.* from copias.diarias c,
--       jsonb_populate_recordset(null::public.productos, c.datos->'productos') p
--     where c.id = 1 on conflict (id) do nothing;
-- ════════════════════════════════════════════════════════════════
