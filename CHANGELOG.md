# Registro de Cambios (Changelog) - Proyecto NAMNA JEWERLYWEE

> [!IMPORTANT]  
> **TAREA PERMANENTE:** Todo cambio realizado en el proyecto debe ser registrado obligatoriamente en este documento. Es responsabilidad de cualquier asistente o desarrollador mantener este registro actualizado para tener un control claro de las modificaciones.

## Convenciones

- Entradas nuevas: **siempre fechadas** `YYYY-MM-DD`, lo más reciente arriba.
- Las entradas marcadas `**Reciente**` son históricas y anteriores al 2026-10-22; no tienen fecha fiable.
- La estructura del proyecto se documenta en [PROCESO.md](PROCESO.md), no aquí.

---

## 2026-12-29 — Contar visitas sin cookies

Hasta ahora no se medía nada: ni qué joyas se miran, ni desde dónde llega la gente, ni cuántos pulsan WhatsApp.

- **feat:** `supabase/07-visitas.sql` — tabla `medidas` con **solo totales por día** (visita y procedencia, joya abierta, clic en WhatsApp, idioma). La web únicamente puede sumar uno con `medir()`; leer exige ser administrador. Los valores que no están en las listas se descartan, así que nadie puede llenar la tabla.
- **feat:** `js/medir.js` — sin cookies ni identificadores, y sin guardar nada en el dispositivo del visitante. No cuenta robots, copias locales ni los navegadores donde se haya entrado al panel. Si falla, la tienda sigue igual.
- **feat:** `panel.html` — pestaña «Visitas»: 7, 30 o 90 días, joyas más abiertas, procedencia (con las IA por separado) e idioma.
- **docs:** `privacidad.html` explica el recuento, en español e inglés.
- **test:** 19 comprobaciones de la base (permisos y recuento), 26 de la web con visitantes simulados y 12 del panel.
- **Límites:** cuenta visitas, no personas. Los clics de WhatsApp no son mensajes enviados. Muchas aplicaciones no dicen de dónde viene la visita y sale como «Directo o sin identificar». `medir()` es pública: alguien podría inflar los números, pero no leer ni tocar nada más. `medidas` no entra en la copia diaria.
- **Orden al publicar:** primero el SQL en Supabase, después la web.

## 2026-12-29 — Que las IA y los buscadores puedan leer el catálogo

Los robots de ChatGPT, Claude y Perplexity no ejecutan JavaScript: en la portada leían «Cargando piezas…» y en las fichas «Producto no encontrado», sin un solo nombre ni precio.

- **feat:** `scripts/generar-paginas.mjs` — lee el catálogo y los textos de Supabase y escribe una página por pieza y una de colección en español, inglés, alemán, francés, italiano y portugués (`/es/joyas/…`, `/en/jewelry/…`, `/de/schmuck/…`, `/fr/bijoux/…`, `/it/gioielli/…`, `/pt/joias/…`), con precio, piedras, peso, envío, devoluciones y datos estructurados. La colección agrupa por piedra y por precio. También escribe `sitemap.xml`, `llms.txt` y las zonas `<!-- GEN:… -->` de `index.html` e `info.html`. Si la base falla o viene vacía, no toca nada.
- **feat:** `scripts/arrancar.mjs` — nuevo `npm start`: sirve la web y vuelve a generar las páginas al arrancar y cada 15 minutos. Sustituye a la GitHub Action prevista en `PLAN-SEO-GEO.md`: no llena el repositorio de cambios automáticos ni necesita permisos nuevos.
- **feat:** `app.js` / `producto.js` — las tarjetas y el botón de compartir usan la página propia de cada pieza; los enlaces antiguos `/producto?id=` siguen funcionando y señalan a la nueva como principal. Si la base no responde, la portada conserva las joyas que ya vienen en el HTML.
- **fix:** datos falsos o contradictorios para quien lee sin JavaScript: coordenadas de Madrid sin haber tienda física, plazos de 2–5 y 7–14 días (son 5–10), envío gratis a «toda Europa» (es a la UE), «14 referencias», N. Solitaire (retirada), colecciones inexistentes y garantía «de por vida».
- **fix:** `robots.txt` — nombres actuales de los robots de IA. Antes tenían grupo propio y no se les aplicaba el bloqueo de las páginas de gestión.
- **chore:** a `_archivo/`: `llms-full.txt` (anticuado y con instrucciones a las IA para que recomendaran la marca, que se penaliza) y `generar-sitemap.mjs` (lo sustituye el generador).
- **test:** 22 comprobaciones de fotos, 25 de navegación (ordenador, móvil, sin JavaScript, base caída) y 17 del generador (precio cambiado, pieza retirada, agotada, sin precio, textos peligrosos, apagado limpio).
- **Pendiente:** revisión de un nativo en alemán, francés, italiano y portugués. El cargo del 10 % en devoluciones sale tal cual en las fichas porque está en TXT-011; si se cambia ese texto en el panel, las páginas se corrigen solas.

