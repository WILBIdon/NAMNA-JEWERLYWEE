/**
 * Recuento anónimo de visitas. Avisa a la base de que sume uno al total del
 * día (supabase/07-visitas.sql). Sin cookies, sin identificadores y sin
 * guardar nada en el dispositivo de quien visita.
 *
 *   entrada   alguien llega desde fuera, y desde dónde
 *   ver       se abre una joya
 *   whatsapp  se pulsa para escribir
 *
 * Cárgalo después de config.js y antes de app.js o producto.js.
 */
(function () {
  'use strict';

  var C = window.NAMNA_CONFIG || {};
  var hechos = {};

  // El orden importa: gemini.google.com va antes que google, y copilot antes que bing.
  var ORIGENES = [
    ['chatgpt', /chatgpt|openai/],
    ['claude', /claude\.ai|^claude$/],
    ['gemini', /gemini\.google|^gemini$/],
    ['perplexity', /perplexity/],
    ['copilot', /copilot/],
    ['grok', /grok|(^|\.)x\.ai$/],
    ['otra-ia', /mistral\.ai|deepseek|(^|\.)meta\.ai$|(^|\.)you\.com$|(^|\.)poe\.com$/],
    ['google', /(^|\.)google(\.|$)/],
    ['bing', /(^|\.)bing(\.|$)/],
    ['buscador', /duckduckgo|ecosia|qwant|startpage|yandex|(^|\.)yahoo\.|search\.brave/],
    ['instagram', /instagram/],
    ['facebook', /facebook|(^|\.)fb\.|messenger\.com/],
    ['tiktok', /tiktok/],
    ['pinterest', /pinterest|(^|\.)pin\.it$/],
    ['whatsapp', /whatsapp|(^|\.)wa\.me$/],
    ['x', /(^|\.)(x|twitter)\.com$|(^|\.)t\.co$|^(x|twitter)$/]
  ];

  function clasificar(texto) {
    for (var i = 0; i < ORIGENES.length; i++) if (ORIGENES[i][1].test(texto)) return ORIGENES[i][0];
    return 'otro';
  }

  /** Desde dónde llega, o null si ya estaba dentro de la web. */
  function origen() {
    var sitio = '';
    try { sitio = new URL(document.referrer).hostname.toLowerCase(); } catch (e) { /* sin procedencia */ }
    if (/(^|\.)namnafine\.com$/.test(sitio)) return null;
    // ChatGPT y las campañas propias se identifican en el enlace.
    var campana = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase();
    if (campana) return clasificar(campana);
    if (sitio) return clasificar(sitio);
    var app = navigator.userAgent.match(/Instagram|FBA[NV]|musical_ly|TikTok/i);
    if (app) return /insta/i.test(app[0]) ? 'instagram' : /fba/i.test(app[0]) ? 'facebook' : 'tiktok';
    return 'directo';
  }

  function seCuenta() {
    if (!C.usaSupabase || !/(^|\.)namnafine\.com$/.test(location.hostname)) return false;   // ni en local ni en pruebas
    if (navigator.webdriver || /bot|crawl|spider|slurp|headless|lighthouse|preview/i.test(navigator.userAgent)) return false;
    // La marca la pone panel.html: las visitas de la dueña o el dueño no cuentan.
    try { return localStorage.getItem('namna_no_contar') !== '1'; } catch (e) { return true; }
  }

  function medir(que, pieza, desde) {
    try {
      var clave = que + '|' + (pieza || '');
      if (hechos[clave] || !seCuenta()) return;
      hechos[clave] = true;      // una vez por página abierta: un doble clic no cuenta dos
      fetch(C.SUPABASE_URL + '/rest/v1/rpc/medir', {
        method: 'POST',
        keepalive: true,         // llega aunque se cambie de página
        headers: { apikey: C.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ que: que, pieza: pieza || '', idioma: document.documentElement.lang || '', origen: desde || '' })
      }).catch(function () {});
    } catch (e) { /* medir nunca debe romper la tienda */ }
  }
  window.NAMNA_MEDIR = medir;

  var piezaDeLaPagina = document.body.dataset.pieza || '';

  document.addEventListener('click', function (e) {
    var enlace = e.target.closest && e.target.closest('a[href*="//wa.me/"]');
    if (enlace) medir('whatsapp', piezaDeLaPagina);
  }, true);

  function alCargar() {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var desde = !nav || nav.type === 'navigate' ? origen() : null;   // recargar o volver atrás no es otra visita
    if (desde) medir('entrada', '', desde);
    if (piezaDeLaPagina) medir('ver', piezaDeLaPagina);
  }
  if (document.readyState === 'complete') alCargar();
  else window.addEventListener('load', alCargar);
})();
