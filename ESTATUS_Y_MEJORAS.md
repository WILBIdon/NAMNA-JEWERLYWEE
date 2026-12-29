# Estatus y Mejoras — NAMNA Fine Jewelry

_Última revisión: 10‑nov‑2026_

## 1. Estado por fase (según el blueprint)

| Fase | Descripción | Estado |
|---|---|---|
| **1** | Catálogo inteligente + sincronización Sheets/Drive | ✅ Completada (fase 1.5: galería de fotos hijas) |
| **2** | Panel de gestión propio (productos, precios, fotos, textos) | ✅ Completada — `panel.html` + API de escritura. Ver [PANEL-ADMIN.md](PANEL-ADMIN.md) |
| **2b** | Clientes y precios diferenciados (`Precio_Mayorista`) | ⏳ Pendiente |
| **3** | Control de stock e inventario (`Stock`) | 🟡 Columna leída, sin lógica en la web |
| **4** | Checkout automatizado + descuento de inventario | ⏳ Pendiente (hoy el pedido es por WhatsApp) |

## 2. Funcionalidades en producción
- ✅ Catálogo dinámico con caché doble (servidor 6 h + navegador 6 h) y respaldo directo a Sheets
- ✅ Página de producto individual (`producto.html?id=`) y galería
- ✅ Bilingüe ES/EN con sugeridor de idioma
- ✅ Buscador a pantalla completa y favoritos (wishlist) con pedido por WhatsApp
- ✅ Menú móvil, modal de producto optimizado para móvil
- ✅ SEO: metas geo (España/Europa), JSON‑LD de productos y FAQ, sitemap, `llms.txt`
- ✅ Panel `admin.html` (test API, refrescar caché, limpiar caché local) y `generador-seo.html`
- ✅ Escudo anti‑clonación (`shield.js`)
- ⚪ Analítica preparada pero **desactivada** (`GOOGLE_ANALYTICS_ID` y `META_PIXEL_ID` vacíos)

## 3. Mejoras recomendadas

### 🔴 Prioridad alta (seguridad / riesgos)
1. ~~**Contraseña del admin expuesta**~~ → ✅ **Resuelto 09‑nov‑2026.** Hash SHA‑256 con sal en `PropertiesService`, validado en el servidor. Pendiente del operador: ejecutar `configurarAdmin()` y volver a publicar la app web (ver `PANEL-ADMIN.md`). **La clave antigua `Junio2026` estuvo publicada en el código fuente: hay que cambiarla.**
2. ~~**Endpoint `?action=invalidate` público**~~ → ✅ **Resuelto 09‑nov‑2026.** Exige token de sesión en cuanto hay contraseña configurada.
3. **Configuración duplicada**: `APPS_SCRIPT_URL` y `SHEET_ID` repetidos en `app.js`, `producto.js` y `admin.html`. → Centralizar en un `js/config.js`.
4. **Respaldo directo a Sheets** obliga a que la hoja sea pública. → Valorar quitarlo o publicar solo una pestaña limitada.

### 🟡 Prioridad media (rendimiento / mantenimiento)
5. Código duplicado entre `app.js` y `producto.js` (carga, caché, i18n, `formatPrice`…). → Extraer módulo común.
6. ~~Limpiar archivos sobrantes~~ → ✅ **Hecho 09‑nov‑2026.** `Untitled.html` en `_archivo/`, `gemini-code-*.md` renombrado a `BLUEPRINT.md`.
7. ✅ (2026-12-29, `scripts/generar-paginas.mjs`) `sitemap.xml` tiene 6 URLs: generar URLs por producto (`producto.html?id=`) o páginas estáticas por producto para SEO real.
8. Mostrar **"Agotado"** cuando `Stock = 0` (adelanto de Fase 3).
9. Imágenes: servir siempre `.webp` con `<picture>` y `loading="lazy"`; eliminar los `.png` duplicados si no se usan.
10. Minificar CSS/JS para producción (`styles.css` tiene ~2.200 líneas).

### 🟢 Prioridad baja (crecimiento)
11. ✅ (2026-12-29, `js/medir.js`) Recuento propio de visitas sin cookies, en el panel → «Visitas». Google Analytics y Meta Pixel solo harían falta para anuncios, y exigirían banner de cookies.
12. Eventos de conversión: ✅ clic en WhatsApp y joya abierta. Faltan añadir a favoritos y búsqueda.
13. Fase 2: login ligero o código VIP para mostrar `Precio_Mayorista`.
14. Fase 4: pasarela de pago (Stripe/Redsys) con descuento de stock en la Hoja.
15. PWA (manifest + service worker) para uso offline e "instalar app".

## 3b. Auditoría del 10‑nov‑2026

Siete dimensiones auditadas en paralelo con verificación adversarial. **Cerrado ese día:** el registro
público de Supabase estaba abierto y las políticas daban permiso total a cualquier `authenticated`
(cualquiera podía registrarse y editar el catálogo); el XSS almacenado que eso permitía; el respaldo
que marcaba los 17 productos «Agotado»; la caché envenenada por `privacidad.html`; el `cache-control`
inválido; y la etiqueta de diagnóstico visible a los clientes.

**Lo que queda está en [AUDITORIA-2026-11.md](AUDITORIA-2026-11.md)** — 8 hallazgos confirmados y 24
sin verificar. Los tres primeros por impacto:

1. **Las 17 fichas de producto no tienen ruta rastreable** — las tarjetas son `<article>` con
   escuchadores de clic, no enlaces, y el sitemap no incluye ninguna. Las fichas ya están preparadas
   para indexarse; falta el camino hacia ellas.
2. 🟡 **Copias de seguridad** — desde el 29‑dic‑2026 los datos se copian cada madrugada
   (`supabase/05-copias-y-permisos.sql`). Falta automatizar la copia de las fotos fuera de Supabase.
3. **Las miniaturas del catálogo son las fotos a tamaño completo**: 1,47 MB de los 1,71 MB que pesa
   la portada.

## 4. Próximos pasos sugeridos
- [x] Corregir puntos 1 y 2 (seguridad) — hecho en el código; **falta desplegar el Apps Script** (`PANEL-ADMIN.md`)
- [ ] Crear `js/config.js` (punto 3) — ahora la `APPS_SCRIPT_URL` está en 4 sitios: `app.js`, `producto.js`, `admin.html` y `panel.html`
- [ ] Mostrar "Agotado" según stock (punto 8) — el panel ya permite editar el stock, falta que la web lo use
- [x] Contar visitas y clics en WhatsApp, sin cookies (punto 11)
- [ ] Proteger `/panel.html` con auth básica en el hosting