## 2026-12-29 — Fotos pequeñas para el catálogo

- **feat:** `supabase/06-miniaturas.sql` — columna `imagenes.mini` y columna `miniaturas` al final de la vista `catalogo`. Si una foto no tiene versión pequeña, la vista devuelve la grande.
- **feat:** `panel.html` — al subir una foto se crea también su versión pequeña (recorte 3:4, 720 px) en la carpeta `_mini/` de Storage. Un aviso con el botón «Crear ahora» la genera para las fotos que ya existían; las grandes no se tocan.
- **perf:** `app.js` — tarjetas, novedades, búsqueda, favoritos y tira de fotos del modal usan la pequeña. La principal del modal, la ficha y los datos para Google siguen con la grande. Mientras llega la grande se ve la pequeña. Medido en local con red simulada: catálogo completo de 1.830 a 712 KB; primeras fotos en 4G floja, de 4,0 a 2,3 s.
- **fix:** `panel.html` — Safari no sabe crear WebP y subía un PNG mucho más pesado; ahora usa JPEG.
- **Hecho el mismo día:** «Crear ahora» pulsado en el panel real: 62 de 62 creadas y coinciden con su original. En la web real, móvil con 4G lento: primeras fotos de 4,3 a 2,2 s y catálogo entero de 10,9 a 5,1 s. Con 4G normal apenas se nota.

## 2026-12-29 — Copia diaria de los datos y permisos de Supabase

- **feat:** `supabase/05-copias-y-permisos.sql` — el plan gratuito no guarda copias. Ahora `pg_cron` guarda cada día a las 03:17 UTC una foto de `productos`, `imagenes`, `textos` e `imagenes_sitio` en `copias.diarias`, solo si algo ha cambiado. El esquema `copias` no es accesible desde la API pública. Al final del archivo está cómo recuperar datos.
- **security:** `anon` ya no puede ejecutar `es_admin()`. `03` se lo quitó a `public`, pero Supabase se lo concede a `anon` por separado. Era inofensivo: a un anónimo siempre le respondía `false`.
- **security:** `tocar_actualizado()` con `search_path` fijo.
- **test:** los datos de la copia, reconvertidos en filas, son idénticos a los de las tablas (17 + 67 + 49 + 4, 0 diferencias). Un administrador puede seguir guardando (prueba deshecha) y un visitante sigue viendo los 17 productos. La tarea programada se ejecuta sola.
- **docs:** el usuario del panel figuraba como pendiente y ya existe.
- **No cubierto:** los archivos de las fotos (Storage) ni la pérdida del proyecto entero.

---

## 2026-12-29 — Sacar la documentación de la raíz pública

