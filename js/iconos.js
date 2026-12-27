/* =========================================================
   iconos.js — Conjunto de iconos SVG (estilo línea).
   Se inyecta una sola vez como "sprite" y se usan así:
   <svg class="ico" aria-hidden="true"><use href="#i-casa"></use></svg>
   ========================================================= */
// Función que se ejecuta sola para no mezclar variables con otros archivos.
(function () {
  // Modo estricto: avisa de errores comunes.
  'use strict';
  // Objeto compartido donde se guardan las funciones útiles (aquí se agrega A.ico).
  const A = (window.Aura = window.Aura || {});
  // Catálogo de íconos: el nombre del ícono y el trazo (path) SVG que lo dibuja en una cuadrícula de 24 x
  // 24.
  const P = {
    casa: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    bolsa: 'M6 7h12l1 13H5z M9 7a3 3 0 0 1 6 0',
    carrito: 'M3 4h2l2.4 11h10.2l2-8H6.2 M9 20h.01 M17 20h.01',
    caja: 'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10',
    chat: 'M4 5h16v11H9l-5 4z',
    usuario: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0',
    grafico: 'M4 20v-8 M10 20V5 M16 20v-6 M22 21H2',
    mas: 'M12 5v14 M5 12h14',
    menos: 'M5 12h14',
    lista: 'M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01',
    descarga: 'M12 3v12 M7 10l5 5 5-5 M4 21h16',
    salir: 'M9 4H5v16h4 M16 8l4 4-4 4 M20 12H9',
    sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5',
    menu: 'M4 6h16 M4 12h16 M4 18h16',
    hoja: 'M5 19c0-9 5-14 15-14 0 10-5 15-14 15 M5 19l8-8',
    editar: 'M4 20h4L19 9l-4-4L4 16z',
    basura: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13',
    ojo: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    whatsapp: 'M3 21l1.6-5A9 9 0 1 1 8 19.4z M9 9c0 3 3 6 6 6l1-2-2-1-1 .8c-1-.4-2-1.4-2.4-2.4L11 10l-1-2z',
    ok: 'M5 12l5 5 9-10',
    flecha: 'M5 12h14 M13 6l6 6-6 6',
    alerta: 'M12 3l10 18H2z M12 10v5 M12 18h.01',
    escudo: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M9 12l2 2 4-4',
    rayo: 'M13 2L4 14h7l-1 8 9-12h-7z',
    pin: 'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    reloj: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2'
  };
  // Convierte cada ícono en un <symbol id='i-nombre'>: una pieza SVG reutilizable con trazo de color de
  // texto (currentColor).
  const simbolos = Object.keys(P).map(n =>
    `<symbol id="i-${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${P[n]}"/></symbol>`
  ).join('');
  // Envuelve todos los símbolos en un SVG de tamaño 0 (invisible). aria-hidden evita que los lectores de
  // pantalla lo lean.
  const sprite = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${simbolos}</svg>`;
  // Inserta el sprite al inicio de <body> para que cualquier <use href='#i-nombre'> lo encuentre.
  document.body.insertAdjacentHTML('afterbegin', sprite);

  /* Atajo para generar un icono dentro de plantillas de texto */
  // Devuelve el HTML de un ícono para usar dentro de textos de plantilla (ej. A.ico('carrito')). aria-
  // hidden: el ícono es decorativo.
  A.ico = (n, extra = '') => `<svg class="ico ${extra}" aria-hidden="true" focusable="false"><use href="#i-${n}"></use></svg>`;
})();
