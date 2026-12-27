/* =========================================================
   utiles.js — Funciones de ayuda compartidas por todas las páginas
   (escape de texto, dinero, tema, avisos, diálogos, CSV, imágenes…)
   ========================================================= */
// Todo el archivo va dentro de una función que se ejecuta sola: así las variables internas no se mezclan
// con las de otros archivos.
(function () {
  // Modo estricto: JavaScript avisa de errores comunes (por ejemplo usar una variable sin declararla) en
  // vez de ignorarlos.
  'use strict';
  // A es el objeto compartido (window.Aura). Cada función útil se guarda dentro de A para que los otros
  // .js la usen sin módulos; por eso el sitio funciona con doble clic.
  const A = (window.Aura = window.Aura || {});
  // CFG son los ajustes de js/config.js (moneda, WhatsApp, nombre de la tienda...).
  const CFG = window.AURA_CONFIG;
  document.documentElement.classList.add('js'); // el CSS sabe que hay JavaScript

  /* ---------- Atajos del DOM ---------- */
  // $ busca UN elemento del HTML con un selector CSS (por ejemplo '#id' o '.clase').
  A.$ = (s, r = document) => r.querySelector(s);
  // $$ busca TODOS los elementos que coincidan y los devuelve en un arreglo, para poder usar forEach o
  // map.
  A.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  // Atajo: saca $ y $$ de A para escribirlos más corto dentro de este archivo.
  const { $, $$ } = A;

  /* ---------- Texto y números ---------- */
  // Escapa HTML: evita que un nombre como "<b>" rompa la página (XSS)
  // Cambia cada símbolo peligroso (& < > " ') por su versión segura. Se usa con todo texto que escribe el
  // usuario antes de mostrarlo.
  A.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Convierte un número en texto con moneda y 2 decimales (12.5 -> $12.50). El 1e-9 evita errores de
  // redondeo con decimales.
  A.dinero = n => CFG.moneda + (Math.round(Number(n) * 100 + 1e-9) / 100).toFixed(2);
  // Suma una lista: f(x) indica qué número tomar de cada elemento (por ejemplo precio x cantidad).
  A.suma = (lista, f) => lista.reduce((t, x) => t + f(x), 0);
  // Espera 'ms' milisegundos. Se usa para dar tiempo al navegador de guardar la sesión antes de cambiar
  // de página.
  A.pausa = ms => new Promise(r => setTimeout(r, ms));
  // Crea un identificador casi único: la hora actual más unas letras al azar.
  A.nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // Devuelve la fecha en español de Ecuador (por ejemplo 26 dic 2026); si conHora es true agrega la hora.
  A.fecha = (iso, conHora) => {
    // Convierte el texto de fecha guardado (formato ISO) en un objeto Date.
    const d = new Date(iso);
    // Parte de la fecha: día con 2 dígitos, mes abreviado y año.
    const f = d.toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' });
    // Si se pidió la hora la agrega; si no, devuelve solo la fecha.
    return conHora ? f + ' · ' + d.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' }) : f;
  };
  // Clase de color (CSS) según el estado de un pedido; la usan los dos paneles
  A.claseEstado = e => ({ 'Pendiente': 'e-pendiente', 'Confirmado': 'e-confirmado', 'En camino': 'e-camino', 'Entregado': 'e-entregado', 'Cancelado': 'e-cancelado' }[e]);
  // Estado del inventario de un producto: agotado, bajo (<= mínimo) u ok
  A.estadoStock = p => p.stock <= 0 ? 'agotado' : p.stock <= p.minimo ? 'bajo' : 'ok';
  // Devuelve la fecha como AAAA-MM-DD. Sirve para comparar días y para los campos <input type=date>.
  A.claveDia = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };

  /* ---------- WhatsApp ---------- */
  // Arma el enlace de WhatsApp: wa.me/NUMERO?text=MENSAJE. encodeURIComponent convierte espacios y tildes
  // a formato válido de dirección web.
  A.enlaceWA = (texto, numero) => 'https://wa.me/' + (numero || CFG.whatsapp) + '?text=' + encodeURIComponent(texto);
  // Abre ese enlace en una pestaña nueva; 'noopener' impide que la pestaña nueva controle esta
  // (seguridad).
  A.abrirWA = (texto, numero) => window.open(A.enlaceWA(texto, numero), '_blank', 'noopener');
  // Convierte 0987654321 en 593987654321 (formato que pide WhatsApp)
  // Quita todo lo que no sea número; si empieza con 0 lo cambia por el código de Ecuador (593).
  A.telefonoWA = t => { const d = String(t || '').replace(/\D/g, ''); return d.startsWith('0') ? '593' + d.slice(1) : d; };

  /* ---------- Color por marca ---------- */
  // Elige el color de la insignia según la marca: Omnilife = celeste, Ganoderma = verde, otra = morado.
  A.claseMarca = m => { const x = String(m).toLowerCase(); return x.includes('omni') ? 'm-celeste' : x.includes('gano') ? 'm-verde' : 'm-morado'; };

  /* ---------- Imagen de producto (relleno si no hay foto) ---------- */
  // Colores (fondo y trazo) del dibujo de relleno según la categoría del producto.
  const COL = { 'Nutrición': ['#2b3a55', '#82c8ea'], 'Bebidas': ['#3b2f55', '#a898f2'], 'Cuidado personal': ['#4a3a2a', '#d8b45f'], 'Bienestar': ['#24443a', '#86d4ac'] };
  // Ruta de una foto. Las fotos del catálogo se guardan como 'img/productos/...' (relativas a la raíz del
  // sitio); desde las páginas que están dentro de la carpeta html/ hay que subir un nivel con '../'.
  // Las fotos subidas por el administrador (data:) no se modifican.
  A.urlImagen = ruta => (ruta && ruta.startsWith('img/') && location.pathname.includes('/html/')) ? '../' + ruta : ruta;
  // Devuelve la imagen del producto. Si no tiene foto, genera un dibujo de relleno con el texto 'Tu
  // imagen aquí'.
  A.imagenProducto = p => {
    // Si el producto ya tiene foto (guardada como data URL) se usa esa.
    if (p.imagen) return A.urlImagen(p.imagen);
    // Toma los dos colores de la categoría (o unos por defecto si la categoría es nueva).
    const [a, b] = COL[p.categoria] || ['#333a46', '#d8b45f'];
    // Dibujo SVG escrito como texto: fondo degradado, círculo, frasco y leyenda.
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="#14161c"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><circle cx="300" cy="70" r="90" fill="${b}" fill-opacity=".14"/><rect x="160" y="70" width="80" height="150" rx="18" fill="none" stroke="${b}" stroke-width="3"/><rect x="175" y="52" width="50" height="22" rx="6" fill="none" stroke="${b}" stroke-width="3"/><path d="M180 150c0-22 14-34 40-34 0 24-14 38-38 38" fill="none" stroke="${b}" stroke-width="3" stroke-linecap="round"/><text x="200" y="258" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#b5b2a8">Tu imagen aquí</text></svg>`;
    // Convierte el SVG en una dirección 'data:' que se puede poner directo en <img src>.
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  };

  /* Reduce la foto subida (máx. 720 px) para que quepa en el almacenamiento del navegador */
  // Devuelve una promesa: ok(foto reducida) o mal(error). Los parámetros son el tamaño máximo (720 px) y
  // la calidad JPEG (0.82).
  A.comprimirImagen = (archivo, max = 720, calidad = 0.82) => new Promise((ok, mal) => {
    // Rechaza archivos que no sean imágenes.
    if (!archivo || !archivo.type.startsWith('image/')) return mal(new Error('El archivo no es una imagen.'));
    // Rechaza imágenes de más de 10 MB.
    if (archivo.size > 10 * 1024 * 1024) return mal(new Error('La imagen supera los 10 MB.'));
    // FileReader lee el archivo del disco y lo convierte en texto (data URL).
    const lector = new FileReader();
    // Si falla la lectura, avisa con un error.
    lector.onerror = () => mal(new Error('No se pudo leer el archivo.'));
    // Cuando termina de leer, crea una imagen con esos datos.
    lector.onload = () => {
      // Objeto imagen en memoria (no se ve en pantalla).
      const img = new Image();
      // Si el archivo no se puede abrir como imagen, avisa con un error.
      img.onerror = () => mal(new Error('No se pudo abrir la imagen.'));
      // Cuando la imagen ya cargó, se dibuja reducida en un lienzo (canvas).
      img.onload = () => {
        // Factor de reducción: 1 si ya es pequeña; menor que 1 si supera el máximo. (Nombre local; no es
        // la función A.esc.)
        const esc = Math.min(1, max / Math.max(img.width, img.height));
        // Lienzo invisible donde se dibuja la versión reducida.
        const c = document.createElement('canvas');
        // Ajusta el tamaño del lienzo al tamaño reducido.
        c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc);
        // Dibuja la imagen dentro del lienzo con el nuevo tamaño.
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        // Exporta el lienzo como JPEG comprimido y entrega el resultado a quien llamó.
        ok(c.toDataURL('image/jpeg', calidad));
      };
      // Asigna los datos leídos a la imagen; esto dispara img.onload.
      img.src = lector.result;
    };
    // Inicia la lectura del archivo.
    lector.readAsDataURL(archivo);
  });

  /* ---------- Descarga de reportes en CSV (abre en Excel) ---------- */
  // Genera y descarga un archivo CSV. 'filas' es un arreglo de arreglos (la primera fila son los
  // títulos).
  A.descargarCSV = (nombre, filas) => {
    // Prepara una celda: texto entre comillas, con las comillas internas duplicadas (formato CSV).
    const celda = c => {
      // Convierte el valor a texto; null o undefined quedan vacíos.
      let t = String(c == null ? '' : c);
      if (/^[=+\-@]/.test(t)) t = "'" + t; // evita fórmulas maliciosas en Excel
      // Envuelve el texto en comillas y duplica las comillas internas.
      return '"' + t.replace(/"/g, '""') + '"';
    };
    // Une las celdas con ';' (separador que Excel en español entiende) y las filas con salto de línea.
    const csv = filas.map(f => f.map(celda).join(';')).join('\r\n');
    // Crea el archivo en memoria. El carácter \ufeff (BOM) hace que Excel muestre bien las tildes y la ñ.
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    // Crea un enlace invisible para la descarga.
    const a = document.createElement('a');
    // Apunta el enlace al archivo en memoria y le pone el nombre con extensión .csv.
    a.href = URL.createObjectURL(blob); a.download = nombre + '.csv';
    // Agrega el enlace a la página, lo pulsa por código para iniciar la descarga y lo quita.
    document.body.appendChild(a); a.click(); a.remove();
    // Libera la memoria del archivo temporal 1.5 segundos después.
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  };

  /* ---------- Tema claro / oscuro ----------
     Cambia el atributo data-tema de <html>; el CSS redefine las variables según ese atributo. */
  // Aplica el tema 'claro' u 'oscuro' a toda la página.
  function aplicarTema(t) {
    // Escribe data-tema en <html>; el CSS cambia todas las variables de color según ese atributo.
    document.documentElement.dataset.tema = t;
    // Cambia el texto de los botones de tema (Modo claro / Modo oscuro).
    $$('.txt-tema').forEach(e => { e.textContent = t === 'claro' ? 'Modo oscuro' : 'Modo claro'; });
    // Actualiza el color de la barra del navegador en celulares.
    const m = $('meta[name="theme-color"]'); if (m) m.content = t === 'claro' ? '#f3f1e8' : '#101713';
  }
  // Arranca el tema: lee el guardado y activa el botón de cambio.
  A.iniciarTema = () => {
    // Lee el tema guardado; si no hay (o el navegador bloquea el almacenamiento) usa 'oscuro'.
    let t = 'oscuro'; try { t = localStorage.getItem('aura_tema') || 'oscuro'; } catch (e) { /* sin almacenamiento */ }
    // Aplica el tema leído al abrir la página.
    aplicarTema(t);
    // Un solo escuchador de clics para todos los botones de tema de la página.
    document.addEventListener('click', e => {
      // Si el clic no fue en un botón de tema, no hace nada.
      if (!e.target.closest('[data-tema-btn]')) return;
      // Calcula el tema contrario al actual.
      const nuevo = document.documentElement.dataset.tema === 'claro' ? 'oscuro' : 'claro';
      // Aplica el nuevo tema y lo guarda para la próxima visita.
      aplicarTema(nuevo); try { localStorage.setItem('aura_tema', nuevo); } catch (x) { /* ignorar */ }
    });
  };

  /* ---------- Avisos (toast) ---------- */
  // Muestra un aviso breve (verde = ok, rojo = error) en la esquina.
  A.toast = (msg, tipo = 'ok') => {
    // Busca el contenedor de avisos.
    let c = $('#avisos');
    // Si no existe, lo crea. role='status' y aria-live='polite' hacen que los lectores de pantalla lean
    // el aviso sin interrumpir.
    if (!c) { c = document.createElement('div'); c.id = 'avisos'; c.className = 'avisos'; c.setAttribute('role', 'status'); c.setAttribute('aria-live', 'polite'); document.body.appendChild(c); }
    // Crea el aviso.
    const t = document.createElement('div');
    // Clases CSS: 'aviso' y 'aviso-ok' o 'aviso-error' (cambia el color del borde).
    t.className = 'aviso aviso-' + tipo;
    // Pone el ícono (alerta u ok) y un <span> vacío donde irá el mensaje.
    t.innerHTML = A.ico(tipo === 'error' ? 'alerta' : 'ok') + '<span></span>';
    // El mensaje se inserta como texto (no como HTML) para evitar inyección de código.
    t.querySelector('span').textContent = msg;
    // Agrega el aviso a la pantalla.
    c.appendChild(t);
    // A los 3.8 s inicia la animación de salida y 0.4 s después quita el aviso.
    setTimeout(() => { t.classList.add('sale'); setTimeout(() => t.remove(), 400); }, 3800);
  };

  /* ---------- Diálogo de confirmación (devuelve una promesa) ---------- */
  // Parámetros: título, texto y nombre del botón de confirmar. Devuelve true si la persona confirma.
  A.confirmar = (titulo, texto, boton = 'Confirmar') => new Promise(res => {
    // Crea la ventana de confirmación.
    const d = document.createElement('dialog');
    // Estilos de ventana pequeña.
    d.className = 'dialogo dialogo-peque';
    // Enlaza la ventana con su título para que los lectores de pantalla la nombren.
    d.setAttribute('aria-labelledby', 'confTitulo');
    // Estructura: título, texto y dos botones (Cancelar = 'no', Confirmar = 'si').
    d.innerHTML = `<h2 id="confTitulo"></h2><p></p><div class="fila fila-fin"><button class="boton boton-vidrio" value="no">Cancelar</button><button class="boton boton-primario" value="si" autofocus></button></div>`;
    // Rellena título y texto como texto plano (seguro).
    d.querySelector('h2').textContent = titulo; d.querySelector('p').textContent = texto;
    // Pone el nombre al botón de confirmar.
    d.querySelector('[value=si]').textContent = boton;
    // Al pulsar un botón cierra el diálogo devolviendo su value ('si' o 'no').
    d.addEventListener('click', e => { const b = e.target.closest('button'); if (b) d.close(b.value); });
    // Al cerrarse, resuelve la promesa (true si fue 'si') y elimina el diálogo de la página.
    d.addEventListener('close', () => { res(d.returnValue === 'si'); d.remove(); });
    // Lo agrega y lo abre como ventana modal (bloquea el resto de la página y atrapa el foco).
    document.body.appendChild(d); d.showModal();
  });

  /* Cierra cualquier <dialog> al pulsar un botón con data-cerrar o al hacer clic fuera */
  document.addEventListener('click', e => {
    // Busca si el clic ocurrió dentro de un diálogo.
    const d = e.target.closest('dialog');
    // Botón 'Cerrar' (atributo data-cerrar): cierra ese diálogo.
    if (e.target.closest('[data-cerrar]') && d) d.close();
    // Clic en el fondo oscuro (el propio <dialog>): también lo cierra.
    else if (e.target.tagName === 'DIALOG') e.target.close();
  });

  /* ---------- Números que "suben" hasta su valor ---------- */
  // Anima un número desde 0 hasta su data-valor.
  A.contar = el => {
    // Valor final (data-valor) y si es dinero (atributo data-dinero).
    const fin = parseFloat(el.dataset.valor || '0'), esDin = 'dinero' in el.dataset;
    // Formato del número: dinero con 2 decimales o entero.
    const fmt = v => esDin ? A.dinero(v) : String(Math.round(v));
    // Si la persona pidió menos movimiento en su sistema, muestra el número final sin animar
    // (accesibilidad).
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(fin); return; }
    // Hora de inicio y duración de la animación (0.9 s).
    const t0 = performance.now(), dur = 900;
    // En cada cuadro: calcula el avance k (0 a 1), lo suaviza (frena al final) y muestra el número
    // parcial; se repite hasta k = 1.
    const paso = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(fin * e); if (k < 1) requestAnimationFrame(paso); };
    // Pide el primer cuadro de la animación.
    requestAnimationFrame(paso);
  };

  /* ---------- Tarjeta de indicador (KPI) del dashboard ---------- */
  // "extra" permite agregar atributos al número, por ejemplo data-dinero
  A.kpi = (ico, c, titulo, valor, nota, extra = '') => `<article class="tarjeta kpi revelar"><span class="kpi-ico" style="--c:var(--${c})">${A.ico(ico)}</span><div><p class="kpi-titulo">${titulo}</p><div class="kpi-valor" data-valor="${valor}" ${extra}>0</div><p class="kpi-nota">${nota}</p></div></article>`;

  /* ---------- Aparecer al hacer scroll ---------- */
  // Hace que los elementos con clase 'revelar' aparezcan suavemente al llegar a la pantalla (scroll).
  A.revelar = (raiz = document) => {
    // Toma los elementos que todavía no se han mostrado.
    const els = $$('.revelar:not(.visible)', raiz);
    // Navegadores muy viejos sin IntersectionObserver: muestra todo de una vez.
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('visible')); return; }
    // Observador: cuando un elemento se ve al menos un 12% le pone la clase 'visible' (el CSS hace la
    // animación) y deja de vigilarlo.
    const o = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('visible'); o.unobserve(x.target); } }), { threshold: 0.12 });
    // Empieza a vigilar cada elemento.
    els.forEach(e => o.observe(e));
  };

  /* ---------- Luz que sigue al cursor sobre las tarjetas ---------- */
  // Efecto de luz dorada que sigue al cursor sobre las tarjetas de vidrio.
  A.luzTarjetas = () => {
    // Evita recalcular en cada mini movimiento: solo una vez por cuadro de pantalla.
    let esperando = false;
    // Escucha el movimiento del ratón o dedo en toda la página.
    document.addEventListener('pointermove', e => {
      // Si ya hay un cálculo pendiente, ignora este movimiento.
      if (esperando) return; esperando = true;
      // Hace el cálculo en el siguiente cuadro de pantalla.
      requestAnimationFrame(() => {
        // Libera la espera para el próximo movimiento.
        esperando = false;
        // Busca la tarjeta que está bajo el cursor.
        const t = e.target.closest && e.target.closest('.tarjeta');
        // Si el cursor no está sobre una tarjeta, no hace nada.
        if (!t) return;
        // Posición y tamaño de la tarjeta en pantalla.
        const r = t.getBoundingClientRect();
        // Guarda la posición del cursor dentro de la tarjeta en --mx y --my; el CSS dibuja ahí la luz.
        t.style.setProperty('--mx', (e.clientX - r.left) + 'px'); t.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  };

  /* ---------- Medidor de seguridad de contraseña ---------- */
  // Parámetros: campo de contraseña, las 4 barras, el texto del nivel y la lista de reglas.
  A.medidorClave = (input, medidor, nivel, lista) => {
    // Reglas de seguridad: cada una devuelve true si la contraseña (v) la cumple.
    const reglas = {
      largo: v => v.length >= 8, mayus: v => /[A-ZÁÉÍÓÚÑ]/.test(v), minus: v => /[a-záéíóúñ]/.test(v),
      numero: v => /\d/.test(v), simbolo: v => /[^A-Za-z0-9ÁÉÍÓÚÑáéíóúñ]/.test(v)
    };
    // Según cuántas reglas se cumplen (0 a 5): cuántas barras se encienden y qué nombre de nivel se
    // muestra.
    const barras = [0, 1, 1, 2, 3, 4], nombres = ['—', 'Débil', 'Débil', 'Media', 'Buena', 'Fuerte'];
    // Revisa la contraseña actual y actualiza barras, lista y validación.
    function evaluar() {
      // v es lo escrito; puntos cuenta cuántas reglas se cumplen.
      const v = input.value; let puntos = 0;
      // Recorre cada regla de la lista visible.
      $$('li', lista).forEach(li => {
        // Revisa la regla de ese <li> (atributo data-regla) y suma un punto si se cumple.
        const ok = reglas[li.dataset.regla](v); if (ok) puntos++;
        // Marca el <li> como cumplido o no; el CSS cambia ○ por ✓ y el color.
        li.dataset.estado = ok ? 'si' : 'no';
        // Texto oculto (solo lectores de pantalla): 'cumplido' o 'pendiente'.
        li.querySelector('.sr').textContent = ok ? ' (cumplido)' : ' (pendiente)';
      });
      // Enciende las barras del medidor y escribe el nivel de seguridad.
      medidor.dataset.n = barras[puntos]; nivel.textContent = 'Nivel de seguridad: ' + (v ? nombres[puntos] : '—');
      // Las cuatro primeras reglas son obligatorias; el símbolo es extra.
      const obligatorias = reglas.largo(v) && reglas.mayus(v) && reglas.minus(v) && reglas.numero(v);
      // Si falta alguna regla obligatoria el formulario no se puede enviar y el navegador muestra este
      // mensaje.
      input.setCustomValidity(obligatorias ? '' : 'Usa 8 o más caracteres con mayúscula, minúscula y número.');
    }
    // Evalúa cada vez que se escribe y una vez al inicio.
    input.addEventListener('input', evaluar); evaluar();
  };

  /* Botón "ojo": muestra u oculta la contraseña */
  document.addEventListener('click', e => {
    // Botón 'ojo': si el clic no fue en uno, no hace nada.
    const b = e.target.closest('[data-ojo]'); if (!b) return;
    // i es el campo que controla este botón (su id está en data-ojo); ver indica si ahora está oculto.
    const i = document.getElementById(b.dataset.ojo); const ver = i.type === 'password';
    // Cambia el campo entre tipo password (puntos) y text (visible).
    i.type = ver ? 'text' : 'password';
    // Informa a lectores de pantalla el estado del botón y cambia su nombre.
    b.setAttribute('aria-pressed', ver); b.setAttribute('aria-label', ver ? 'Ocultar contraseña' : 'Mostrar contraseña');
  });

  /* ---------- Vistas dentro de un panel (#inventario, #pedidos…) ---------- */
  // Controla qué vista (sección) se ve según el # de la dirección (por ejemplo admin.html#inventario).
  A.vistas = alCambiar => {
    // secciones = las vistas de la página (data-vista); enlaces = los del menú lateral (data-ir).
    const secciones = $$('[data-vista]'), enlaces = $$('[data-ir]');
    // Muestra la vista 'id'; 'mover' es true cuando la persona cambió de vista (no en la primera carga).
    function mostrar(id, mover) {
      // Si el # de la dirección no corresponde a ninguna vista, usa la primera.
      if (!secciones.some(s => s.dataset.vista === id)) id = secciones[0].dataset.vista;
      // Guardará la sección que quedó visible.
      let activa;
      // Muestra solo la vista elegida y oculta las demás con el atributo hidden.
      secciones.forEach(s => { const on = s.dataset.vista === id; s.hidden = !on; if (on) activa = s; });
      // Marca el enlace activo con aria-current='page' (el CSS lo resalta y los lectores lo anuncian).
      enlaces.forEach(e => e.dataset.ir === id ? e.setAttribute('aria-current', 'page') : e.removeAttribute('aria-current'));
      // Título principal de la vista activa.
      const h = $('h1', activa);
      // Actualiza el título de la pestaña. Si la persona cambió de vista, pasa el foco al h1 para que los
      // lectores de pantalla lean la nueva vista.
      if (h) { document.title = h.textContent.trim() + ' · ' + CFG.tienda; if (mover) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
      // Vuelve al inicio de la página al cambiar de vista.
      if (mover) window.scrollTo({ top: 0 });
      // Avisa a usuario.js o admin.js qué vista se abrió para que dibuje su contenido.
      if (alCambiar) alCambiar(id);
      // Activa la animación de aparición de lo que hay en esa vista.
      A.revelar(activa);
    }
    // Cada vez que cambia el # de la dirección, cambia de vista.
    window.addEventListener('hashchange', () => mostrar(location.hash.slice(1), true));
    // Primera carga: muestra la vista indicada en la dirección, sin mover el foco.
    mostrar(location.hash.slice(1), false);
  };

  /* ---------- Arranque común de los paneles (cliente y administrador) ---------- */
  // Arranque común de los dos paneles. Parámetros: el usuario con sesión y la función que dibuja cada
  // vista.
  A.iniciarPanel = (usuario, alCambiar) => {
    // Activa el cambio de tema y la luz que sigue al cursor.
    A.iniciarTema(); A.luzTarjetas();
    // Escribe el primer nombre de la persona donde esté marcado con data-nombre-usuario.
    $$('[data-nombre-usuario]').forEach(e => { e.textContent = usuario.nombre.split(' ')[0]; });
    // Escribe la inicial del nombre en el avatar.
    $$('[data-inicial]').forEach(e => { e.textContent = usuario.nombre.charAt(0).toUpperCase(); });
    // Botón 'Cerrar sesión': borra la sesión, espera 150 ms y vuelve a la pantalla de acceso.
    $$('[data-salir]').forEach(b => b.addEventListener('click', async () => { A.usuarios.salir(); await A.pausa(150); location.href = 'acceso.html'; }));
    // Botón de menú de los celulares (hamburguesa).
    const btn = $('#btnMenu');
    // Cierra el menú lateral y avisa con aria-expanded='false'.
    const cerrar = () => { document.body.classList.remove('menu-abierto'); if (btn) btn.setAttribute('aria-expanded', 'false'); };
    // Abre o cierra el menú lateral y actualiza aria-expanded para los lectores de pantalla.
    if (btn) btn.addEventListener('click', () => { const ab = document.body.classList.toggle('menu-abierto'); btn.setAttribute('aria-expanded', String(ab)); });
    // Al tocar el fondo oscuro detrás del menú, se cierra.
    const velo = $('.velo-menu'); if (velo) velo.addEventListener('click', cerrar);
    // La tecla Escape cierra el menú (accesibilidad con teclado).
    document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
    // Al elegir una opción del menú, el menú se cierra.
    $$('.nav a').forEach(a => a.addEventListener('click', cerrar));
    // Activa el cambio de vistas.
    A.vistas(alCambiar);
  };
})();