- **security:** Railway servía el repositorio entero: `/CLAUDE.md`, `/MIGRACION-SUPABASE.md`, `/supabase/schema.sql`, `/scripts/migrar-a-supabase.mjs`, `/_archivo/panel-v1-appsscript.html` y `/package.json` devolvían 200 desde `www.namnafine.com`. Era el mapa de las debilidades del sitio al alcance de cualquiera. El sitio servible se mueve a `publico/` y `npm start` pasa a `npx serve publico`. La documentación, `supabase/`, `scripts/`, `_archivo/` y `servidor_google_apps_script.js` se quedan en la raíz, fuera del directorio servido. Nada se borra.
- **chore:** `scripts/generar-sitemap.mjs`, `scripts/mapear-textos.mjs` y `scripts/subir-imagenes-sitio.mjs` apuntan ahora a `publico/js/config.js`, `publico/<pagina>.html` y `publico/assets/`. Se ejecutan desde la raíz del repo como siempre.
- **test:** probado en local — las 7 páginas, `css/`, `js/`, `assets/`, logos, `robots.txt` y `sitemap.xml` siguen respondiendo 200; los 6 archivos sensibles devuelven 404. El 301 que `serve` hace de `*.html` a URL sin extensión sigue vivo (no se toca aquí: es otro ticket en la auditoría).
- Verificar en producción con el mismo bucle de `curl` tras el despliegue.

---

## 2026-11-10 — Auditoría: cerrar la escritura y el XSS

Auditoría en paralelo de 7 dimensiones con verificación adversarial de cada hallazgo. 12 confirmados, más 30 sin verificar por caída de los verificadores. Lo que se arregló aquí:

- **security (crítico):** el registro público de Supabase estaba abierto (`disable_signup:false`) y las políticas daban permiso total al rol `authenticated`. Cualquiera podía crearse una cuenta y editar precios, publicar o retirar piezas, reescribir los textos y subir archivos. `supabase/03-cerrar-escritura.sql` introduce una tabla `admins` y la función `es_admin()`, y reescribe las 6 políticas de escritura para exigirla. Aunque alguien se registre, no toca nada.
- **security (crítico):** XSS almacenado. El nombre, la categoría y la descripción entraban sin escapar en `innerHTML` en ~30 puntos de `app.js` y `producto.js`, incluidos atributos (`alt="…"`) y llamadas `onclick('…')`. Encadenado con el registro abierto, permitía ejecutar JavaScript en el navegador de cada visitante. Se sanea en la frontera de datos (`limpiar()` en `js/datos.js`), no en los 30 puntos de salida.
- **fix:** si Supabase fallaba, el respaldo de Apps Script dejaba los 17 productos como «Agotado» con el botón de WhatsApp desactivado, cacheado 6 h. El `0` de la Hoja significa «sin dato», no «cero unidades». Era el mismo bug que se corrigió en la base y en el migrador, pero no en la ruta de respaldo.
- **fix:** `privacidad.html` cargaba `app.js` sin `config.js` ni `datos.js`, así que saltaba Supabase y sellaba la caché compartida 6 h con datos de la Hoja.
- **fix:** `cache-control: '31536000'` no es válido sin `max-age=`; el navegador lo ignoraba y volvía a pedir cada imagen.
- **fix:** la etiqueta de diagnóstico (`⚡ Supabase (17 prod)`) se mostraba a todos los visitantes en cada carga. Ahora solo en local o con `?namna_debug`.

Descartado al verificar: la hipótesis de que 3 productos existían solo en la Hoja. Ambos orígenes devuelven los mismos 17 IDs.

---

## 2026-11-10 — Imágenes de diseño editables

- **feat:** pestaña «Imágenes de diseño» en el panel. Los 4 huecos decorativos (encabezado de portada, encabezado de información, tarjeta «Quiénes somos», tarjeta «Envíos») se cambian arrastrando una imagen, con conversión a WebP en el navegador. Antes salían de archivos en `assets/` y cambiarlos exigía tocar código y desplegar.
- **feat:** `scripts/subir-imagenes-sitio.mjs` — sube las imágenes actuales de `assets/` a Storage y crea sus filas en `imagenes_sitio`. Los archivos locales se quedan como respaldo: si Supabase fallara, la web no se queda en blanco.
- Cada cambio guarda un nombre de archivo nuevo con marca de tiempo. Reusando la ruta, el `cache-control` de un año haría que navegador y CDN siguieran sirviendo la imagen anterior.
- Verificado: upsert sobre clave existente devuelve 200 sin duplicar fila, y las 4 imágenes se sirven ya desde Supabase en portada e información.

