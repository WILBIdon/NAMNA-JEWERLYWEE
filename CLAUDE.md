# NAMNA Fine Jewelry — contexto del proyecto

Catálogo de joyería **estático** (HTML + CSS + JS vanilla, sin build ni framework). El pedido se cierra por WhatsApp; no hay checkout. Alojado en Railway (`namnafine.com`), que hoy sirve desde Ashburn, Virginia.

**El sitio servible vive en `publico/`.** `npm start` → `scripts/arrancar.mjs` (sirve `publico/` y regenera las páginas cada 15 min). Todo lo que está fuera (documentación, `supabase/`, `scripts/`, `_archivo/`, `servidor_google_apps_script.js`, `package.json`) no se publica en internet.

**En migración de Google Sheets a Supabase.** Las dos rutas conviven y `js/datos.js` elige:

```
Supabase (Postgres + Storage)  ──┐
                                 ├─→ js/datos.js → app.js / producto.js → HTML → WhatsApp
Apps Script → Sheets + Drive  ───┘   (respaldo automático)
```

La ruta activa depende de si `SUPABASE_URL` está relleno en `js/config.js`. Vacío = todo por Apps Script, como siempre. Ver `MIGRACION-SUPABASE.md`.

## Mapa de archivos

| Archivo | Rol |
|---|---|
| `publico/index.html` | Portada y catálogo |
| `publico/producto.html?id=XXX` | Ficha individual (`publico/js/producto.js`) |
| `publico/info.html` | Info/contacto/FAQ — **106 KB, no leer entero** (ver abajo) |
| `publico/privacidad.html` | Legal |
| `publico/panel.html` | **Panel de gestión**: CRUD sobre Supabase, Auth propia, WebP al subir (`noindex`) |
| `publico/admin.html` | Panel antiguo: documentación y prueba de API (`noindex`) |
| `publico/generador-seo.html` | Generador de JSON-LD (`noindex`) |
| `publico/js/config.js` | **Configuración única.** Se carga antes que todo lo demás |
| `publico/js/datos.js` | **Capa de datos.** Supabase primero, Apps Script de respaldo |
| `publico/js/medir.js` | Recuento anónimo de visitas (`NAMNA_MEDIR`). Solo cuenta en `namnafine.com`; se ve en el panel, pestaña «Visitas» |
| `publico/js/app.js` (1310 ln) | Catálogo: carga, caché, i18n, render, wishlist, búsqueda. `CONFIG` al inicio |
| `publico/js/producto.js` (782 ln) | Ficha. **Duplica** carga/caché/i18n/`formatPrice` de `app.js` |
| `publico/js/shield.js` | Anti-clonación (clic derecho, selección, DevTools, anti-iframe) |
| `publico/css/styles.css` (2172 ln), `publico/css/wishlist_search.css` | Estilos |
| `publico/{es,en,de,fr,it,pt}/…` | **Generado, no editar.** Una página por pieza e idioma, con el texto ya escrito para buscadores e IA |
| `scripts/generar-paginas.mjs`, `scripts/idiomas-fichas.mjs` | Generador y sus textos en 6 idiomas. También escribe `sitemap.xml`, `llms.txt` y las zonas `<!-- GEN:… -->` y `data-txt` de `index.html` e `info.html` |
| `publico/robots.txt` | A mano. Los robots de IA van en el mismo grupo que `*` |
| `servidor_google_apps_script.js` (46 KB) | **Fuera de `publico/`.** Se pega en el editor de Apps Script. BLOQUE 5 = API de escritura del panel |

## Comandos

```bash
npm start         # sirve publico/ en http://localhost:3000 y regenera las páginas
npm run paginas   # solo regenerar las páginas desde Supabase
```

No hay tests, lint ni build. Sin `-s` en `serve`: esa bandera redirige `info.html` a `index.html`.

Los scripts de `scripts/` se ejecutan **desde la raíz del repo** y ya apuntan a `publico/...` para leer HTML, `js/config.js` y `assets/`. Si añades uno nuevo que lea del sitio, usa la misma convención.

## Reglas del proyecto

