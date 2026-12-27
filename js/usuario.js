/* =========================================================
   usuario.js — Panel del CLIENTE
   Dashboard, catálogo con filtros, carrito, pedidos,
   contacto por WhatsApp y perfil.
   ========================================================= */
// Función asíncrona que se ejecuta sola (así puede usar 'await').
(async function () {
  // Modo estricto: avisa de errores comunes.
  'use strict';
  // A = utilidades compartidas, CFG = ajustes. Se sacan atajos: $ y $$ (buscar elementos), esc (texto
  // seguro), dinero, y los ayudantes claseEstado, estadoStock y kpi (están en utiles.js).
  const A = window.Aura, CFG = window.AURA_CONFIG, { $, $$, esc, dinero, claseEstado, estadoStock, kpi } = A;
  // Espera a que los datos de ejemplo estén creados.
  await A.listo;
  // Comprueba la sesión: 'yo' es el cliente actual. Si no hay sesión o es administrador, redirige al
  // acceso.
  const yo = A.exigirRol('usuario');
  // Si fue redirigido, detiene el script.
  if (!yo) return;

  // Productos visibles para los clientes (activos).
  const activos = () => A.productos.todos().filter(p => p.activo);

  /* =====================  CARRITO (estado)  ===================== */
  // El carrito del cliente: lista de {id del producto, cantidad}, cargada desde el almacenamiento.
  let carro = A.carrito.leer(yo.id);          // [{id, cant}]
  // Guarda el carrito y actualiza el contador del menú (con animación si rebote es true).
  function guardarCarro(rebote) { A.carrito.guardar(yo.id, carro); pintarCuentaCarrito(rebote); }
  // Une cada línea del carrito con los datos actuales del producto.
  function lineasCarro() {                    // une el carrito con los datos actuales del producto
    // Agrega el producto (p) a cada línea y descarta los que ya no existen o fueron ocultados.
    return carro.map(l => ({ ...l, p: A.productos.porId(l.id) })).filter(l => l.p && l.p.activo);
  }
  // Actualiza la insignia con la cantidad de unidades y el total en la barra superior.
  function pintarCuentaCarrito(rebote) {
    // ls = líneas válidas, n = unidades totales, total = dinero total.
    const ls = lineasCarro(), n = A.suma(ls, l => l.cant), total = A.suma(ls, l => l.cant * l.p.precio);
    // Muestra la insignia solo si hay unidades.
    const b = $('#cuentaCarrito'); b.hidden = n === 0; b.textContent = n;
    // Reinicia la animación 'rebote' (quitar clase, forzar recálculo con offsetWidth y volver a
    // agregarla).
    if (rebote) { b.classList.remove('cuenta-badge'); void b.offsetWidth; b.classList.add('cuenta-badge'); }
    // Muestra el total en dinero.
    $('#resumenCarrito').textContent = dinero(total);
  }
  // Agrega un producto al carrito (1 unidad por defecto).
  function agregar(id, cant = 1) {
    // Si el producto no existe o está oculto, no hace nada.
    const p = A.productos.porId(id); if (!p || !p.activo) return;
    // l = línea existente (si ya estaba en el carrito); actual = unidades que ya hay.
    const l = carro.find(x => x.id === id), actual = l ? l.cant : 0;
    // No permite superar el stock: muestra un aviso de error.
    if (actual + cant > p.stock) { A.toast('Solo quedan ' + p.stock + ' unidades de este producto.', 'error'); return; }
    // Suma a la línea existente o crea una línea nueva.
    if (l) l.cant += cant; else carro.push({ id, cant });
    // Guarda, actualiza el contador con rebote y avisa al usuario.
    guardarCarro(true); A.toast('Agregado al carrito: ' + p.nombre);
  }

  /* =====================  INICIO (dashboard)  ===================== */
  // Devuelve el HTML de la tarjeta de un producto (la usan Inicio y Productos). 'i' retrasa la animación
  // de cada tarjeta.
  function tarjetaProducto(p, i = 0) {
    // Estado del inventario: agotado, bajo u ok.
    const est = estadoStock(p);
    // Tarjeta: foto, insignia de marca, aviso de agotado/pocas unidades, nombre, precio y botones Detalle
    // y Agregar (deshabilitado si está agotado). Los aria-label dan nombre a cada botón para lectores de
    // pantalla.
    return `<article class="tarjeta prod elevable revelar" style="--i:${i % 6}" data-id="${esc(p.id)}">
      <div class="foto"><img src="${A.imagenProducto(p)}" alt="${esc(p.nombre)}" width="400" height="300" loading="lazy">
        <span class="insignia ${A.claseMarca(p.marca)}">${esc(p.marca)}</span>
        ${est === 'agotado' ? '<span class="insignia e-cancelado agotado">Agotado</span>' : est === 'bajo' ? '<span class="insignia e-pendiente agotado">Quedan ' + p.stock + '</span>' : ''}
      </div>
      <div class="info">
        <p class="meta">${esc(p.categoria)} · ${esc(p.uso)}</p>
        <h3>${esc(p.nombre)}</h3>
        <div class="precio">${dinero(p.precio)}</div>
        <div class="acciones">
          <button class="boton boton-vidrio boton-chico" type="button" data-accion="detalle" aria-label="Ver detalle de ${esc(p.nombre)}">Detalle</button>
          <button class="boton boton-primario boton-chico" type="button" data-accion="agregar" ${est === 'agotado' ? 'disabled' : ''} aria-label="Agregar ${esc(p.nombre)} al carrito">${A.ico('carrito')} Agregar</button>
        </div>
      </div></article>`;
  }

  // Dibuja la vista Inicio (dashboard del cliente).
  function pintarInicio() {
    // Mis pedidos, del más reciente al más antiguo.
    const mis = A.pedidos.deUsuario(yo.id).sort((a, b) => b.fecha.localeCompare(a.fecha));
    // Pedidos que no están cancelados.
    const validos = mis.filter(p => p.estado !== 'Cancelado');
    // Primer pedido que todavía no se entrega.
    const enCurso = mis.find(p => p.estado === 'Pendiente' || p.estado === 'Confirmado' || p.estado === 'En camino');
    // Unidades que hay ahora en el carrito.
    const unidades = A.suma(lineasCarro(), l => l.cant);
    // Cuatro tarjetas de indicadores; las tres primeras usan A.kpi (utiles.js) y la última es manual.
    $('#kpisUsuario').innerHTML =
      kpi('caja', 'celeste', 'Pedidos realizados', mis.length, validos.length + ' activos o entregados') +
      kpi('grafico', 'verde', 'Total comprado', A.suma(validos, p => p.total), 'Sin contar cancelados', 'data-dinero') +
      kpi('carrito', 'dorado', 'En tu carrito', unidades, unidades ? 'Listo para enviar' : 'Aún vacío') +
      `<article class="tarjeta kpi revelar"><span class="kpi-ico" style="--c:var(--morado)">${A.ico('rayo')}</span><div><p class="kpi-titulo">Pedido en curso</p><p class="kpi-valor" style="font-size:1.15rem">${enCurso ? esc(enCurso.estado) : 'Ninguno'}</p><p class="kpi-nota">${enCurso ? esc(enCurso.id) : 'Haz tu primera solicitud'}</p></div></article>`;
    // Anima los números de las tarjetas de 0 hasta su valor.
    $$('#kpisUsuario [data-valor]').forEach(A.contar);

    // Seguimiento (último pedido que no esté cancelado)
    // ult = último pedido no cancelado; pasos = etapas del seguimiento.
    const ult = validos[0], pasos = ['Pendiente', 'Confirmado', 'En camino', 'Entregado'];
    // Dibuja una lista ordenada con las etapas: hecho, actual (aria-current='step') o pendiente. Sin
    // pedidos muestra una invitación a comprar.
    $('#seguimiento').innerHTML = ult ? `<p class="texto-suave">Pedido <strong>${esc(ult.id)}</strong> · ${A.fecha(ult.fecha)} · ${dinero(ult.total)}</p>
      <ol class="seguimiento" aria-label="Estado del pedido ${esc(ult.id)}">${pasos.map((s, i) => { const k = pasos.indexOf(ult.estado); return `<li class="${i < k || (i === k && s === 'Entregado') ? 'hecho' : i === k ? 'actual' : ''}" ${i === k ? 'aria-current="step"' : ''}>${s}</li>`; }).join('')}</ol>`
      : '<p class="vacio">Todavía no tienes pedidos. ¡Haz el primero!</p><a class="boton boton-primario" href="#productos">Ver productos</a>';

    // Categorías
    // Colores e íconos de las tarjetas de categoría.
    const ps = activos(), colores = ['celeste', 'morado', 'dorado', 'verde'], icos = ['bolsa', 'sol', 'usuario', 'escudo'];
    // Un botón por categoría con la cantidad de productos.
    $('#cats').innerHTML = A.CATEGORIAS.map((c, i) => `<button class="tarjeta cat-btn elevable" type="button" data-cat="${esc(c)}" style="--c:var(--${colores[i % 4]})">${A.ico(icos[i % 4])}<strong>${esc(c)}</strong><small>${ps.filter(p => p.categoria === c).length} productos</small></button>`).join('');

    // Recomendados: los 4 con más existencias
    // Recomendados: los 4 productos con más existencias.
    $('#recomendados').innerHTML = [...ps].filter(p => p.stock > 0).sort((a, b) => b.stock - a.stock).slice(0, 4).map(tarjetaProducto).join('');
  }

  /* =====================  PRODUCTOS (catálogo + filtros)  ===================== */
  // Llena las listas de los filtros con las categorías, marcas y usos que existen.
  function llenarFiltros() {
    // Productos visibles.
    const ps = activos();
    // Rellena un <select> con las opciones (sin repetir y ordenadas) y conserva la opción elegida.
    const opc = (sel, lista) => { const s = $(sel), v = s.value; s.innerHTML = '<option value="">' + (sel === '#fUso' ? 'Todos' : 'Todas') + '</option>' + lista.map(x => `<option>${esc(x)}</option>`).join(''); s.value = v; };
    // Filtros de categoría, marca y uso.
    opc('#fCategoria', [...new Set(ps.map(p => p.categoria))].sort());
    opc('#fMarca', [...new Set(ps.map(p => p.marca))].sort());
    opc('#fUso', [...new Set(ps.map(p => p.uso))].sort());
  }
  // Dibuja el catálogo aplicando los filtros.
  function pintarCatalogo() {
    // Lee los valores de los filtros: texto, categoría, marca, uso y orden.
    const q = $('#fNombre').value.trim().toLowerCase(), c = $('#fCategoria').value, m = $('#fMarca').value, u = $('#fUso').value, o = $('#fOrden').value;
    // Deja solo los productos que cumplen todos los filtros (un filtro vacío no filtra).
    let l = activos().filter(p => (!q || p.nombre.toLowerCase().includes(q)) && (!c || p.categoria === c) && (!m || p.marca === m) && (!u || p.uso === u));
    // Ordena por precio ascendente, descendente o por nombre (A-Z, con reglas del español).
    l.sort((a, b) => o === 'menor' ? a.precio - b.precio : o === 'mayor' ? b.precio - a.precio : a.nombre.localeCompare(b.nombre, 'es'));
    // Mensaje de resultados (role='status' lo anuncia a lectores de pantalla).
    $('#resultado').textContent = l.length + (l.length === 1 ? ' producto encontrado' : ' productos encontrados');
    // Dibuja las tarjetas o un mensaje si no hay coincidencias.
    $('#catalogo').innerHTML = l.length ? l.map(tarjetaProducto).join('') : '<p class="vacio tarjeta">No hay productos con esos filtros. Prueba quitando alguno.</p>';
    // Activa la aparición suave de las tarjetas nuevas.
    A.revelar($('#catalogo'));
  }
  // Cada vez que cambia un filtro, vuelve a dibujar el catálogo.
  ['#fNombre', '#fCategoria', '#fMarca', '#fUso', '#fOrden'].forEach(s => $(s).addEventListener('input', pintarCatalogo));
  // Evita que pulsar Enter en el buscador recargue la página.
  $('#filtros').addEventListener('submit', e => e.preventDefault());

  // Abre la ventana con el detalle de un producto.
  function abrirDetalle(id) {
    // Busca el producto.
    const p = A.productos.porId(id); if (!p) return;
    const est = estadoStock(p);
    // Contenido de la ventana: imagen, insignias, nombre, descripción, precio y existencias, con botones
    // Cerrar y Agregar.
    $('#dpCuerpo').innerHTML = `
      <img src="${A.imagenProducto(p)}" alt="${esc(p.nombre)}" style="width:100%;border-radius:14px;aspect-ratio:16/10;object-fit:cover">
      <p style="margin-top:1rem"><span class="insignia ${A.claseMarca(p.marca)}">${esc(p.marca)}</span> <span class="insignia">${esc(p.categoria)}</span> <span class="insignia">${esc(p.uso)}</span></p>
      <h2 id="dpTitulo">${esc(p.nombre)}</h2>
      <p class="texto-suave">${esc(p.descripcion || 'Sin descripción.')}</p>
      <div class="precio" style="font:600 1.6rem var(--serif);color:var(--dorado);margin:0 0 1em">${dinero(p.precio)}</div>
      <p class="texto-suave">${est === 'agotado' ? 'Agotado por ahora.' : 'Disponibles: ' + p.stock + ' unidades.'}</p>
      <div class="fila fila-fin"><button class="boton boton-vidrio" data-cerrar type="button">Cerrar</button>
      <button class="boton boton-primario" type="button" data-detalle-agregar="${esc(p.id)}" ${est === 'agotado' ? 'disabled' : ''}>${A.ico('carrito')} Agregar al carrito</button></div>`;
    // Abre la ventana modal.
    $('#dlgProducto').showModal();
  }

  // Un solo escuchador para todas las tarjetas de producto y categorías
  document.addEventListener('click', e => {
    // Clic en una tarjeta de categoría.
    const cat = e.target.closest('[data-cat]');
    // Prepara el filtro con esa categoría, cambia a la vista Productos y dibuja el catálogo.
    if (cat) { llenarFiltros(); $('#fCategoria').value = cat.dataset.cat; location.hash = '#productos'; pintarCatalogo(); return; }
    // Clic en 'Agregar al carrito' dentro de la ventana de detalle.
    const da = e.target.closest('[data-detalle-agregar]');
    // Agrega el producto y cierra la ventana.
    if (da) { agregar(da.dataset.detalleAgregar); $('#dlgProducto').close(); return; }
    // Clic en un botón de una tarjeta de producto.
    const b = e.target.closest('.prod [data-accion]'); if (!b) return;
    // Id del producto de esa tarjeta.
    const id = b.closest('.prod').dataset.id;
    // Agrega al carrito o abre el detalle según el botón.
    if (b.dataset.accion === 'agregar') agregar(id); else abrirDetalle(id);
  });

  /* =====================  CARRITO (vista)  ===================== */
  // Dibuja la vista Carrito.
  function pintarCarrito() {
    // Líneas válidas del carrito.
    const ls = lineasCarro();
    // Una fila por producto con foto, cantidad (botones - y +), subtotal y botón Quitar. Sin productos
    // muestra un mensaje.
    $('#lineasCarrito').innerHTML = ls.length ? ls.map(l => `
      <div class="linea" data-id="${esc(l.p.id)}">
        <img class="mini-foto" src="${A.imagenProducto(l.p)}" alt="" width="56" height="56">
        <div><p><strong>${esc(l.p.nombre)}</strong></p><p class="texto-suave">${esc(l.p.marca)} · ${dinero(l.p.precio)} c/u</p></div>
        <div class="fin">
          <div class="cantidad" role="group" aria-label="Cantidad de ${esc(l.p.nombre)}">
            <button type="button" data-mod="-1" aria-label="Quitar una unidad">${A.ico('menos')}</button>
            <output aria-live="polite">${l.cant}</output>
            <button type="button" data-mod="1" aria-label="Agregar una unidad">${A.ico('mas')}</button>
          </div>
          <strong>${dinero(l.p.precio * l.cant)}</strong>
          <button class="boton boton-peligro boton-chico" type="button" data-quitar aria-label="Quitar ${esc(l.p.nombre)} del carrito">${A.ico('basura')} Quitar</button>
        </div>
      </div>`).join('') : '<p class="vacio">Tu carrito está vacío.<br><a class="boton boton-primario" href="#productos" style="margin-top:1rem">Explorar productos</a></p>';
    // Total del carrito.
    $('#totalCarrito').innerHTML = ls.length ? '<span>Total</span><span>' + dinero(A.suma(ls, l => l.cant * l.p.precio)) + '</span>' : '';
    // Desactiva los botones de pedido si el carrito está vacío.
    $('#btnEnviarPedido').disabled = $('#btnPedidoWA').disabled = !ls.length;
  }
  // Un solo escuchador para los botones - + y Quitar de todas las filas.
  $('#lineasCarrito').addEventListener('click', e => {
    // Fila donde ocurrió el clic.
    const fila = e.target.closest('.linea'); if (!fila) return;
    // id del producto, línea del carrito y producto.
    const id = fila.dataset.id, l = carro.find(x => x.id === id), p = A.productos.porId(id);
    // Quitar: elimina la línea del carrito.
    if (e.target.closest('[data-quitar]')) carro = carro.filter(x => x.id !== id);
    // Botones - y +: data-mod vale -1 o 1.
    else if (e.target.closest('[data-mod]')) {
      // Cambio de cantidad (+1 o -1).
      const d = parseInt(e.target.closest('[data-mod]').dataset.mod, 10);
      // No deja pasar del stock disponible.
      if (d > 0 && l.cant + 1 > p.stock) { A.toast('Solo quedan ' + p.stock + ' unidades.', 'error'); return; }
      // Aplica el cambio; si llega a 0, quita la línea.
      l.cant += d; if (l.cant <= 0) carro = carro.filter(x => x.id !== id);
    }
    // Guarda y vuelve a dibujar el carrito.
    guardarCarro(); pintarCarrito();
  });

  // Lee los datos de entrega del formulario.
  function datosEntrega() { const f = $('#formPedido'); return { nombre: f.nombre.value.trim(), telefono: f.telefono.value.trim(), ciudad: f.ciudad.value.trim(), direccion: f.direccion.value.trim(), pago: f.pago.value, notas: f.notas.value.trim() }; }
  // Arma el mensaje de WhatsApp con el pedido (num = número de solicitud si ya existe).
  function textoPedido(num) {
    // Líneas del carrito y datos de entrega.
    const ls = lineasCarro(), d = datosEntrega();
    // Encabezado, una línea por producto, total, nombre, dirección y forma de pago; se unen con saltos de
    // línea.
    return ['Hola, quiero ' + (num ? 'confirmar mi solicitud ' + num : 'hacer este pedido') + ' en ' + CFG.tienda + ':']
      .concat(ls.map(l => '• ' + l.cant + ' × ' + l.p.nombre + ' (' + l.p.marca + ') — ' + dinero(l.cant * l.p.precio)))
      .concat(['Total: ' + dinero(A.suma(ls, l => l.cant * l.p.precio)), 'Nombre: ' + (d.nombre || yo.nombre), 'Entrega: ' + (d.direccion || '—') + ', ' + (d.ciudad || '—'), 'Pago: ' + d.pago]).join('\n');
  }
  // Botón 'Consultar por WhatsApp': abre WhatsApp con el pedido sin registrarlo.
  $('#btnPedidoWA').addEventListener('click', () => { if (lineasCarro().length) A.abrirWA(textoPedido()); });

  // Al enviar la solicitud de compra.
  $('#formPedido').addEventListener('submit', e => {
    e.preventDefault();
    // f = formulario; err = párrafo de error (se oculta antes).
    const f = e.target, err = $('#errPedido'); err.hidden = true;
    // Si hay datos inválidos, el navegador los señala y no sigue.
    if (!f.checkValidity()) { f.reportValidity(); return; }
    try {
      const textoWA = textoPedido(); // se arma antes de vaciar el carrito
      // Crea el pedido: valida stock y descuenta inventario (almacen.js). Si falla lanza un error.
      const ped = A.pedidos.crear(yo, datosEntrega(), lineasCarro().map(l => ({ id: l.id, cant: l.cant })));
      // Vacía el carrito y refresca todas las vistas que dependen de los datos.
      carro = []; guardarCarro(); pintarCarrito(); pintarInicio(); pintarPedidos(); llenarFiltros(); pintarCatalogo();
      // Muestra la ventana de confirmación con opción de enviar por WhatsApp.
      mostrarConfirmacion(ped, textoWA.replace('hacer este pedido', 'confirmar mi solicitud ' + ped.id));
      // Limpia el campo de notas.
      f.notas.value = '';
    // Si algo falla (por ejemplo sin stock) muestra el error en el formulario.
    } catch (x) { err.textContent = x.message; err.hidden = false; }
  });
  // Ventana de 'Solicitud enviada'.
  function mostrarConfirmacion(ped, textoWA) {
    // Contenido: número, total y estado Pendiente, con botones Cerrar y Confirmar por WhatsApp.
    $('#dpedCuerpo').innerHTML = `<h2 id="dpedTitulo">¡Solicitud enviada!</h2>
      <p>Tu solicitud <strong>${esc(ped.id)}</strong> por <strong>${dinero(ped.total)}</strong> quedó registrada como <span class="insignia e-pendiente">Pendiente</span>. Te contactaremos para coordinar la entrega.</p>
      <div class="fila fila-fin"><button class="boton boton-vidrio" data-cerrar type="button">Cerrar</button>
      <button class="boton boton-wa" type="button" id="btnConfWA">${A.ico('whatsapp')} Confirmar por WhatsApp</button></div>`;
    // Abre WhatsApp con el mensaje de confirmación.
    $('#btnConfWA').addEventListener('click', () => A.abrirWA(textoWA));
    // Abre la ventana y cambia a la vista Mis pedidos.
    $('#dlgPedido').showModal(); location.hash = '#pedidos';
  }

  /* =====================  MIS PEDIDOS  ===================== */
  // Dibuja la tabla de Mis pedidos.
  function pintarPedidos() {
    // Mis pedidos, del más reciente al más antiguo.
    const mis = A.pedidos.deUsuario(yo.id).sort((a, b) => b.fecha.localeCompare(a.fecha));
    // Tabla accesible: caption oculto, th con scope y botones Ver y Cancelar (este solo si está
    // Pendiente).
    $('#tablaPedidos').innerHTML = mis.length ? `<table class="tabla"><caption class="sr">Mis pedidos</caption>
      <thead><tr><th scope="col">N.º</th><th scope="col">Fecha</th><th scope="col">Artículos</th><th scope="col" class="num">Total</th><th scope="col">Estado</th><th scope="col" class="no-imprimir"><span class="sr">Acciones</span></th></tr></thead>
      <tbody>${mis.map(p => `<tr><th scope="row">${esc(p.id)}</th><td>${A.fecha(p.fecha)}</td><td>${A.suma(p.items, i => i.cant)}</td><td class="num">${dinero(p.total)}</td>
        <td><span class="insignia ${claseEstado(p.estado)}">${esc(p.estado)}</span></td>
        <td class="no-imprimir"><div class="fila"><button class="boton boton-vidrio boton-chico" type="button" data-ver="${esc(p.id)}">Ver</button>
        ${p.estado === 'Pendiente' ? `<button class="boton boton-peligro boton-chico" type="button" data-cancelar="${esc(p.id)}">Cancelar</button>` : ''}</div></td></tr>`).join('')}</tbody></table>`
      : '<p class="vacio">Aún no has hecho pedidos.</p>';
  }
  // Un solo escuchador para los botones Ver y Cancelar.
  $('#tablaPedidos').addEventListener('click', async e => {
    // v = botón Ver; c = botón Cancelar.
    const v = e.target.closest('[data-ver]'), c = e.target.closest('[data-cancelar]');
    // Ver: abre el detalle del pedido.
    if (v) verPedido(v.dataset.ver);
    // Cancelar: pide confirmación y, si acepta, cambia el estado a Cancelado.
    if (c && await A.confirmar('¿Cancelar la solicitud?', 'Se liberarán los productos reservados. Esta acción no se puede deshacer.', 'Sí, cancelar')) {
      // Cancelar devuelve las unidades al inventario.
      try { A.pedidos.cambiarEstado(c.dataset.cancelar, 'Cancelado'); A.toast('Solicitud cancelada.'); pintarPedidos(); pintarInicio(); } catch (x) { A.toast(x.message, 'error'); }
    }
  });
  // Abre el detalle de un pedido.
  function verPedido(id) {
    // Busca el pedido.
    const p = A.pedidos.porId(id); if (!p) return;
    // Contenido: estado, fecha, tabla de productos con total y datos de entrega.
    $('#dpedCuerpo').innerHTML = `<h2 id="dpedTitulo">Pedido ${esc(p.id)}</h2>
      <p><span class="insignia ${claseEstado(p.estado)}">${esc(p.estado)}</span> <span class="texto-suave">${A.fecha(p.fecha, true)}</span></p>
      <div class="tabla-caja"><table class="tabla" style="min-width:0"><thead><tr><th scope="col">Producto</th><th scope="col" class="num">Cant.</th><th scope="col" class="num">Subtotal</th></tr></thead>
      <tbody>${p.items.map(i => `<tr><td>${esc(i.nombre)}<br><small class="texto-suave">${esc(i.marca)}</small></td><td class="num">${i.cant}</td><td class="num">${dinero(i.precio * i.cant)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row" colspan="2">Total</th><td class="num"><strong>${dinero(p.total)}</strong></td></tr></tfoot></table></div>
      <dl><dt>Recibe</dt><dd>${esc(p.cliente)}</dd><dt>Teléfono</dt><dd>${esc(p.telefono)}</dd><dt>Dirección</dt><dd>${esc(p.direccion)}, ${esc(p.ciudad)}</dd><dt>Pago</dt><dd>${esc(p.pago)}</dd>${p.notas ? '<dt>Notas</dt><dd>' + esc(p.notas) + '</dd>' : ''}</dl>
      <div class="fila fila-fin"><button class="boton boton-vidrio" data-cerrar type="button">Cerrar</button></div>`;
    // Abre la ventana modal.
    $('#dlgPedido').showModal();
  }
  // Botón 'Descargar reporte (CSV)'.
  $('#btnCsvUsuario').addEventListener('click', () => {
    // Pedidos del cliente.
    const mis = A.pedidos.deUsuario(yo.id);
    // Sin pedidos no hay nada que descargar.
    if (!mis.length) { A.toast('Aún no tienes pedidos para descargar.', 'error'); return; }
    // Primera fila: títulos de las columnas.
    const filas = [['Pedido', 'Fecha', 'Producto', 'Marca', 'Cantidad', 'Precio unitario', 'Subtotal', 'Estado']];
    // Una fila por cada producto de cada pedido.
    mis.forEach(p => p.items.forEach(i => filas.push([p.id, A.fecha(p.fecha), i.nombre, i.marca, i.cant, i.precio.toFixed(2), (i.precio * i.cant).toFixed(2), p.estado])));
    // Descarga el archivo (utiles.js).
    A.descargarCSV('mis-pedidos-aura', filas); A.toast('Reporte descargado.');
  });
  // Abre el cuadro de impresión (se puede guardar como PDF).
  $('#btnImprimir').addEventListener('click', () => window.print());

  /* =====================  CONTACTO  ===================== */
  // Datos de contacto desde config.js.
  $('#cCiudad').textContent = CFG.ciudad; $('#cHorario').textContent = CFG.horario; $('#cCorreo').textContent = CFG.correoContacto;
  // Enlace de WhatsApp con el nombre del cliente.
  $('#cWA').href = A.enlaceWA('Hola, soy ' + yo.nombre + ' y quiero más información.');
  // Al enviar el formulario Escríbenos.
  $('#formContacto').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target; if (!f.checkValidity()) { f.reportValidity(); return; }
    // Abre WhatsApp con el asunto, el mensaje y el teléfono.
    A.abrirWA('Hola, soy ' + yo.nombre + '. Asunto: ' + $('#kAsunto').value + '\n' + $('#kMensaje').value + '\nMi teléfono: ' + (yo.telefono || '—'));
    A.toast('Abriendo WhatsApp…'); f.reset();
  });

  /* =====================  PERFIL  ===================== */
  // Rellena el formulario de perfil con los datos del cliente.
  function pintarPerfil() { $('#uNombre').value = yo.nombre; $('#uCorreo').value = yo.correo; $('#uTel').value = yo.telefono || ''; $('#uCiudad').value = yo.ciudad || ''; }
  // Al guardar los datos del perfil.
  $('#formPerfil').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target; if (!f.checkValidity()) { f.reportValidity(); return; }
    // Cambios: nombre, teléfono y ciudad (el correo no se puede cambiar).
    const c = { nombre: f.nombre.value.trim(), telefono: f.telefono.value.trim(), ciudad: f.ciudad.value.trim() };
    // Guarda en el almacenamiento y actualiza el objeto 'yo'.
    A.usuarios.actualizar(yo.id, c); Object.assign(yo, c);
    // Refresca el nombre en el menú.
    $$('[data-nombre-usuario]').forEach(x => { x.textContent = yo.nombre.split(' ')[0]; });
    A.toast('Datos actualizados.');
  });
  // Activa el verificador de la nueva contraseña.
  A.medidorClave($('#nClave'), $('#medidor'), $('#nivelClave'), $('#reglasClave'));
  // Al cambiar la contraseña.
  $('#formClave').addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target; if (!f.checkValidity()) { f.reportValidity(); return; }
    // Guarda el nuevo resumen (hash), limpia el formulario y avisa.
    await A.usuarios.cambiarClave(yo.id, $('#nClave').value); f.reset(); $('#nClave').dispatchEvent(new Event('input')); A.toast('Contraseña actualizada.');
  });

  /* =====================  ARRANQUE  ===================== */
  // Arranca el panel (utiles.js) y define qué dibujar al abrir cada vista.
  A.iniciarPanel(yo, id => {
    // Vista Inicio.
    if (id === 'inicio') pintarInicio();
    // Vista Productos: llena filtros y dibuja el catálogo.
    if (id === 'productos') { llenarFiltros(); pintarCatalogo(); }
    // Vista Carrito: dibuja las líneas.
    if (id === 'carrito') {
      pintarCarrito(); const f = $('#formPedido');
      // Si el formulario está vacío, lo rellena con los datos del cliente.
      if (!f.nombre.value) { f.nombre.value = yo.nombre; f.telefono.value = yo.telefono || ''; f.ciudad.value = yo.ciudad || ''; }
    }
    // Vista Mis pedidos.
    if (id === 'pedidos') pintarPedidos();
    // Vista Mi perfil.
    if (id === 'perfil') pintarPerfil();
  });
  // Al abrir la página: muestra el contador del carrito y activa el botón de opiniones de la API (Fase
  // 3).
  pintarCuentaCarrito(); A.iniciarApi();
})();