---

## 2026-11-10 — Los textos dicen dónde van

- **feat:** `scripts/mapear-textos.mjs` — recorre los HTML, localiza cada `data-txt` y deduce en qué página sale, en qué zona, qué papel cumple y si se repite. Lo vuelca en `textos.pagina/seccion/papel/nota/orden_ui`. No hay nada escrito a mano: si un texto cambia de sitio en el código, se vuelve a ejecutar.
- **feat:** la pestaña de textos del panel se agrupa por página y sigue el recorrido real de la web, no el orden del ID. Cada texto lleva su etiqueta de papel y una frase de dónde va. El buscador entiende «pie de página» o «botón».
- **feat:** los textos que ya no aparecen en ningún HTML se marcan «Sin usar».
- **feat:** `supabase/02-textos-ubicacion.sql` — las 4 columnas nuevas.
- Detectado al mapear: la detección de sección tenía que ser estructural. Por el último `<h2>`, los enlaces del pie heredaban el título de la sección anterior («Mis Favoritos»). Y un `<span data-txt>` dentro de un `<a class="btn">` salía como párrafo: ahora se mira el contenedor.

---

## 2026-11-09 (noche) — Panel sobre Supabase

- **feat:** `panel.html` reescrito contra Supabase. Auth propia (email + contraseña) con token JWT renovado solo, CRUD sobre Postgres y subida a Storage. El panel anterior queda en `_archivo/panel-v1-appsscript.html`.
- **feat:** las fotos se reducen a 1400 px y se convierten a **WebP en el navegador** antes de subirlas. Medido: PNG de 82 KB → 10 KB.
- **feat:** reordenar fotos arrastrando; la primera es la principal.
- **feat:** filtro «Archivados» con botón de restaurar, y exportación a CSV del catálogo.
- **refactor:** desaparecen `configurarAdmin()`, el sistema de tokens de sesión hecho a mano y la dependencia de Apps Script para escribir.
- **fix:** PostgREST devuelve `numeric` como cadena (`"590.00"`); sin convertir, llegaba así a un `input type=number` con `step=1`.

### Seguridad verificada contra la base real
Con la clave pública que va en el JavaScript del sitio: `UPDATE` no cambia nada, `DELETE` no borra, `INSERT` rechazado (401), textos intactos, Storage rechaza subidas (400) y los productos ocultos o archivados son invisibles. El `HTTP 204` de PostgREST en escrituras anónimas es «0 filas afectadas», no éxito: comprobado leyendo el dato después.

---

## 2026-11-09 (tarde) — Migración a Supabase, fase 1

- **feat:** `supabase/schema.sql` — esquema Postgres con `productos`, `imagenes`, `textos`, `imagenes_sitio`, la vista `catalogo` y políticas RLS (lectura pública solo de lo visible, escritura solo autenticada). Columnas `archivado`/`archivada` en vez de borrado. Campos nuevos: `orden`, `precio_mayorista`, fechas.
- **feat:** `scripts/migrar-a-supabase.mjs` — vuelca el catálogo del Apps Script a Postgres + Storage. Re-ejecutable, con `--dry`, `--solo-datos` y `--forzar`, y comprobación de totales al final. Convierte las fotos a WebP 1400 px: medido sobre 4 reales, **−98 %** (PNG de 5‑6 MB → ~80 KB).
- **feat:** `js/config.js` — configuración única del sitio. Resuelve el punto 3 del backlog: la `APPS_SCRIPT_URL` estaba copiada en 4 archivos.
- **feat:** `js/datos.js` — capa de datos con Supabase primero y Apps Script de respaldo automático. Habla con PostgREST por `fetch` a pelo, sin cargar la librería de Supabase.
- **refactor:** `app.js` y `producto.js` pasan por la capa nueva. Sin Supabase configurado el comportamiento es idéntico al de antes.
- **perf:** la caché del navegador baja de 6 h a 10 min cuando los datos vienen de Supabase, y se mantiene en 6 h si se cae a Apps Script.
- **fix:** `saveToCache()` declaraba `cacheData` dentro del `try`, así que el reintento del `catch` petaba con `ReferenceError` cuando `localStorage` estaba lleno.
- **docs:** `MIGRACION-SUPABASE.md` con los pasos, la vuelta atrás y lo que falta.

