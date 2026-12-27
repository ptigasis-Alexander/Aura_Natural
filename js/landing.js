/* =========================================================
   landing.js — Comportamiento de la página informativa
   ========================================================= */
// Función asíncrona que se ejecuta sola (así puede usar 'await').
(async function () {
  // Modo estricto: avisa de errores comunes.
  'use strict';
  // A = utilidades compartidas, CFG = ajustes y los atajos $, $$ y esc.
  const A = window.Aura, CFG = window.AURA_CONFIG, { $, $$, esc } = A;
  // Evita que el formulario recargue la página si se envía antes de que cargue este script.
  $$('form').forEach(f => f.addEventListener('submit', e => e.preventDefault())); // ver nota en acceso.js
  // Espera a que los datos de ejemplo estén creados.
  await A.listo;
  // Activa el botón de tema y la luz que sigue al cursor.
  A.iniciarTema(); A.luzTarjetas();

  /* Menú del encabezado en celular */
  // Botón hamburguesa y menú de navegación.
  const btn = $('#btnNav'), nav = $('#navPrincipal');
  // Al pulsar: abre o cierra el menú.
  btn.addEventListener('click', () => {
    // Agrega o quita la clase 'abierto' (el CSS muestra u oculta el menú) y guarda si quedó abierto.
    const ab = nav.classList.toggle('abierto');
    // Informa a lectores de pantalla si el menú está abierto y cambia el nombre del botón.
    btn.setAttribute('aria-expanded', String(ab)); btn.setAttribute('aria-label', ab ? 'Cerrar menú' : 'Abrir menú');
  });
  // Al elegir un enlace del menú, el menú se cierra.
  $$('a', nav).forEach(a => a.addEventListener('click', () => { nav.classList.remove('abierto'); btn.setAttribute('aria-expanded', 'false'); }));

  /* Cifras y productos destacados salen del inventario real */
  // Productos visibles para los clientes.
  const prods = A.productos.todos().filter(p => p.activo);
  // De ellos, los que tienen existencias.
  const disp = prods.filter(p => p.stock > 0);
  // Escribe cuántos productos hay en la cifra (data-valor); luego se anima hasta ese número.
  $('#cifProductos').dataset.valor = disp.length;
  // Cuenta las categorías distintas (Set no repite valores).
  $('#cifCategorias').dataset.valor = new Set(prods.map(p => p.categoria)).size;
  // Cifras que tienen un valor para animar.
  const cifras = $$('.cifra[data-valor]');
  // Anima cada número solo cuando aparece en pantalla (40% visible) y luego deja de vigilarlo.
  const o = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { A.contar(x.target); o.unobserve(x.target); } }), { threshold: .4 });
  // Empieza a vigilar cada cifra.
  cifras.forEach(c => o.observe(c));

  // Los 4 productos con más existencias (copia el arreglo con [...] para no cambiar el original).
  const dest = [...disp].sort((a, b) => b.stock - a.stock).slice(0, 4);
  // Dibuja una tarjeta por producto destacado; esc() limpia los textos. Si no hay productos muestra un
  // aviso.
  $('#destacados').innerHTML = dest.map((p, i) => `
    <article class="tarjeta dest elevable revelar" style="--i:${i}">
      <div class="dest-foto"><img src="${A.imagenProducto(p)}" alt="${esc(p.nombre)}" width="400" height="300" loading="lazy"></div>
      <div class="dest-info">
        <span class="insignia ${A.claseMarca(p.marca)}">${esc(p.marca)}</span>
        <h3>${esc(p.nombre)}</h3>
        <p class="texto-suave">${esc(p.categoria)} · ${esc(p.uso)}</p>
        <div class="precio">${A.dinero(p.precio)}</div>
      </div>
    </article>`).join('') || '<p class="vacio">Pronto tendremos productos disponibles.</p>';

  /* Datos de contacto desde config.js */
  // Escribe ciudad y horario desde config.js.
  $('#datCiudad').textContent = CFG.ciudad; $('#datHorario').textContent = CFG.horario;
  // Enlace del botón 'Escribir por WhatsApp' con un mensaje inicial.
  $('#datWA').href = A.enlaceWA('Hola, quiero más información sobre sus productos.');

  /* Fecha mínima del formulario = hoy */
  // La fecha de entrega no puede ser anterior a hoy.
  $('#cFecha').min = A.claveDia(new Date());

  /* Formulario de contacto → abre WhatsApp con el mensaje armado */
  // Al enviar el formulario de contacto.
  $('#formContacto').addEventListener('submit', e => {
    // Evita recargar la página.
    e.preventDefault();
    // Si hay campos inválidos, el navegador muestra los avisos y no sigue.
    const f = e.target; if (!f.checkValidity()) { f.reportValidity(); return; }
    // Lee todos los campos del formulario.
    const d = new FormData(f);
    // Arma el mensaje línea por línea.
    const lineas = ['Hola, soy ' + d.get('nombre') + '.', 'Marca de interés: ' + d.get('interes') + ' (' + d.get('tipo') + ').'];
    // Solo agrega cantidad y fecha si la persona las llenó.
    if (d.get('cantidad')) lineas.push('Cantidad aproximada: ' + d.get('cantidad'));
    if (d.get('fecha')) lineas.push('Fecha deseada: ' + d.get('fecha'));
    // Agrega el mensaje y los datos de contacto.
    lineas.push(d.get('mensaje'), 'Correo: ' + d.get('correo') + (d.get('telefono') ? ' · Tel: ' + d.get('telefono') : ''));
    // Une las líneas y abre WhatsApp con el texto ya escrito.
    A.abrirWA(lineas.join('\n'));
    // Aviso en pantalla y limpia el formulario.
    A.toast('Abriendo WhatsApp con tu mensaje…'); f.reset();
  });

  // Activa el botón de 'Cargar opiniones' (Fase 3).
  A.iniciarApi();
  // Activa la aparición suave de las secciones al hacer scroll.
  A.revelar();
})();
