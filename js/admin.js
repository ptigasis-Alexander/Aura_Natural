/* =========================================================
   admin.js — Panel del ADMINISTRADOR (dueño)
   Dashboard · Inventario · Registrar producto ·
   Solicitudes de compra · Reportes
   ========================================================= */
// Función asíncrona que se ejecuta sola (así puede usar 'await').
(async function () {
  // Modo estricto: avisa de errores comunes.
  'use strict';
  // A = utilidades compartidas, CFG = ajustes. Atajos: $ y $$ (buscar elementos), esc (texto seguro),
  // dinero y los ayudantes claseEstado, estadoStock y kpi (utiles.js).
  const A = window.Aura, CFG = window.AURA_CONFIG, { $, $$, esc, dinero, claseEstado, estadoStock, kpi } = A;
  // Espera a que los datos de ejemplo estén creados.
  await A.listo;
  // Comprueba la sesión: solo el administrador puede estar aquí; si no, redirige al acceso.
  const yo = A.exigirRol('admin');
  // Si fue redirigido, detiene el script.
  if (!yo) return;

  // Colores (variables CSS) para los gráficos.
  const colores = ['dorado', 'morado', 'celeste', 'verde', 'ambar'];
  // Pedidos que cuentan como venta: todos menos los cancelados.
  const vendibles = () => A.pedidos.todos().filter(p => p.estado !== 'Cancelado');

  // Actualiza el número de solicitudes pendientes en el menú.
  function actualizarInsignia() {
    // n = cantidad de pedidos pendientes; b = la insignia del menú.
    const n = A.pedidos.todos().filter(p => p.estado === 'Pendiente').length, b = $('#cuentaSolicitudes');
    // Muestra la insignia solo si hay pendientes.
    b.hidden = n === 0; b.textContent = n;
  }

  /* =====================  DASHBOARD  ===================== */
  // Dibuja la vista Dashboard.
  function pintarDashboard() {
    // Todos los productos, todos los pedidos y los pedidos que son venta (ok).
    const prods = A.productos.todos(), peds = A.pedidos.todos(), ok = vendibles();
    // Fecha de hoy como AAAA-MM-DD.
    const hoy = A.claveDia(new Date());
    // Suma de las ventas de hoy.
    const ventasHoy = A.suma(ok.filter(p => A.claveDia(p.fecha) === hoy), p => p.total);
    // activos = productos visibles; alertas = los que tienen stock igual o menor al mínimo.
    const activos = prods.filter(p => p.activo), alertas = activos.filter(p => p.stock <= p.minimo);
    // Cuatro indicadores: ventas totales, solicitudes pendientes, productos visibles y alertas de stock.
    $('#kpisAdmin').innerHTML =
      kpi('grafico', 'dorado', 'Ventas totales', A.suma(ok, p => p.total), 'Hoy: ' + dinero(ventasHoy), 'data-dinero') +
      kpi('lista', 'celeste', 'Solicitudes pendientes', peds.filter(p => p.estado === 'Pendiente').length, peds.length + ' solicitudes en total') +
      kpi('bolsa', 'verde', 'Productos visibles', activos.length, prods.length - activos.length + ' ocultos') +
      kpi('alerta', 'rojo', 'Alertas de stock', alertas.length, alertas.filter(p => p.stock === 0).length + ' agotados');
    // Anima los números de 0 a su valor.
    $$('#kpisAdmin [data-valor]').forEach(A.contar);

    // Ventas de los últimos 7 días (barras)
    // Los últimos 7 días (de hace 6 días hasta hoy).
    const dias = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
    // Ventas de cada día.
    const porDia = dias.map(d => ({ d, v: A.suma(ok.filter(p => A.claveDia(p.fecha) === A.claveDia(d)), p => p.total) }));
    // Mayor venta diaria (mínimo 1 para no dividir entre 0); sirve para calcular la altura de cada barra.
    const max = Math.max(1, ...porDia.map(x => x.v));
    // Dibuja las 7 barras: la altura va en la variable CSS --h (mínimo 3%).
    $('#barras7').innerHTML = porDia.map((x, i) => `<li style="--i:${i}"><span class="v">${A.dinero(x.v).replace('.00', '')}</span><span class="col" style="--h:${Math.max(3, x.v / max * 78)}%"></span><span class="d">${x.d.toLocaleDateString('es-EC', { weekday: 'short' })}</span></li>`).join('');

    // Ventas por categoría (dona con conic-gradient)
    // Ventas acumuladas por categoría.
    const porCat = {};
    // Suma precio x cantidad de cada ítem en la categoría de su producto ('Otros' si el producto ya no
    // existe).
    ok.forEach(p => p.items.forEach(i => { const pr = prods.find(x => x.id === i.id); const c = pr ? pr.categoria : 'Otros'; porCat[c] = (porCat[c] || 0) + i.precio * i.cant; }));
    // Categorías ordenadas de mayor a menor venta, y total general.
    const cats = Object.entries(porCat).sort((a, b) => b[1] - a[1]), tot = A.suma(cats, c => c[1]);
    // Acumulador para calcular dónde empieza y termina cada tramo de la dona.
    let acc = 0;
    // Cada tramo de la dona: color y porcentaje de inicio y fin.
    const tramos = cats.map((c, i) => { const ini = acc / tot * 100; acc += c[1]; return `var(--${colores[i % 5]}) ${ini}% ${acc / tot * 100}%`; });
    // Elemento del gráfico de dona.
    const dona = $('#dona');
    // Gradiente cónico (conic-gradient) con los tramos; sin ventas, un color liso.
    dona.style.setProperty('--grad', tot ? 'conic-gradient(' + tramos.join(',') + ')' : 'var(--borde)');
    // Texto del centro de la dona (total); el CSS lo muestra con attr(data-centro).
    dona.dataset.centro = dinero(tot).replace('.00', '');
    // Descripción en texto del gráfico para lectores de pantalla.
    dona.setAttribute('aria-label', 'Ventas por categoría: ' + cats.map(c => c[0] + ' ' + dinero(c[1])).join(', '));
    // Leyenda: color, categoría, dinero y porcentaje.
    $('#leyenda').innerHTML = cats.length ? cats.map((c, i) => `<li><i style="--c:var(--${colores[i % 5]})"></i>${esc(c[0])}<b>${dinero(c[1])} · ${Math.round(c[1] / tot * 100)}%</b></li>`).join('') : '<li class="texto-suave">Aún no hay ventas.</li>';

    // Últimas solicitudes
    // Las 5 solicitudes más recientes.
    $('#ultimas').innerHTML = [...peds].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 5).map(p => `<li><span class="avatar" aria-hidden="true">${esc(p.cliente.charAt(0).toUpperCase())}</span><div class="crece"><p><strong>${esc(p.id)}</strong> · ${esc(p.cliente)}</p><small>${A.fecha(p.fecha)} · ${dinero(p.total)}</small></div><span class="insignia ${claseEstado(p.estado)}">${esc(p.estado)}</span></li>`).join('') || '<li class="vacio">Sin solicitudes todavía.</li>';

    // Alertas de stock
    // Hasta 6 productos con stock bajo, con barra de progreso (roja si está agotado).
    $('#stockBajo').innerHTML = alertas.sort((a, b) => a.stock - b.stock).slice(0, 6).map(p => `<li><div class="fila"><span>${esc(p.nombre)}</span><strong>${p.stock === 0 ? 'Agotado' : p.stock + ' uds'}</strong></div><div class="progreso" style="--w:${Math.min(100, p.stock / Math.max(1, p.minimo * 2) * 100)}%;--c:var(--${p.stock === 0 ? 'rojo' : 'ambar'})"><i></i></div></li>`).join('') || '<li class="texto-suave">Todo el inventario está en buen nivel.</li>';

    // Estado de solicitudes
    // Mayor cantidad de pedidos en un solo estado (para las barras).
    const maxE = Math.max(1, ...A.ESTADOS.map(e => peds.filter(p => p.estado === e).length));
    // Color de la barra de cada estado.
    const col = { 'Pendiente': 'ambar', 'Confirmado': 'celeste', 'En camino': 'morado', 'Entregado': 'verde', 'Cancelado': 'rojo' };
    // Una barra por estado con su cantidad.
    $('#estados').innerHTML = A.ESTADOS.map(e => { const n = peds.filter(p => p.estado === e).length; return `<li><div class="fila"><span>${e}</span><strong>${n}</strong></div><div class="progreso" style="--w:${n / maxE * 100}%;--c:var(--${col[e]})"><i></i></div></li>`; }).join('');

    // Más vendidos
    // Unidades vendidas por producto.
    const un = {};
    // Suma las unidades de cada producto.
    ok.forEach(p => p.items.forEach(i => { un[i.nombre] = (un[i.nombre] || 0) + i.cant; }));
    // Los 5 productos más vendidos.
    $('#top').innerHTML = Object.entries(un).sort((a, b) => b[1] - a[1]).slice(0, 5).map((x, i) => `<li><span class="avatar" aria-hidden="true">${i + 1}</span><div class="crece"><p>${esc(x[0])}</p></div><strong>${x[1]} uds</strong></li>`).join('') || '<li class="texto-suave">Aún no hay ventas.</li>';
  }

  /* =====================  INVENTARIO  ===================== */
  // Llena el filtro de categorías del inventario.
  function llenarCategoriasFiltro() {
    // Categorías distintas, ordenadas; s es el select y v su valor actual.
    const cats = [...new Set(A.productos.todos().map(p => p.categoria))].sort(), s = $('#iCat'), v = s.value;
    // Reescribe las opciones y conserva la elegida.
    s.innerHTML = '<option value="">Todas</option>' + cats.map(c => `<option>${esc(c)}</option>`).join(''); s.value = v;
  }
  // Dibuja la tabla de inventario aplicando los filtros.
  function pintarInventario() {
    // Lee búsqueda, categoría y estado.
    const q = $('#iBuscar').value.trim().toLowerCase(), c = $('#iCat').value, e = $('#iEstado').value;
    // Deja los productos que cumplen: texto en nombre o marca, categoría y estado (stock bajo, agotado u
    // oculto).
    const l = A.productos.todos().filter(p => (!q || (p.nombre + ' ' + p.marca).toLowerCase().includes(q)) && (!c || p.categoria === c) &&
      (!e || (e === 'inactivo' ? !p.activo : e === 'agotado' ? p.stock === 0 : p.stock <= p.minimo)));
    // Tabla accesible: foto, nombre y marca, categoría, precio, stock con botones - y + (con aria-label),
    // estado y acciones Editar, Ocultar/Mostrar y Eliminar.
    $('#tablaInv').innerHTML = l.length ? `<table class="tabla"><caption class="sr">Inventario de productos</caption>
      <thead><tr><th scope="col">Producto</th><th scope="col">Categoría</th><th scope="col" class="num">Precio</th><th scope="col">Stock</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
      <tbody>${l.map(p => { const s = estadoStock(p); return `<tr data-id="${esc(p.id)}">
        <td><div class="fila" style="flex-wrap:nowrap"><img class="mini-foto" src="${A.imagenProducto(p)}" alt="" width="46" height="46"><div><strong>${esc(p.nombre)}</strong><br><span class="insignia ${A.claseMarca(p.marca)}">${esc(p.marca)}</span></div></div></td>
        <td>${esc(p.categoria)}<br><small class="texto-suave">${esc(p.uso)}</small></td>
        <td class="num">${dinero(p.precio)}</td>
        <td style="min-width:150px"><div class="stepper"><button class="boton boton-vidrio" type="button" data-stock="-1" aria-label="Restar una unidad de ${esc(p.nombre)}">${A.ico('menos')}</button><strong aria-live="polite" style="min-width:2.5rem;text-align:center">${p.stock}</strong><button class="boton boton-vidrio" type="button" data-stock="1" aria-label="Sumar una unidad a ${esc(p.nombre)}">${A.ico('mas')}</button></div>
          <div class="progreso" style="margin-top:.4rem;--w:${Math.min(100, p.stock / Math.max(1, p.minimo * 3) * 100)}%;--c:var(--${s === 'agotado' ? 'rojo' : s === 'bajo' ? 'ambar' : 'verde'})"><i></i></div></td>
        <td>${!p.activo ? '<span class="insignia">Oculto</span>' : s === 'agotado' ? '<span class="insignia e-cancelado">Agotado</span>' : s === 'bajo' ? '<span class="insignia e-pendiente">Stock bajo</span>' : '<span class="insignia e-entregado">Disponible</span>'}</td>
        <td><div class="fila">
          <button class="boton boton-vidrio boton-chico" type="button" data-accion="editar" aria-label="Editar ${esc(p.nombre)}">${A.ico('editar')}</button>
          <button class="boton boton-vidrio boton-chico" type="button" data-accion="visible" aria-label="${p.activo ? 'Ocultar' : 'Mostrar'} ${esc(p.nombre)}">${A.ico('ojo')}</button>
          <button class="boton boton-peligro boton-chico" type="button" data-accion="borrar" aria-label="Eliminar ${esc(p.nombre)}">${A.ico('basura')}</button></div></td></tr>`; }).join('')}</tbody></table>`
      : '<p class="vacio">No hay productos con esos filtros.</p>';
  }
  // Cada vez que cambia un filtro, vuelve a dibujar la tabla.
  ['#iBuscar', '#iCat', '#iEstado'].forEach(s => $(s).addEventListener('input', pintarInventario));
  // Evita que Enter en el buscador recargue la página.
  $('#filtrosInv').addEventListener('submit', e => e.preventDefault());
  // Lo mismo para el buscador de solicitudes.
  $('#filtrosSol').addEventListener('submit', e => e.preventDefault());

  // Un solo escuchador para todos los botones de la tabla.
  $('#tablaInv').addEventListener('click', async e => {
    // Fila donde ocurrió el clic.
    const fila = e.target.closest('tr[data-id]'); if (!fila) return;
    // id y producto de la fila, y el botón pulsado.
    const id = fila.dataset.id, p = A.productos.porId(id), b = e.target.closest('button'); if (!b || !p) return;
    // Botones - y +: ajusta el stock en 1.
    if (b.dataset.stock) { A.productos.ajustarStock(id, parseInt(b.dataset.stock, 10)); pintarInventario(); return; }
    // Editar: carga el producto en el formulario.
    if (b.dataset.accion === 'editar') { editarProducto(p); }
    // Ocultar o mostrar el producto a los clientes.
    if (b.dataset.accion === 'visible') { p.activo = !p.activo; A.productos.guardar(p); A.toast(p.activo ? 'Producto visible para los clientes.' : 'Producto oculto.'); pintarInventario(); }
    // Eliminar: pide confirmación y borra el producto (los pedidos antiguos conservan su registro).
    if (b.dataset.accion === 'borrar' && await A.confirmar('¿Eliminar "' + p.nombre + '"?', 'Se quitará del catálogo. Los pedidos anteriores conservan su registro.', 'Eliminar')) {
      A.productos.eliminar(id); A.toast('Producto eliminado.'); pintarInventario(); llenarCategoriasFiltro();
    }
  });

  /* =====================  REGISTRAR / EDITAR PRODUCTO  ===================== */
  let editando = null;       // id del producto que se edita (null = nuevo)
  let imagenActual = null;   // imagen en formato data URL (o null)
  // Formulario de registro y edición de productos.
  const f = $('#formProducto');

  // Llena las listas de sugerencias (marcas y usos) y el select de categorías.
  function listasAuxiliares() {
    // Productos actuales.
    const ps = A.productos.todos();
    // Marcas sugeridas: las fijas más las ya usadas (sin repetir).
    $('#listaMarcas').innerHTML = [...new Set([...A.MARCAS, ...ps.map(p => p.marca)])].map(m => `<option value="${esc(m)}">`).join('');
    // Usos sugeridos.
    $('#listaUsos').innerHTML = [...new Set([...A.USOS, ...ps.map(p => p.uso)])].map(m => `<option value="${esc(m)}">`).join('');
    // Categorías fijas más las ya usadas.
    const cats = [...new Set([...A.CATEGORIAS, ...ps.map(p => p.categoria)])];
    // Select de categoría y su valor actual.
    const sel = $('#prodCat'), v = sel.value;
    // Reescribe las opciones conservando la elegida.
    sel.innerHTML = '<option value="">Selecciona…</option>' + cats.map(c => `<option>${esc(c)}</option>`).join(''); sel.value = v;
  }
  // Actualiza la vista previa de la imagen.
  function pintarVistaImagen() {
    // Producto provisional para dibujar el relleno si no hay foto.
    const prev = { nombre: $('#prodNombre').value, categoria: $('#prodCat').value, imagen: imagenActual };
    // Muestra la foto subida o el dibujo de relleno.
    $('#vistaImagen').src = A.imagenProducto(prev);
    // El botón Quitar imagen solo aparece si hay foto.
    $('#btnQuitarImg').hidden = !imagenActual;
  }
  // Deja el formulario vacío, listo para un producto nuevo.
  function limpiarFormulario() {
    // Olvida lo que se editaba, borra la imagen y vacía los campos.
    editando = null; imagenActual = null; f.reset(); $('#errProducto').hidden = true;
    // Restaura el texto de la cabecera y oculta 'Cancelar edición'.
    $('#subReg').textContent = 'Completa los datos y sube una imagen.'; $('#btnCancelarEdicion').hidden = true;
    // Cambia el texto del botón (el último nodo del botón es su texto; el ícono se conserva).
    $('#btnGuardar').lastChild.textContent = ' Guardar producto'; listasAuxiliares(); pintarVistaImagen();
  }
  // Carga un producto en el formulario para editarlo.
  function editarProducto(p) {
    // Prepara las listas y recuerda qué producto se edita.
    listasAuxiliares(); editando = p.id; imagenActual = p.imagen || null;
    // Copia cada dato del producto a su campo.
    $('#prodNombre').value = p.nombre; $('#prodMarca').value = p.marca; $('#prodCat').value = p.categoria;
    // Uso, precio, stock y stock mínimo.
    $('#prodUso').value = p.uso; $('#prodPrecio').value = p.precio; $('#prodStock').value = p.stock; $('#prodMin').value = p.minimo;
    // Descripción y si está visible.
    $('#prodDesc').value = p.descripcion || ''; $('#prodActivo').checked = p.activo;
    // Cabecera y botones en modo edición.
    $('#subReg').textContent = 'Editando: ' + p.nombre; $('#btnCancelarEdicion').hidden = false;
    // Texto del botón en modo edición, y muestra la vista previa.
    $('#btnGuardar').lastChild.textContent = ' Guardar cambios'; pintarVistaImagen();
    // Cambia a la vista del formulario.
    location.hash = '#registrar';
  }
  // Pulsar "Nuevo producto" o el menú "Registrar producto" siempre empieza un formulario limpio
  // Los enlaces 'Nuevo producto' y 'Registrar producto' siempre empiezan un formulario limpio.
  $$('a[href="#registrar"]').forEach(a => a.addEventListener('click', () => { editando = null; }));
  // Cancelar la edición: limpia y vuelve al inventario.
  $('#btnCancelarEdicion').addEventListener('click', () => { limpiarFormulario(); location.hash = '#inventario'; });

  // Procesa una imagen elegida o arrastrada.
  async function tomarArchivo(archivo) {
    // La reduce (utiles.js) y la muestra; si falla, avisa con el motivo.
    try { imagenActual = await A.comprimirImagen(archivo); pintarVistaImagen(); A.toast('Imagen cargada.'); }
    catch (x) { A.toast(x.message, 'error'); }
  }
  // Cuando se elige un archivo con el selector.
  $('#prodImagen').addEventListener('change', e => { if (e.target.files[0]) tomarArchivo(e.target.files[0]); });
  // Zona de arrastrar y soltar.
  const zona = $('#zona');
  // Al arrastrar un archivo sobre la zona: evita la acción por defecto y la resalta.
  ['dragenter', 'dragover'].forEach(n => zona.addEventListener(n, e => { e.preventDefault(); zona.classList.add('arrastrando'); }));
  // Al salir o soltar: quita el resaltado.
  ['dragleave', 'drop'].forEach(n => zona.addEventListener(n, e => { e.preventDefault(); zona.classList.remove('arrastrando'); }));
  // Al soltar un archivo, lo procesa.
  zona.addEventListener('drop', e => { if (e.dataTransfer.files[0]) tomarArchivo(e.dataTransfer.files[0]); });
  // Quitar imagen: vuelve al dibujo de relleno.
  $('#btnQuitarImg').addEventListener('click', () => { imagenActual = null; $('#prodImagen').value = ''; pintarVistaImagen(); });
  // Si no hay foto, el relleno cambia de color al cambiar nombre o categoría.
  ['#prodNombre', '#prodCat'].forEach(s => $(s).addEventListener('input', () => { if (!imagenActual) pintarVistaImagen(); }));

  // Al guardar el producto.
  f.addEventListener('submit', e => {
    // Evita recargar la página; err = párrafo de error.
    e.preventDefault(); const err = $('#errProducto'); err.hidden = true;
    // Si hay datos inválidos, el navegador los señala y no sigue.
    if (!f.checkValidity()) { f.reportValidity(); return; }
    // Producto anterior si se está editando (para conservar su fecha de creación).
    const previo = editando ? A.productos.porId(editando) : null;
    // Producto con los datos del formulario: el precio se redondea a 2 decimales y stock y mínimo son
    // enteros.
    const p = {
      id: editando || A.nuevoId(), nombre: $('#prodNombre').value.trim(), marca: $('#prodMarca').value.trim(), categoria: $('#prodCat').value, uso: $('#prodUso').value.trim(),
      precio: Math.round(parseFloat($('#prodPrecio').value) * 100) / 100, stock: parseInt($('#prodStock').value, 10), minimo: parseInt($('#prodMin').value, 10),
      descripcion: $('#prodDesc').value.trim(), imagen: imagenActual, activo: $('#prodActivo').checked, creado: previo ? previo.creado : new Date().toISOString()
    };
    // Si no hubo espacio para guardar, muestra el error.
    if (!A.productos.guardar(p)) { err.textContent = 'No se pudo guardar: el navegador no tiene espacio. Prueba con una imagen más pequeña.'; err.hidden = false; return; }
    // Avisa, limpia el formulario y vuelve al inventario.
    A.toast(previo ? 'Producto actualizado.' : 'Producto registrado.'); limpiarFormulario(); location.hash = '#inventario';
  });

  /* =====================  SOLICITUDES  ===================== */
  // Dibuja la tabla de solicitudes de compra.
  function pintarSolicitudes() {
    // Texto de búsqueda y estado elegido.
    const q = $('#sBuscar').value.trim().toLowerCase(), est = $('#sEstado').value;
    // Filtra por estado y por número o cliente, del más reciente al más antiguo.
    const l = A.pedidos.todos().filter(p => (!est || p.estado === est) && (!q || (p.id + ' ' + p.cliente).toLowerCase().includes(q))).sort((a, b) => b.fecha.localeCompare(a.fecha));
    // Tabla accesible con un select para cambiar el estado, botón Ver y enlace de WhatsApp al cliente.
    $('#tablaSol').innerHTML = l.length ? `<table class="tabla"><caption class="sr">Solicitudes de compra</caption>
      <thead><tr><th scope="col">N.º</th><th scope="col">Cliente</th><th scope="col">Fecha</th><th scope="col" class="num">Total</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
      <tbody>${l.map(p => `<tr><th scope="row">${esc(p.id)}</th><td>${esc(p.cliente)}<br><small class="texto-suave">${esc(p.ciudad)} · ${esc(p.telefono)}</small></td><td>${A.fecha(p.fecha)}</td><td class="num">${dinero(p.total)}</td>
        <td><select class="estado-sel" data-estado="${esc(p.id)}" aria-label="Estado del pedido ${esc(p.id)}">${A.ESTADOS.map(s => `<option ${s === p.estado ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
        <td><div class="fila"><button class="boton boton-vidrio boton-chico" type="button" data-ver="${esc(p.id)}">Ver</button>
        <a class="boton boton-wa boton-chico" target="_blank" rel="noopener" href="${A.enlaceWA('Hola ' + p.cliente + ', te escribimos de ' + CFG.tienda + ' sobre tu solicitud ' + p.id + ' (estado: ' + p.estado + ').', A.telefonoWA(p.telefono))}" aria-label="Escribir por WhatsApp a ${esc(p.cliente)}">${A.ico('whatsapp')}</a></div></td></tr>`).join('')}</tbody></table>`
      : '<p class="vacio">No hay solicitudes con esos filtros.</p>';
  }
  // Opciones del filtro de estado.
  $('#sEstado').innerHTML = '<option value="">Todos</option>' + A.ESTADOS.map(s => `<option>${s}</option>`).join('');
  // Cada vez que cambia un filtro, vuelve a dibujar.
  ['#sBuscar', '#sEstado'].forEach(s => $(s).addEventListener('input', pintarSolicitudes));
  // Cuando el administrador cambia el estado de una solicitud.
  $('#tablaSol').addEventListener('change', e => {
    // Select cuyo valor cambió.
    const s = e.target.closest('[data-estado]'); if (!s) return;
    // Cambia el estado y ajusta el inventario (cancelar devuelve stock).
    try { A.pedidos.cambiarEstado(s.dataset.estado, s.value); A.toast('Estado actualizado a "' + s.value + '".'); }
    // Si no se puede (por ejemplo sin stock para reactivar), avisa.
    catch (x) { A.toast(x.message, 'error'); }
    // Refresca el contador del menú y la tabla.
    actualizarInsignia(); pintarSolicitudes();
  });
  // Botón Ver: abre el detalle.
  $('#tablaSol').addEventListener('click', e => { const v = e.target.closest('[data-ver]'); if (v) verPedido(v.dataset.ver); });
  // Abre el detalle de una solicitud.
  function verPedido(id) {
    // Busca la solicitud.
    const p = A.pedidos.porId(id); if (!p) return;
    // Contenido: estado, fecha, productos con total y datos del cliente.
    $('#dpedCuerpo').innerHTML = `<h2 id="dpedTitulo">Solicitud ${esc(p.id)}</h2>
      <p><span class="insignia ${claseEstado(p.estado)}">${esc(p.estado)}</span> <span class="texto-suave">${A.fecha(p.fecha, true)}</span></p>
      <div class="tabla-caja"><table class="tabla" style="min-width:0"><thead><tr><th scope="col">Producto</th><th scope="col" class="num">Cant.</th><th scope="col" class="num">Subtotal</th></tr></thead>
      <tbody>${p.items.map(i => `<tr><td>${esc(i.nombre)}<br><small class="texto-suave">${esc(i.marca)}</small></td><td class="num">${i.cant}</td><td class="num">${dinero(i.precio * i.cant)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row" colspan="2">Total</th><td class="num"><strong>${dinero(p.total)}</strong></td></tr></tfoot></table></div>
      <dl><dt>Cliente</dt><dd>${esc(p.cliente)}</dd><dt>Correo</dt><dd>${esc(p.correo)}</dd><dt>Teléfono</dt><dd>${esc(p.telefono)}</dd><dt>Entrega</dt><dd>${esc(p.direccion)}, ${esc(p.ciudad)}</dd><dt>Pago</dt><dd>${esc(p.pago)}</dd>${p.notas ? '<dt>Notas</dt><dd>' + esc(p.notas) + '</dd>' : ''}</dl>
      <div class="fila fila-fin"><button class="boton boton-vidrio" data-cerrar type="button">Cerrar</button></div>`;
    // Abre la ventana modal.
    $('#dlgPedido').showModal();
  }

  /* =====================  REPORTES  ===================== */
  // Pedidos dentro del rango de fechas elegido (sin fechas, todos).
  function pedidosPeriodo() {
    // Fechas desde y hasta.
    const d = $('#rDesde').value, h = $('#rHasta').value;
    // Compara el día del pedido con el rango.
    return A.pedidos.todos().filter(p => { const k = A.claveDia(p.fecha); return (!d || k >= d) && (!h || k <= h); });
  }
  // Dibuja el resumen del periodo.
  function pintarResumen() {
    // l = pedidos del periodo; ok = sin cancelados; ing = ingresos.
    const l = pedidosPeriodo(), ok = l.filter(p => p.estado !== 'Cancelado'), ing = A.suma(ok, p => p.total);
    // Filas del resumen: cantidad, ingresos, ticket promedio, unidades y un conteo por estado.
    const filas = [['Solicitudes en el periodo', l.length], ['Ingresos (sin cancelados)', dinero(ing)], ['Ticket promedio', dinero(ok.length ? ing / ok.length : 0)], ['Unidades vendidas', A.suma(ok, p => A.suma(p.items, i => i.cant))]]
      .concat(A.ESTADOS.map(e => ['Estado: ' + e, l.filter(p => p.estado === e).length]));
    // Tabla accesible del resumen.
    $('#resumenRep').innerHTML = '<table class="tabla" style="min-width:0"><caption class="sr">Resumen del periodo</caption><tbody>' + filas.map(r => `<tr><th scope="row">${esc(r[0])}</th><td class="num">${esc(r[1])}</td></tr>`).join('') + '</tbody></table>';
  }
  // Recalcula el resumen al cambiar las fechas.
  ['#rDesde', '#rHasta'].forEach(s => $(s).addEventListener('input', pintarResumen));
  // Abre el cuadro de impresión (se puede guardar como PDF).
  $('#btnImprimirRep').addEventListener('click', () => window.print());
  // Restablecer datos de ejemplo.
  $('#btnReiniciar').addEventListener('click', async () => {
    // Pide confirmación porque borra todo.
    if (!await A.confirmar('¿Restablecer los datos?', 'Se borrarán los productos, pedidos y clientes de este navegador y volverán los datos de ejemplo.', 'Restablecer')) return;
    // Borra y vuelve a crear los datos de ejemplo; recarga la página para verlos.
    await A.reiniciarDatos(); A.toast('Datos restablecidos.'); setTimeout(() => location.reload(), 700);
  });
  document.addEventListener('click', e => {
    // Clic en uno de los botones 'Descargar CSV'.
    const b = e.target.closest('[data-reporte]'); if (!b) return;
    // tipo = reporte pedido; prods = productos; ped = pedidos del periodo.
    const tipo = b.dataset.reporte, prods = A.productos.todos(), ped = pedidosPeriodo();
    // Aquí se armará la tabla del reporte.
    let filas;
    if (tipo === 'inventario') {
      // Reporte de inventario: una fila por producto.
      filas = [['Producto', 'Marca', 'Categoría', 'Uso', 'Precio', 'Stock', 'Stock mínimo', 'Visible']].concat(prods.map(p => [p.nombre, p.marca, p.categoria, p.uso, p.precio.toFixed(2), p.stock, p.minimo, p.activo ? 'Sí' : 'No']));
    } else if (tipo === 'pedidos') {
      // Reporte de solicitudes del periodo.
      filas = [['Pedido', 'Fecha', 'Cliente', 'Teléfono', 'Ciudad', 'Dirección', 'Pago', 'Artículos', 'Total', 'Estado']].concat(ped.map(p => [p.id, A.fecha(p.fecha), p.cliente, p.telefono, p.ciudad, p.direccion, p.pago, A.suma(p.items, i => i.cant), p.total.toFixed(2), p.estado]));
    } else if (tipo === 'ventas') {
      // Agrupa por producto las unidades vendidas y los ingresos (sin cancelados).
      const m = {}; ped.filter(p => p.estado !== 'Cancelado').forEach(p => p.items.forEach(i => { const x = m[i.nombre] || (m[i.nombre] = { marca: i.marca, u: 0, t: 0 }); x.u += i.cant; x.t += i.cant * i.precio; }));
      // Reporte de ventas por producto, de mayor a menor ingreso.
      filas = [['Producto', 'Marca', 'Unidades vendidas', 'Ingresos']].concat(Object.entries(m).sort((a, c) => c[1].t - a[1].t).map(([n, x]) => [n, x.marca, x.u, x.t.toFixed(2)]));
    } else {
      // Reporte de clientes registrados.
      filas = [['Nombre', 'Correo', 'Teléfono', 'Ciudad', 'Registrado']].concat(A.usuarios.todos().filter(u => u.rol === 'usuario').map(u => [u.nombre, u.correo, u.telefono, u.ciudad, A.fecha(u.creado)]));
    }
    // Si solo hay la fila de títulos, no hay datos.
    if (filas.length < 2) { A.toast('No hay datos para ese reporte.', 'error'); return; }
    // Descarga el archivo CSV (utiles.js).
    A.descargarCSV('reporte-' + tipo + '-' + A.claveDia(new Date()), filas); A.toast('Reporte descargado.');
  });

  /* =====================  ARRANQUE  ===================== */
  // Arranca el panel (utiles.js) y define qué dibujar al abrir cada vista.
  A.iniciarPanel(yo, id => {
    // Actualiza el contador de pendientes en cada cambio de vista.
    actualizarInsignia();
    // Vista Dashboard.
    if (id === 'dashboard') pintarDashboard();
    // Vista Inventario.
    if (id === 'inventario') { llenarCategoriasFiltro(); pintarInventario(); }
    // Vista Registrar: formulario limpio si no se está editando.
    if (id === 'registrar') { if (!editando) limpiarFormulario(); else pintarVistaImagen(); }
    // Vista Solicitudes.
    if (id === 'solicitudes') pintarSolicitudes();
    // Vista Reportes.
    if (id === 'reportes') pintarResumen();
  });
})();
