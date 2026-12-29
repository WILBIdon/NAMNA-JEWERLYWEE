-- ════════════════════════════════════════════════════════════════
-- NAMNA — recuento anónimo de visitas
--
-- Guarda SOLO totales por día: cuántas visitas llegan y desde dónde,
-- qué joyas se miran y cuántas veces se pulsa WhatsApp. No hay una fila
-- por persona, ni IP, ni navegador, ni identificador.
--
-- La web solo puede sumar uno, a través de `medir()`. Leer los totales
-- exige ser administrador (`es_admin()`, de 03-cerrar-escritura.sql).
--
-- Aplicar ANTES de publicar la web y el panel que lo usan.
-- Idempotente.
-- ════════════════════════════════════════════════════════════════

create table if not exists public.medidas (
  dia    date    not null,
  que    text    not null,             -- entrada | ver | whatsapp
  pieza  text    not null default '',  -- id del producto; vacío = ninguno en concreto
  idioma text    not null default '',
  origen text    not null default '',  -- solo en `entrada`
  n      integer not null default 0,
  primary key (dia, que, pieza, idioma, origen)
);

alter table public.medidas enable row level security;
-- Supabase da permisos a `anon` y `authenticated` en cada tabla nueva.
revoke all on public.medidas from public, anon, authenticated;
grant select on public.medidas to authenticated;

drop policy if exists "medidas lectura admin" on public.medidas;
create policy "medidas lectura admin" on public.medidas
  for select to authenticated using (public.es_admin());

-- ── Sumar uno ──
-- La llama cualquiera con la clave pública, así que no se fía de nada:
-- lo que no esté en las listas se descarta o pasa a 'otro'. Con eso el
-- número de filas por día tiene techo aunque alguien quiera llenarla.
create or replace function public.medir(
  que text, pieza text default '', idioma text default '', origen text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  q text := medir.que;
  p text := coalesce(medir.pieza, '');
  i text := coalesce(medir.idioma, '');
  o text := '';
begin
  if q is null or q not in ('entrada', 'ver', 'whatsapp') then return; end if;

  if i not in ('es', 'en', 'de', 'fr', 'it', 'pt') then i := ''; end if;

  if q = 'entrada' then
    p := '';
    o := coalesce(medir.origen, '');
    if o not in ('directo', 'google', 'bing', 'buscador',
                 'chatgpt', 'claude', 'gemini', 'perplexity', 'copilot', 'grok', 'otra-ia',
                 'instagram', 'facebook', 'tiktok', 'pinterest', 'whatsapp', 'x') then
      o := 'otro';
    end if;
  elsif not exists (
    select 1 from public.productos t where t.id = p and t.visible and not t.archivado
  ) then
    if q = 'ver' then return; end if;
    p := '';
  end if;

  insert into public.medidas as m (dia, que, pieza, idioma, origen, n)
  values ((now() at time zone 'Europe/Madrid')::date, q, p, i, o, 1)
  on conflict (dia, que, pieza, idioma, origen)
  do update set n = m.n + 1 where m.n < 100000;
end;
$$;
revoke all on function public.medir(text, text, text, text) from public, anon, authenticated;
grant execute on function public.medir(text, text, text, text) to anon;

-- ── Leer el resumen ──
-- Sin SECURITY DEFINER: se aplica la política de arriba y quien no sea
-- administrador lo recibe vacío. Devuelve ya sumado para no chocar con
-- el tope de 1.000 filas de la API.
create or replace function public.resumen_visitas(dias integer default 30)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with lim as (
    select (now() at time zone 'Europe/Madrid')::date as hoy,
           least(greatest(coalesce(dias, 30), 1), 366) as d
  ),
  rango as (select hoy, d, hoy - d + 1 as desde from lim),
  act as (select m.* from public.medidas m, rango r where m.dia between r.desde and r.hoy),
  ant as (select m.* from public.medidas m, rango r where m.dia between r.desde - r.d and r.desde - 1)
  select jsonb_build_object(
    'desde', (select desde from rango),
    'hasta', (select hoy from rango),
    'primero', (select min(m.dia) from public.medidas m),
    'totales', (select jsonb_build_object(
        'entrada',  coalesce(sum(n) filter (where que = 'entrada'), 0),
        'ver',      coalesce(sum(n) filter (where que = 'ver'), 0),
        'whatsapp', coalesce(sum(n) filter (where que = 'whatsapp'), 0)) from act),
    'antes', (select jsonb_build_object(
        'entrada',  coalesce(sum(n) filter (where que = 'entrada'), 0),
        'ver',      coalesce(sum(n) filter (where que = 'ver'), 0),
        'whatsapp', coalesce(sum(n) filter (where que = 'whatsapp'), 0)) from ant),
    'dias', (select jsonb_agg(jsonb_build_object('dia', x.dia, 'entrada', x.e, 'whatsapp', x.w) order by x.dia)
        from (select g::date as dia,
                     coalesce(sum(a.n) filter (where a.que = 'entrada'), 0)  as e,
                     coalesce(sum(a.n) filter (where a.que = 'whatsapp'), 0) as w
                from rango r
                cross join lateral generate_series(r.desde::timestamp, r.hoy::timestamp, interval '1 day') g
                left join act a on a.dia = g::date
               group by g) x),
    'piezas', (select coalesce(jsonb_object_agg(x.pieza, jsonb_build_object('ver', x.v, 'whatsapp', x.w)), '{}')
        from (select pieza,
                     coalesce(sum(n) filter (where que = 'ver'), 0)      as v,
                     coalesce(sum(n) filter (where que = 'whatsapp'), 0) as w
                from act where que <> 'entrada' group by pieza) x),
    'origenes', (select coalesce(jsonb_object_agg(x.origen, x.t), '{}')
        from (select origen, sum(n) as t from act where que = 'entrada' group by origen) x),
    'idiomas', (select coalesce(jsonb_object_agg(x.idioma, x.t), '{}')
        from (select idioma, sum(n) as t from act where que = 'entrada' group by idioma) x)
  );
$$;
revoke all on function public.resumen_visitas(integer) from public, anon, authenticated;
grant execute on function public.resumen_visitas(integer) to authenticated;

notify pgrst, 'reload schema';