- **Todo cambio se registra en `CHANGELOG.md`.** Es obligatorio (lo dice el propio archivo). Fecha las entradas nuevas en `YYYY-MM-DD`; las antiguas dicen "Reciente" y no sirven para ordenar.
- La configuración vive **solo** en `js/config.js`. `app.js` y `producto.js` ya la leen de ahí; `admin.html` y `panel.html` todavía la llevan dentro.
- Nunca pongas la `service_role` key de Supabase en el frontend ni en el repo. En el navegador solo la `anon key`, que está protegida por RLS.
- Idioma por defecto: **EN**. Todo texto nuevo necesita par ES/EN.
- Caché doble de 6 h (servidor + navegador): un cambio en la hoja no se ve hasta refrescar caché desde `admin.html`.
- La copia local de trabajo vive en `copia-local/` (ignorada por git). **Excluirla de las búsquedas** o cada resultado sale duplicado.
- Las páginas generadas solo afirman lo que está en la base. El metal, las piedras y el peso salen de las líneas «• Clave: valor» de `descripcion_es`; una piedra nueva se añade en `PIEDRAS` (`scripts/idiomas-fichas.mjs`).
- `_archivo/` guarda archivos retirados. No se publica ni se enlaza; ignorar en búsquedas.

## Abierto y conocido

- Copias: `supabase/05-copias-y-permisos.sql` guarda los datos cada madrugada en `copias.diarias`. **No cubre los archivos de las fotos** ni la pérdida del proyecto; para eso hay que sacar una copia fuera a mano.
- El repositorio de GitHub es **público**: esta documentación se puede leer ahí aunque la web ya no la sirva. No escribir aquí nada que no deba verse.
- `admin.html` escribe en Google Sheets, que **ya no alimenta la web**. No usarlo para editar.
- La `sb_secret_` se compartió por chat durante la migración: conviene rotarla.
- Google Analytics y Meta Pixel, desactivados (IDs vacíos). Las visitas se cuentan con `js/medir.js`, sin cookies. No le añadas nada que identifique a una persona ni que se guarde en su dispositivo: `privacidad.html` promete que no lo hace.
- `panel.html` es estático: la página de login es pública aunque no se pueda entrar. Falta auth básica en el hosting.

## Seguridad — lo aprendido

- Escribir en la base exige estar en la tabla `admins`, no solo estar autenticado (`supabase/03-cerrar-escritura.sql`). El registro público de Supabase estuvo abierto: `authenticated` no es una credencial de confianza.
- Los datos de la base se sanean en `limpiar()` de `js/datos.js`, en la frontera. El catálogo se pinta con `innerHTML` en ~30 sitios, incluidos atributos y `onclick`: escapar en los puntos de salida es inviable sin olvidarse de alguno.
- Cualquier campo nuevo que venga de la base y acabe en el DOM debe pasar por `limpiar()`.

## Nada se borra

Regla del proyecto: las operaciones destructivas archivan en vez de eliminar. Productos → pestaña `ARCHIVO_PRODUCTOS`. Fotos → subcarpeta `ARCHIVO` de Drive. Archivos del repo → `_archivo/`. Mantener este criterio en cualquier función nueva.

## Documentación — leer solo la que haga falta

| Documento | Cuándo |
|---|---|
| `PROCESO.md` (5 KB) | Flujo de punta a punta: operador, servidor, navegador |
| `ESTATUS_Y_MEJORAS.md` (3 KB) | Estado por fases y backlog priorizado |
| `CHANGELOG.md` (5 KB) | Historial |
| `PLAN-SEO-GEO.md` (19 KB) | **Solo** en tareas de SEO/GEO — es el doc más caro |
| `BLUEPRINT.md` (5 KB) | Visión original del proyecto por fases |
| `MIGRACION-SUPABASE.md` (5 KB) | Estado y pasos de la migración a Postgres |
| `supabase/schema.sql` | Esquema y políticas RLS |
| `supabase/05-copias-y-permisos.sql` | Copia diaria y, al final, cómo recuperar datos |
| `supabase/06-miniaturas.sql` | Foto pequeña de las tarjetas (`imagenes.mini`, `catalogo.miniaturas`) |
| `supabase/07-visitas.sql` | Totales de visitas por día: tabla `medidas`, `medir()` y `resumen_visitas()` |
| `PANEL-ADMIN.md` (4 KB) | Puesta en marcha del panel y solución de problemas |
| `AUDITORIA-2026-11.md` (19 KB) | Backlog de la auditoría: 8 confirmados, 24 sin verificar |
| `copia-local/BITACORA.md` | Registro de la copia local y hallazgos de eficiencia |

## Economía de tokens

- `publico/info.html` (106 KB ≈ 27 k tokens) y `servidor_google_apps_script.js` (36 KB): localizar con `grep -n` y leer solo el rango con `sed -n 'A,Bp'`. Nunca `cat` completo.
- `publico/assets/` tiene cada imagen en `.png` y `.webp`; `publico/Fotos WEB Defaul/` son fotos de respaldo. No inspeccionarlas salvo que la tarea sea de imágenes.
- Para entender cualquier lógica del catálogo, `publico/js/app.js` es la fuente; `publico/js/producto.js` es su copia parcial.
