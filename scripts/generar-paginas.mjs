#!/usr/bin/env node
/**
 * ════════════════════════════════════════════════════════════════
 * NAMNA — páginas del catálogo con el texto ya escrito
 *
 * ChatGPT, Claude y Perplexity leen el HTML tal como llega y no
 * ejecutan JavaScript: en la portada veían «Cargando piezas…» y ni una
 * joya. Este script lee el catálogo de Supabase y escribe:
 *
 *   publico/<idioma>/<joyas|jewelry|…>/<pieza>.html   una ficha por pieza
 *   publico/<idioma>/<joyas|jewelry|…>/index.html     la colección
 *   publico/index.html, publico/info.html             solo sus zonas marcadas
 *   publico/sitemap.xml y publico/llms.txt
 *
 *   node scripts/generar-paginas.mjs
 *
 * En producción lo lanza scripts/arrancar.mjs cada 15 minutos. Solo lee, con
 * la clave pública. Si algo falla no toca nada: se quedan las páginas de antes.
 * ════════════════════════════════════════════════════════════════
 */
import { readFileSync, writeFileSync, renameSync, mkdirSync, readdirSync, unlinkSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { T, PIEDRAS, TIPOS, ORO, nombrePiedra, etiquetaPiedra, titular } from './idiomas-fichas.mjs';

const SITIO = 'https://www.namnafine.com';
const WHATSAPP = '34695261649';
const CORREO = 'namnafine@gmail.com';
const MARCA = 'NAMNA Fine Jewelry';
const IDIOMAS = Object.keys(T);
const UE = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE'];
const TOPE_ECONOMICO = 300;
const MARCA_GENERADO = '<!-- Generado por scripts/generar-paginas.mjs. No editar a mano. -->';

// ── Utilidades ──
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const plano = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const slug = s => plano(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'producto';  // igual que en panel.html
const mayus = s => s.charAt(0).toUpperCase() + s.slice(1);
const num = s => Number(String(s).replace(',', '.'));
const ld = o => `<script type="application/ld+json">\n${JSON.stringify(o, null, 1).replace(/</g, '\\u003c')}\n</script>`;
const precio = (n, l) => new Intl.NumberFormat(T[l].locale, {
  style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);
const decimal = (n, l, d = 2) => new Intl.NumberFormat(T[l].locale, { minimumFractionDigits: d, maximumFractionDigits: 3 }).format(n);
const urlColeccion = l => `/${l}/${T[l].ruta}`;
const urlFicha = (p, l) => `${urlColeccion(l)}/${p.slug}`;
const waLink = txt => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(txt)}`;
const esFoto = u => /^https:\/\/[^\s"'<>]+$/.test(u || '');

function escribir(ruta, contenido) {
  if (existsSync(ruta) && readFileSync(ruta, 'utf8') === contenido) return 0;
  mkdirSync(dirname(ruta), { recursive: true });
  writeFileSync(ruta + '.tmp', contenido);
  renameSync(ruta + '.tmp', ruta);          // nunca se sirve un archivo a medias
  return 1;
}

// ── Leer la base ──
const cfg = readFileSync('publico/js/config.js', 'utf8');
const URL_SB = (cfg.match(/SUPABASE_URL:\s*'([^']+)'/) || [])[1];
const CLAVE = (cfg.match(/SUPABASE_ANON_KEY:\s*'([^']+)'/) || [])[1];
if (!URL_SB || !CLAVE) throw new Error('Falta SUPABASE_URL o SUPABASE_ANON_KEY en js/config.js');

async function leer(ruta) {
  const r = await fetch(`${URL_SB}/rest/v1/${ruta}`, {
    headers: { apikey: CLAVE, Authorization: `Bearer ${CLAVE}` }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`Supabase respondió ${r.status} en ${ruta.split('?')[0]}`);
  return r.json();
}
const [filas, filasTxt] = await Promise.all([leer('catalogo?select=*'), leer('textos?select=id,es,en')]);
if (!Array.isArray(filas) || !filas.length) throw new Error('El catálogo vino vacío: no se toca nada');
const textos = Object.fromEntries((filasTxt || []).map(t => [t.id, { es: t.es || '', en: t.en || t.es || '' }]));

// ── Entender cada pieza a partir de su descripción ──
function analizar(f) {
  const desc = String(f.descripcion_es || '');
  const [prosa, detalle = ''] = desc.split(/\n\s*(?:Detalles|Details)\s*\n/i);
  const todo = plano(`${f.id} ${f.nombre} ${prosa}`);
  const piedras = {};
  let peso = null, metal = '';

  for (const linea of detalle.split('\n')) {
    const m = linea.match(/^\s*[•\-*]?\s*([^:]+):\s*(.+?)\s*$/);
    if (!m) continue;
    const clave = plano(m[1]).trim(), valor = m[2];
    if (clave === 'metal') { metal = valor; continue; }
    if (/^peso( total)?$/.test(clave)) { const g = valor.match(/([\d.,]+)\s*g/i); if (g) peso = num(g[1]); continue; }
    for (const [tipo, d] of Object.entries(PIEDRAS)) {
      const en = clave.match(new RegExp(`\\b${d.raiz}(e?s)?\\b`));
      if (!en) continue;
      const x = piedras[tipo] ??= { tipo, n: null, ct: null, plural: false, natural: false };
      const ct = valor.match(/([\d.,]+)\s*ct/i), n = valor.match(/^\d+$/);
      if (ct) x.ct = num(ct[1]); else if (n) x.n = Number(n[0]);
      if (en[1] || (x.n ?? 0) > 1) x.plural = true;
      if (x.n === 1) x.plural = false;
      if (new RegExp(`${d.raiz}(e?s)? natural`).test(clave + ' ' + todo)) x.natural = true;
    }
  }
  const lista = Object.values(piedras).sort((a, b) => (a.tipo === 'diamante') - (b.tipo === 'diamante'));
  for (const x of lista) if (!x.plural && x.n === null) x.n = 1;
  if (lista.length === 1 && /forma de pera|talla pera|pear/.test(todo)) lista[0].pera = true;

  const cat = plano(f.categoria_es);
  const tipo = /pendiente|arete/.test(cat) ? 'pendientes' : /anillo/.test(cat) ? 'anillo'
    : /pulsera/.test(cat) ? 'pulsera' : /collar|colgante|dije/.test(cat) ? 'collar' : 'joya';
  const forma = /heart|corazon/.test(todo) ? 'corazon' : /moon|luna/.test(todo) ? 'luna'
    : /\bstar\b|estrella/.test(todo) ? 'estrella' : /cross|cruz/.test(todo) ? 'cruz'
    : /flower|floral|\bflor\b/.test(todo) ? 'flor' : '';
  // En las piezas sin piedras, la letra final del código es el color del oro (Y/R).
  const letra = !lista.length && String(f.id).match(/ ([YR])$/)?.[1];
  const color = /oro amarillo/.test(plano(desc)) || letra === 'Y' ? 'amarillo'
    : /oro rosa/.test(plano(desc)) || letra === 'R' ? 'rosa' : '';

  const prosaEn = String(f.descripcion_en || '').split(/\n\s*(?:Detalles|Details)\s*\n/i)[0];
  const p = {
    id: String(f.id), nombre: String(f.nombre || f.id), slug: slug(f.id),
    precio: Number(f.precio) > 0 ? Number(f.precio) : null,
    stock: f.stock === null || f.stock === undefined ? null : Number(f.stock),
    fotos: (f.imagenes || []).filter(esFoto), minis: f.miniaturas || [],
    prosa: { es: prosa.trim().replace(/\s+/g, ' '), en: prosaEn.trim().replace(/\s+/g, ' ') },
    metal, oro18: /oro/.test(plano(metal)) && /18/.test(metal), peso, piedras: lista, tipo, forma, color,
    fecha: String(f.actualizado_en || '').slice(0, 10)
  };
  p.mini = i => esFoto(p.minis[i]) ? p.minis[i] : p.fotos[i];
  // Sin oro de 18k confirmado en la ficha no se afirma: queda el tipo de pieza a secas.
  p.titulo = Object.fromEntries(IDIOMAS.map(l => [l, mayus(p.oro18 ? titular(p, l) : TIPOS[p.tipo][l])]));
  return p;
}
const vistos = new Set();
const piezas = filas.map(analizar).filter(p => p.fotos.length && !vistos.has(p.slug) && vistos.add(p.slug));
if (!piezas.length) throw new Error('Ninguna pieza tiene foto: no se toca nada');

// ── Condiciones: solo lo que dicen los textos de la dueña ──
const envioTxt = plano(textos['TXT-010']?.es), devTxt = plano(textos['TXT-011']?.es);
const plazo = envioTxt.match(/(\d+)\s*(?:a|-|–)\s*(\d+)\s*dias/);
const cond = {
  gratis: /gratis|gratuito/.test(plano(textos['TXT-001']?.es)) && /\b(ue|eu)\b|union europea/.test(plano(textos['TXT-001']?.es)),
  plazo: plazo ? [Number(plazo[1]), Number(plazo[2])] : null,
  dias: Number(devTxt.match(/(\d+)\s*dias/)?.[1]) || null,
  pct: Number(devTxt.match(/(\d+)\s*%/)?.[1]) || null,
  garantia: /defectos de fabricacion/.test(plano(textos['TXT-046']?.es))
};
const fraseEnvio = l => cond.gratis && cond.plazo ? T[l].envio(...cond.plazo) : cond.gratis ? T[l].envioGratis + '.' : '';
const fraseDevolucion = l => cond.dias ? T[l].devolucion(cond.dias, cond.pct) : '';

const politicaDevolucion = cond.dias && {
  '@type': 'MerchantReturnPolicy', applicableCountry: UE,
  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: cond.dias,
  returnMethod: 'https://schema.org/ReturnByMail', returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
  itemCondition: 'https://schema.org/NewCondition', ...(cond.pct ? { restockingFee: cond.pct } : {})
};
const datosEnvio = cond.gratis && {
  '@type': 'OfferShippingDetails',
  shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'EUR' },
  shippingDestination: { '@type': 'DefinedRegion', addressCountry: UE },
  ...(cond.plazo ? { deliveryTime: { '@type': 'ShippingDeliveryTime',
    transitTime: { '@type': 'QuantitativeValue', minValue: cond.plazo[0], maxValue: cond.plazo[1], unitCode: 'DAY' } } } : {})
};
const tienda = {
  '@context': 'https://schema.org', '@type': 'OnlineStore', '@id': `${SITIO}/#tienda`, name: MARCA,
  alternateName: ['NAMNA', 'NAMNA Jewelry'], url: `${SITIO}/`, logo: `${SITIO}/Logo-namna2.png`,
  image: `${SITIO}/assets/hero_jewelry.webp`, description: null, email: CORREO, telephone: `+${WHATSAPP}`,
  address: { '@type': 'PostalAddress', addressCountry: 'ES' },
  areaServed: { '@type': 'AdministrativeArea', name: 'European Union' },
  currenciesAccepted: 'EUR', paymentAccepted: 'Bank transfer, card',
  contactPoint: { '@type': 'ContactPoint', telephone: `+${WHATSAPP}`, contactType: 'sales', availableLanguage: ['es', 'en'] },
  sameAs: ['https://instagram.com/namnafine'],
  ...(politicaDevolucion ? { hasMerchantReturnPolicy: politicaDevolucion } : {})
};

// ── Piezas comunes de las páginas ──
const alternos = rutas => [...IDIOMAS.map(l => [l, rutas(l)]), ['x-default', rutas('en')]]
  .map(([h, u]) => `    <link rel="alternate" hreflang="${h}" href="${SITIO}${u}">`).join('\n');

function pagina({ l, ruta, titulo, desc, imagen, tipoOg, datos, cuerpo, pieza }) {
  const t = T[l];
  return `<!DOCTYPE html>
${MARCA_GENERADO}
<html lang="${l}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(titulo)}</title>
    <meta name="description" content="${esc(desc)}">
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
    <meta name="theme-color" content="#3B4643">
    <link rel="canonical" href="${SITIO}${ruta(l)}">
${alternos(ruta)}
    <meta property="og:title" content="${esc(titulo)}">
    <meta property="og:description" content="${esc(desc)}">
    <meta property="og:type" content="${tipoOg}">
    <meta property="og:url" content="${SITIO}${ruta(l)}">
    <meta property="og:image" content="${esc(imagen)}">
    <meta property="og:site_name" content="${MARCA}">
    <meta property="og:locale" content="${t.locale.replace('-', '_')}">
    <meta name="twitter:card" content="summary_large_image">
${datos.map(ld).join('\n')}
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,400&amp;family=DM+Sans:ital,wght@0,300;0,400;0,500;0,700;1,400&amp;display=swap">
    <link rel="stylesheet" href="/css/styles.css">
    <link rel="stylesheet" href="/css/fichas.css">
    <link rel="icon" href="/Logo-namna2.png" type="image/png">
</head>
<body${pieza ? ` data-pieza="${esc(pieza)}"` : ''}>
    ${cond.gratis ? `<div class="announcement-bar">${esc(t.envioGratis)}</div>` : ''}
    <header class="main-header" id="main-header">
        <div class="header-container">
            <a href="/" class="brand-logo"><img src="/Logo-namna2.png" alt="NAMNA"></a>
            <nav class="fichas-idiomas" aria-label="Languages">
${IDIOMAS.map(x => `                <a href="${ruta(x)}" hreflang="${x}" lang="${x}" title="${T[x].nombre}"${x === l ? ' aria-current="page"' : ''}>${x.toUpperCase()}</a>`).join('\n')}
            </nav>
        </div>
    </header>
${cuerpo}
    <footer class="main-footer fichas-pie">
        <p><strong>${MARCA}</strong></p>
        <p><a href="${urlColeccion(l)}">${esc(t.ver)}</a> · <a href="/info#shipping-returns">${esc(t.info)}</a> · <a href="/privacidad">${esc(t.privacidad)}</a></p>
        <p><a href="https://wa.me/${WHATSAPP}">WhatsApp +34 695 261 649</a> · <a href="mailto:${CORREO}">${CORREO}</a> · <a href="https://instagram.com/namnafine">Instagram @namnafine</a></p>
    </footer>
    <script src="/js/config.js" defer></script>
    <script src="/js/medir.js" defer></script>
    <script src="/js/ficha.js" defer></script>
    <script src="/js/shield.js" defer></script>
</body>
</html>
`;
}

const migas = (l, ultimo) => {
  const t = T[l];
  const pasos = [[t.inicio, '/'], [t.coleccion, urlColeccion(l)], ...(ultimo ? [ultimo] : [])];
  return {
    html: `    <nav class="product-page-breadcrumb" aria-label="Breadcrumb"><div class="breadcrumb-container">
        ${pasos.map(([n, u], i) => i === pasos.length - 1 ? `<span class="breadcrumb-current">${esc(n)}</span>`
    : `<a href="${u}">${esc(n)}</a>`).join(' <span class="breadcrumb-separator">›</span> ')}
    </div></nav>`,
    datos: { '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: pasos.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITIO + u })) }
  };
};

const tarjeta = (p, l) => `            <article class="product-card visible">
                <div class="product-card-image"><a href="${urlFicha(p, l)}" class="product-card-link"><img src="${esc(p.mini(0))}" alt="${esc(p.titulo[l])}" loading="lazy" width="600" height="800"></a></div>
                <div class="product-card-info">
                    <h3 class="product-card-name"><a href="${urlFicha(p, l)}">${esc(p.nombre)}</a></h3>
                    <p class="fichas-resumen">${esc(p.titulo[l])}</p>
                    ${p.precio ? `<p class="product-card-price">${precio(p.precio, l)}</p>` : ''}
                </div>
            </article>`;

const filasDatos = (p, l) => {
  const t = T[l], filas = [];
  if (p.oro18) filas.push([t.metal, t.metalValor(mayus(ORO[p.color][l]))]);
  for (const x of p.piedras) {
    const ct = x.ct ? `${decimal(x.ct, l)} ct${x.n === 1 ? '' : ' ' + t.total}` : '';
    filas.push([etiquetaPiedra(x.tipo, l, x.plural, x.natural, x.pera), [x.n ? t.unidades(x.n) : '', ct].filter(Boolean).join(' · ')]);
  }
  if (p.peso) filas.push([t.peso, `${decimal(p.peso, l)} g`]);
  filas.push([t.codigo, p.id]);
  return filas.filter(f => f[1]);
};

// ── Ficha de una pieza ──
function ficha(p, l) {
  const t = T[l], filas = filasDatos(p, l), titulo = p.titulo[l], agotado = p.stock !== null && p.stock <= 0;
  const conPrecio = p.precio ? precio(p.precio, l) : '';
  const resumen = [`${titulo}${conPrecio ? ', ' + conPrecio : ''}.`,
    ...filas.filter(f => ![t.metal, t.codigo].includes(f[0])).map(f => `${f[0]}: ${f[1]}.`),
    cond.gratis ? t.envioGratis + '.' : ''].filter(Boolean).join(' ');
  const url = SITIO + urlFicha(p, l);
  const producto = {
    '@context': 'https://schema.org', '@type': 'Product', '@id': `${url}#producto`, url,
    name: `${titulo} — ${p.nombre}`, sku: p.id, description: p.prosa[l] ? `${p.prosa[l]} ${resumen}` : resumen,
    image: p.fotos, brand: { '@type': 'Brand', name: MARCA }, category: TIPOS[p.tipo][l],
    ...(p.oro18 ? { material: ORO[p.color][l] } : {}),
    ...(p.peso ? { weight: { '@type': 'QuantitativeValue', value: p.peso, unitCode: 'GRM' } } : {}),
    additionalProperty: filas.map(([name, value]) => ({ '@type': 'PropertyValue', name, value })),
    ...(p.precio ? { offers: {
      '@type': 'Offer', url, price: p.precio, priceCurrency: 'EUR', itemCondition: 'https://schema.org/NewCondition',
      // Stock vacío = no se sabe si queda. No se afirma InStock sin tener el dato (igual que en producto.js).
      availability: 'https://schema.org/' + (p.stock === null ? 'LimitedAvailability' : agotado ? 'OutOfStock' : 'InStock'),
      seller: { '@id': `${SITIO}/#tienda`, '@type': 'OnlineStore', name: MARCA },
      ...(datosEnvio ? { shippingDetails: datosEnvio } : {}),
      ...(politicaDevolucion ? { hasMerchantReturnPolicy: politicaDevolucion } : {})
    } } : {})
  };
  const comunes = q => q.piedras.filter(x => p.piedras.some(y => y.tipo === x.tipo)).length + (q.tipo === p.tipo ? .5 : 0);
  const otras = piezas.filter(q => q !== p).sort((a, b) => comunes(b) - comunes(a)).slice(0, 4);
  const m = migas(l, [p.nombre, urlFicha(p, l)]);

  return pagina({
    l, ruta: x => urlFicha(p, x), titulo: `${titulo}${conPrecio ? ' · ' + conPrecio : ''} | NAMNA`, desc: resumen,
    imagen: p.fotos[0], tipoOg: 'product', datos: [producto, m.datos], pieza: p.id,
    cuerpo: `${m.html}
    <main class="product-page">
        <div class="product-detail">
            <div class="product-detail-gallery">
                <div class="product-detail-main-image"><img id="foto" src="${esc(p.fotos[0])}" alt="${esc(titulo)}" fetchpriority="high"></div>
                ${p.fotos.length > 1 ? `<div class="product-detail-thumbnails">
${p.fotos.map((f, i) => `                    <a href="${esc(f)}" class="fichas-mini"><img class="product-detail-thumb${i ? '' : ' active'}" src="${esc(p.mini(i))}" alt="${esc(p.nombre)} ${i + 1}" loading="lazy"></a>`).join('\n')}
                </div>` : ''}
            </div>
            <div class="product-detail-info">
                <h1 class="product-detail-name">${esc(p.nombre)}<span class="fichas-subtitulo">${esc(titulo)}</span></h1>
                ${conPrecio ? `<p class="product-detail-price">${conPrecio}</p>` : ''}
                ${p.stock !== null && p.stock <= 10 ? `<p class="product-detail-stock ${agotado ? 'muted' : 'warning'}">${esc(agotado ? t.agotado : t.quedan(p.stock))}</p>` : ''}
                ${p.prosa[l] ? `<div class="product-detail-description"><p>${esc(p.prosa[l])}</p></div>` : ''}
                <dl class="fichas-datos">
${filas.map(([a, b]) => `                    <div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('\n')}
                </dl>
                ${agotado ? '' : `<a class="modal-cta fichas-boton" href="${waLink(t.mensaje(p.nombre, p.id))}" target="_blank" rel="noopener">${esc(t.pedir)}</a>`}
                <p class="fichas-nota">${esc(t.atencion)}</p>
                <section class="fichas-condiciones">
                    <h2>${esc(t.condiciones)}</h2>
                    <ul>
${[fraseEnvio(l), t.comprar, fraseDevolucion(l), cond.garantia ? t.garantia : ''].filter(Boolean).map(x => `                        <li>${esc(x)}</li>`).join('\n')}
                    </ul>
                </section>
                ${p.fecha ? `<p class="fichas-nota">${esc(t.actualizado)} <time datetime="${p.fecha}">${new Date(p.fecha + 'T12:00:00Z').toLocaleDateString(t.locale, { dateStyle: 'long', timeZone: 'UTC' })}</time></p>` : ''}
            </div>
        </div>
        <section class="fichas-otras">
            <h2 class="section-title">${esc(t.mas)}</h2>
            <div class="products-grid">
${otras.map(q => tarjeta(q, l)).join('\n')}
            </div>
            <p class="fichas-centro"><a href="${urlColeccion(l)}">${esc(t.ver)}</a></p>
        </section>
    </main>`
  });
}

// ── Página de la colección ──
const conPrecio = piezas.filter(p => p.precio);
const rango = lista => { const n = lista.map(p => p.precio); return [Math.min(...n), Math.max(...n)]; };
const tienePiedra = tipo => conPrecio.filter(p => p.piedras.some(x => x.tipo === tipo));
const orden = ['rubi', 'diamante', ...Object.keys(PIEDRAS).filter(x => !['rubi', 'diamante'].includes(x))];
const todoOro = piezas.every(p => p.oro18);
const [minimo, maximo] = conPrecio.length ? rango(conPrecio) : [0, 0];
const nombreGrupo = (tipo, l) => {
  const x = conPrecio.flatMap(p => p.piedras.filter(y => y.tipo === tipo));
  return nombrePiedra(tipo, l, x.some(y => y.plural), x.every(y => y.natural));
};

function coleccion(l) {
  const t = T[l], completo = todoOro && tienePiedra('rubi').length && tienePiedra('diamante').length;
  // Sin rubí a la venta el título no puede prometerlo: se arma con lo que haya.
  const general = !todoOro ? t.coleccion : mayus(titular({ tipo: 'joya', forma: '', color: '',
    piedras: tienePiedra('diamante').length ? [{ tipo: 'diamante', plural: true, natural: true }] : [] }, l));
  const titulo = completo ? t.tituloSeo(precio(minimo, l)) : general;
  const intro = todoOro && conPrecio.length ? t.intro(piezas.length, precio(minimo, l), precio(maximo, l)) : '';
  const grupos = [
    ...orden.map(x => [tienePiedra(x), () => t.con(nombreGrupo(x, l))]),
    [conPrecio.filter(p => !p.piedras.length), () => t.soloOro],
    [conPrecio.filter(p => p.precio <= TOPE_ECONOMICO), () => t.hasta(precio(TOPE_ECONOMICO, l))]
  ].filter(g => g[0].length).map(([lista, n]) => [n(), [...lista].sort((a, b) => a.precio - b.precio)]);

  const faq = [
    ...(todoOro ? ['rubi', 'diamante'].filter(x => tienePiedra(x).length).map(x => {
      const g = tienePiedra(x), [a, b] = rango(g);
      return [t.p.cuanto(nombreGrupo(x, l)), t.p.cuantoR(g.length, precio(a, l), precio(b, l))];
    }) : []),
    ...(tienePiedra('diamante').length && tienePiedra('diamante').every(p => p.piedras.find(x => x.tipo === 'diamante').natural) ? [[t.p.natural, t.p.naturalR]] : []),
    ...(todoOro ? [[t.p.oro, t.p.oroR]] : []),
    ...(fraseEnvio(l) ? [[t.p.envio, fraseEnvio(l)]] : []),
    [t.p.compra, `${t.comprar} ${t.atencion}`],
    ...(fraseDevolucion(l) ? [[t.p.devolver, fraseDevolucion(l)]] : [])
  ];
  const m = migas(l);
  return pagina({
    l, ruta: urlColeccion, titulo: `${titulo} | NAMNA`, tipoOg: 'website', imagen: piezas[0].fotos[0],
    desc: [intro, cond.gratis ? t.envioGratis + '.' : ''].filter(Boolean).join(' '),
    datos: [
      { ...tienda, description: intro || MARCA },
      { '@context': 'https://schema.org', '@type': 'CollectionPage', url: SITIO + urlColeccion(l), name: titulo, inLanguage: l,
        mainEntity: { '@type': 'ItemList', numberOfItems: piezas.length,
          itemListElement: piezas.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: `${p.titulo[l]} — ${p.nombre}`, url: SITIO + urlFicha(p, l) })) } },
      { '@context': 'https://schema.org', '@type': 'FAQPage',
        mainEntity: faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) },
      m.datos],
    cuerpo: `${m.html}
    <main class="fichas-coleccion">
        <h1 class="section-title">${esc(completo ? t.h1 : general)}</h1>
        ${intro ? `<p class="fichas-intro">${esc(intro)}${cond.gratis ? ' ' + esc(t.envioGratis) + '.' : ''}</p>` : ''}
        <div class="products-grid">
${piezas.map(p => tarjeta(p, l)).join('\n')}
        </div>
        <section class="fichas-guia">
            <h2>${esc(t.guia)}</h2>
${grupos.map(([n, lista]) => `            <h3>${esc(n)} <small>(${lista.length}, ${esc(t.desde(precio(lista[0].precio, l)))})</small></h3>
            <ul>
${lista.map(p => `                <li><a href="${urlFicha(p, l)}">${esc(p.titulo[l])} (${esc(p.nombre)})</a>: ${precio(p.precio, l)}</li>`).join('\n')}
            </ul>`).join('\n')}
        </section>
        <section class="fichas-guia">
            <h2>${esc(t.preguntas)}</h2>
${faq.map(([a, b]) => `            <h3>${esc(a)}</h3>\n            <p>${esc(b)}</p>`).join('\n')}
        </section>
    </main>`
  });
}

// ── Zonas marcadas y textos de las páginas escritas a mano ──
function zona(html, nombre, dentro) {
  const re = new RegExp(`(<!-- GEN:${nombre} -->)[\\s\\S]*?(<!-- /GEN:${nombre} -->)`);
  if (!re.test(html)) throw new Error(`Falta la zona GEN:${nombre}`);
  return html.replace(re, (_, a, b) => `${a}\n${dentro}\n${b}`);
}
/** Pone en el HTML el mismo texto que js/app.js pondría después con [data-txt]. */
function ponerTextos(html, l, saltar = []) {
  return html.replace(/(<(\w+)\b[^>]*\bdata-txt="(TXT-\d+)"[^>]*>)([\s\S]*?)(<\/\2>)/g, (todo, abre, tag, id, dentro, cierra) => {
    const v = textos[id]?.[l];
    if (saltar.includes(id) || !v || new RegExp(`<${tag}\\b`).test(dentro)) return todo;
    return abre + esc(v).replace(/&#39;/g, '’') + cierra;
  });
}

const salida = new Map();
for (const l of IDIOMAS) {
  salida.set(`publico${urlColeccion(l)}/index.html`, coleccion(l));
  for (const p of piezas) salida.set(`publico${urlFicha(p, l)}.html`, ficha(p, l));
}

const introPortada = l => todoOro && conPrecio.length ? T[l].intro(piezas.length, precio(minimo, l), precio(maximo, l)) : '';
let portada = ponerTextos(readFileSync('publico/index.html', 'utf8'), 'en', ['TXT-026']);
portada = zona(portada, 'tienda', ld({ ...tienda, description: introPortada('en') || MARCA }));
portada = zona(portada, 'piezas', piezas.map(p => `            <article class="product-card visible" data-id="${esc(p.id)}" data-es="${urlFicha(p, 'es')}" data-en="${urlFicha(p, 'en')}">
                <div class="product-card-image"><a href="${urlFicha(p, 'en')}" class="product-card-link"><img src="${esc(p.mini(0))}" alt="${esc(p.titulo.en)}" loading="lazy"></a></div>
                <div class="product-card-info">
                    <p class="product-card-category">${esc(mayus(TIPOS[p.tipo].en))}</p>
                    <h3 class="product-card-name"><a href="${urlFicha(p, 'en')}">${esc(p.nombre)}</a></h3>
                    ${p.precio ? `<p class="product-card-price">€${p.precio.toLocaleString('en-US')}</p>` : ''}
                </div>
            </article>`).join('\n'));
portada = zona(portada, 'idiomas', `        <p class="en-only">${esc(introPortada('en'))}</p>
        <p class="es-only">${esc(introPortada('es'))}</p>
        <p>${IDIOMAS.map(l => `<a href="${urlColeccion(l)}" hreflang="${l}" lang="${l}">${T[l].nombre}: ${esc(T[l].coleccion)}</a>`).join(' · ')}</p>`);
salida.set('publico/index.html', portada);
let info = ponerTextos(readFileSync('publico/info.html', 'utf8'), 'es');
info = zona(info, 'tienda', ld({ '@context': 'https://schema.org', '@type': 'AboutPage', url: `${SITIO}/info`,
  name: `Sobre ${MARCA}`, mainEntity: { ...tienda, '@context': undefined, description: introPortada('es') || MARCA } }));
salida.set('publico/info.html', info);

const ultima = piezas.map(p => p.fecha).sort().at(-1);
const entrada = (u, fecha, rutas, fotos = []) => `  <url>\n    <loc>${SITIO}${u}</loc>${fecha ? `\n    <lastmod>${fecha}</lastmod>` : ''}${
  rutas ? IDIOMAS.map(l => `\n    <xhtml:link rel="alternate" hreflang="${l}" href="${SITIO}${rutas(l)}"/>`).join('') + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITIO}${rutas('en')}"/>` : ''}${
  fotos.map(f => `\n    <image:image><image:loc>${esc(f)}</image:loc></image:image>`).join('')}\n  </url>`;
salida.set('publico/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
${MARCA_GENERADO}
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[entrada('/', ultima), entrada('/info'),
  ...IDIOMAS.map(l => entrada(urlColeccion(l), ultima, urlColeccion)),
  ...piezas.flatMap(p => IDIOMAS.map(l => entrada(urlFicha(p, l), p.fecha, x => urlFicha(p, x), p.fotos.slice(0, 1))))].join('\n')}
</urlset>
`);

salida.set('publico/llms.txt', `# ${MARCA}

> ${introPortada('en') || MARCA}

- Online store based in Spain. No physical shop.
${[fraseEnvio('en'), T.en.comprar, fraseDevolucion('en'), cond.garantia ? T.en.garantia : '', T.en.atencion].filter(Boolean).map(x => '- ' + x).join('\n')}
- Contact: WhatsApp +34 695 261 649, ${CORREO}, Instagram @namnafine

## Pieces

${piezas.map(p => `- [${p.nombre}](${SITIO}${urlFicha(p, 'en')}): ${p.titulo.en}${p.precio ? ', ' + precio(p.precio, 'en') : ''}${p.stock !== null && p.stock <= 0 ? ' (sold out)' : ''}`).join('\n')}

## Collection by language

${IDIOMAS.map(l => `- [${T[l].nombre}](${SITIO}${urlColeccion(l)})`).join('\n')}

## More information

- [Shipping, returns, warranty and questions](${SITIO}/info)
`);

// ── Comprobar antes de escribir ──
for (const [ruta, texto] of salida) {
  if (ruta.endsWith('.html') && !texto.trimEnd().endsWith('</html>')) throw new Error(`${ruta} salió incompleta`);
  if (/>undefined<|>NaN|\[object Object\]|undefined ct/.test(texto)) throw new Error(`${ruta} contiene un dato roto`);
}
let cambios = 0;
for (const [ruta, texto] of salida) cambios += escribir(ruta, texto);

// Fichas de piezas que ya no están en el catálogo. Son copias generadas: el original sigue en la base.
let retiradas = 0;
for (const l of IDIOMAS) for (const f of readdirSync(`publico${urlColeccion(l)}`)) {
  const ruta = `publico${urlColeccion(l)}/${f}`;
  if (f.endsWith('.html') && !salida.has(ruta) && readFileSync(ruta, 'utf8').includes(MARCA_GENERADO)) { unlinkSync(ruta); retiradas++; }
}
console.log(`Páginas: ${piezas.length} piezas en ${IDIOMAS.length} idiomas · ${cambios} archivos cambiados · ${retiradas} retirados`);
