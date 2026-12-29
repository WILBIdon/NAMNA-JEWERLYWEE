/** Fichas y colecciones generadas: la página ya trae todo el texto, esto solo añade la galería. */
(function () {
  'use strict';

  // La portada solo existe en español e inglés: se recuerda el idioma con el que se llegó.
  var idioma = document.documentElement.lang;
  if (idioma === 'es' || idioma === 'en') {
    try { localStorage.setItem('namna_lang', idioma); } catch (e) { /* modo privado */ }
  }

  var foto = document.getElementById('foto');
  if (!foto) return;
  var marco = foto.parentElement;

  document.querySelectorAll('.fichas-mini').forEach(function (enlace) {
    enlace.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      var mini = enlace.querySelector('img');
      marco.style.background = 'center / cover no-repeat url("' + mini.src + '")';   // se ve algo mientras baja la grande
      foto.src = enlace.href;
      document.querySelectorAll('.product-detail-thumb.active').forEach(function (m) { m.classList.remove('active'); });
      mini.classList.add('active');
    });
  });

  marco.addEventListener('click', function () { marco.classList.toggle('fullscreen'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') marco.classList.remove('fullscreen'); });
})();