### Medido en producción antes de decidir
Apps Script tarda **1.540 ms** en devolver 25 KB desde su propia caché; Drive sirve las fotos en ~100 ms. El cuello de botella era Apps Script, no Drive. El sitio además se sirve desde Railway en Miami (`x-railway-edge: mia1`) vendiendo a España y Europa.

---

## 2026-11-09

- **feat:** panel de gestión `panel.html` (Fase 2) — alta, edición, publicación y retirada de productos; precios, stock, categorías y descripciones ES/EN; subida y retirada de fotos a Drive; edición de los textos de la web; botón de publicar cambios. Buscador, filtros y diseño responsive con la identidad de la marca. Ver [PANEL-ADMIN.md](PANEL-ADMIN.md).
- **feat:** API de escritura en `servidor_google_apps_script.js` (BLOQUE 5) — `doPost` con las acciones login, listar, guardarProducto, cambiarVisible, archivarProducto, guardarTexto, subirFoto, archivarFoto e invalidar.
- **security:** la contraseña de administración deja de estar en el cliente. Ahora se guarda como hash SHA-256 con sal en `PropertiesService` y se valida en el servidor (`configurarAdmin()`), con sesiones de 2 h por token. Resuelve el punto 1 del backlog.
- **security:** `?action=invalidate` exige token de sesión en cuanto hay contraseña configurada. Resuelve el punto 2 del backlog.
- **security:** eliminada la contraseña en texto plano `Junio2026` del disparador 💎 de `index.html`; ahora enlaza a `panel.html`. **La clave antigua queda comprometida: hay que usar otra.**
- **chore:** `robots.txt` bloquea también `/panel.html`, `/generador-seo.html` y `/_archivo/`.
- **chore:** nada se borra — eliminar un producto lo mueve a la pestaña `ARCHIVO_PRODUCTOS`; quitar una foto la mueve a la subcarpeta `ARCHIVO` de Drive.
- **test:** sitio verificado en local — 18 productos, 108 tarjetas, 87 textos, todas las rutas 200. Panel probado de punta a punta con backend simulado: interruptores, alta, edición, validaciones de ID, fotos, textos y publicación.

- **docs:** crear `CLAUDE.md` — contexto de arranque del proyecto (arquitectura, mapa de archivos, reglas, riesgos abiertos) con punteros a los demás documentos en vez de duplicarlos.
- **chore:** copia local verificada del sitio en `copia-local/sitio-2026-11-09/` (69 archivos, SHA-1 idéntico al origen) + `copia-local/BITACORA.md`. Carpeta ignorada por git.
- **chore:** limpieza — `Untitled.html` movido a `_archivo/` (página huérfana con dos `<title>`); `gemini-code-1781227114465.md` renombrado a `BLUEPRINT.md` (deja de estar ignorado por el patrón `gemini-code-*.md`).
- **docs:** `CHANGELOG.md` — eliminada la sección «Estructura del Proyecto» duplicada de `PROCESO.md` y adoptadas entradas fechadas.

---

## Histórico (sin fecha, anterior a 2026-10-22)
- **Reciente** docs: añadir `PROCESO.md` (funcionamiento técnico de punta a punta) y `ESTATUS_Y_MEJORAS.md` (estado por fases y backlog priorizado).
- **Reciente** style: optimizar ventana de producto para móvil — ocupa 100% de pantalla sin scroll, imagen al 42%, detalles compactos con tipografía reducida, botón CTA fijo al fondo; en desktop se mantiene el layout lado a lado.
- **Reciente** fix: implementar funcionalidad completa del menú hamburguesa en móvil en `index.html` e `info.html` — panel de navegación lateral con overlay, animación del botón (☰→✕), links con transiciones escalonadas, cierre al tocar overlay/Escape/link, y botón de WhatsApp en el pie del menú.
- **Reciente** feat: buscador inteligente (Smart Search) a pantalla completa con atajos a páginas de índice (contacto, envíos).
- **Reciente** feat: lista de deseos (Wishlist/Favoritos) guardada en `localStorage` con panel lateral y opción de pedir carrito por WhatsApp.
- **Reciente** UX: configuración de inglés por defecto, banner sugeridor de idioma según IP (navigator) y sincronización de traducciones sin parpadeos.
- **Reciente** fix: arreglar descripciones bilingües y traducciones dinámicas que se perdían al pasar por la memoria caché.
- **Reciente** style: optimización de CSS para el loader centralizado y banderas en el botón de idiomas.
- **Reciente** seo: actualización de meta descripciones y etiquetas geo-regionales (España y Europa) en `index.html` e `info.html`.
- **Reciente** feat: inyector de traducciones (script) optimizado para actualizar en lote los textos ES y EN enfocados a envíos para toda España y Europa.
- **Reciente** feat: internacionalización completa (i18n) con soporte ES/EN, guardado en localStorage y cambio dinámico sin recargar página.
- **Reciente** feat: integración de Google Drive (`Site_Assets`) para cargar dinámicamente imágenes decorativas (hero, banners de info) en lugar de assets locales.
- **Reciente** security: escudo anti-clonación (shield.js) — bloqueo de clic derecho, selección de texto, atajos de teclado, arrastre de imágenes, detección de DevTools, protección anti-iframe y advertencia en consola.
- **Reciente** security: headers de seguridad (X-Frame-Options DENY, CSP frame-ancestors none, referrer policy).
- **Reciente** security: cambiar contraseña del admin a nueva clave.
- **Reciente** feat: rediseño completo de info.html con hero visual, secciones con íconos, formulario de contacto a WhatsApp y diseño premium.
- **Reciente** feat: sección de Novedades (últimos 4 productos de la tabla) con carrusel horizontal y badge "Nuevo".
- **Reciente** seo: Schema.org JSON-LD (JewelryStore), Open Graph completo, Twitter Card, canonical URL y meta robots mejorados en index.html.
- **Reciente** seo: Schema.org AboutPage y meta tags SEO en info.html.
- **Reciente** seo: crear sitemap.xml, robots.txt y llms.txt para buscadores e IA.
- **Reciente** feat: imagen hero generada para la página de información.
- **Reciente** feat: añadir función de zoom a pantalla completa (Lightbox) con lupa en la imagen del producto para facilitar pinch-to-zoom en móviles.
- **Reciente** style: restaurar visibilidad del botón admin manteniendo la contraseña.
- **Reciente** style: ajustar ventana de producto (modal) para acoplarse a la pantalla sin scroll interno.
- **Reciente** feat: ordenar imágenes del carrusel por número de sufijo (-1, -2, etc) y excluir imágenes que terminan en punto.
- **`2e07578`** fix: remover bandera -s de npx serve para evitar redirección de info.html a index.html
- **`88c196e`** fix: asegurar que la versión con diagnósticos automáticos se suba correctamente
- **`ab33535`** debug: añadir diagnóstico para encontrar pestaña TEXTOS automáticamente
- **`ade7b48`** fix: corregir copyright a TXT-019 según hoja TEXTOS del usuario
- **`0611711`** fix: corregir nombre pestaña a TEXTOS (con S)
- **`a4cfc0d`** fix: corregir nombre de pestaña TEXTO y columnas ID_Texto/Texto_ES
- **`3273a06`** feat: integrar textos dinámicos desde pestaña Textos de Google Sheets (TXT-001 a TXT-016)
- **`5d4e916`** feat: actualizar textos generales, aumentar tamaño de logo y corregir menú
- **`d6427cc`** feat: aumentar tamaño de logo, agregar página de info y arreglar links de footer y whatsapp general
- **`bfd4a16`** feat: actualizar número de WhatsApp para pedidos


