/* =========================================================
   acceso.js — Inicio de sesión, registro y tarjeta giratoria
   ========================================================= */
// Función asíncrona que se ejecuta sola (así puede usar 'await').
(async function () {
  // Modo estricto: avisa de errores comunes.
  'use strict';
  // A = utilidades compartidas, CFG = ajustes y los atajos $ y $$ para buscar elementos.
  const A = window.Aura, CFG = window.AURA_CONFIG, { $, $$ } = A;
  // Evita que un envío muy rápido recargue la página antes de que el script termine de cargar
  // Si alguien envía el formulario antes de que cargue este script, evita que la página se recargue y
  // pierda lo escrito.
  $$('form').forEach(f => f.addEventListener('submit', e => e.preventDefault()));
  // Espera a que los datos de ejemplo estén creados.
  await A.listo;
  // Activa el botón de tema y la luz que sigue al cursor.
  A.iniciarTema(); A.luzTarjetas();

  // Si ya hay una sesión abierta, vamos directo al panel que corresponde
  // Si ya hay sesión abierta, no tiene sentido mostrar el acceso.
  const previo = A.usuarios.actual();
  // Redirige al panel que corresponde (admin o cliente) y termina el script.
  if (previo) { location.replace(previo.rol === 'admin' ? 'admin.html' : 'usuario.html'); return; }

  /* ---------- Giro de la tarjeta ---------- */
  // giro = la tarjeta que gira; caraL y caraR = su cara de inicio de sesión y su cara de registro.
  const giro = $('#giro'), caraL = $('#caraLogin'), caraR = $('#caraRegistro');
  // Gira la tarjeta hacia 'login' o 'registro'.
  function voltear(hacia) {
    // true si hay que mostrar el registro.
    const reg = hacia === 'registro';
    // Agrega o quita la clase 'vuelta'; el CSS la gira 180 grados.
    giro.classList.toggle('vuelta', reg);
    // "inert" evita que se pueda tabular o leer la cara que no se ve
    // 'inert' desactiva la cara que no se ve: no se puede tabular ni leer con lector de pantalla.
    caraL.inert = reg; caraR.inert = !reg;
    // Actualiza el título de la pestaña.
    document.title = (reg ? 'Crear cuenta' : 'Iniciar sesión') + ' · ' + CFG.tienda;
    // Tras la animación (450 ms) pone el foco en el primer campo de la cara visible.
    setTimeout(() => { const c = $(reg ? '#rNombre' : '#lCorreo'); if (c) c.focus({ preventScroll: true }); }, 450);
  }
  // Al empezar, el registro está oculto.
  caraR.inert = true;
  // Cada enlace 'Crear cuenta' / 'Iniciar sesión' gira la tarjeta.
  $$('[data-voltear]').forEach(b => b.addEventListener('click', () => voltear(b.dataset.voltear)));
  // Si la dirección trae ?registro (botón 'Crear mi cuenta' de la landing), abre directo el registro sin
  // animación.
  if (location.search.includes('registro')) { giro.style.transition = 'none'; voltear('registro'); void giro.offsetWidth; giro.style.transition = ''; }

  /* ---------- Cuentas de prueba ---------- */
  // Caja plegable de cuentas de prueba.
  const demo = $('#demo');
  // Si en config.js está en false, se oculta.
  if (!CFG.mostrarCuentasDemo) demo.hidden = true;
  // Botones 'Usar cuenta de...': rellenan el formulario de inicio de sesión.
  $$('[data-demo]').forEach(b => b.addEventListener('click', () => {
    // Elige la cuenta del dueño o la del cliente.
    const c = b.dataset.demo === 'admin' ? CFG.admin : CFG.demoCliente;
    // Escribe correo y contraseña en los campos.
    $('#lCorreo').value = c.correo; $('#lClave').value = c.clave;
    // Avisa a la página que los campos cambiaron (para que la etiqueta flotante suba).
    $('#lCorreo').dispatchEvent(new Event('input')); $('#lClave').dispatchEvent(new Event('input'));
    // Deja el foco en el botón Entrar.
    $('#formLogin button[type=submit]').focus();
  }));

  /* ---------- Utilidades de formulario ---------- */
  // Muestra un mensaje de error dentro del elemento (role='alert' lo anuncia a lectores de pantalla).
  function mostrarError(el, msg) { el.textContent = msg; el.hidden = false; }
  // Mientras se procesa, el botón muestra un círculo girando; aria-disabled avisa a lectores de pantalla.
  async function conEspera(boton, fn) {
    // Activa el estilo de carga.
    boton.classList.add('cargando'); boton.setAttribute('aria-disabled', 'true');
    // Ejecuta la acción y, pase lo que pase, quita el estado de carga.
    try { await fn(); } finally { boton.classList.remove('cargando'); boton.removeAttribute('aria-disabled'); }
  }

  /* ---------- Iniciar sesión ---------- */
  // Al enviar el formulario de inicio de sesión.
  $('#formLogin').addEventListener('submit', async e => {
    // Evita que el navegador recargue la página.
    e.preventDefault();
    // f = el formulario; err = el párrafo de error (se oculta antes de intentar).
    const f = e.target, err = $('#errLogin'); err.hidden = true;
    // Si falta algún dato válido, el navegador muestra sus mensajes y no sigue.
    if (!f.checkValidity()) { f.reportValidity(); return; }
    // Ejecuta el inicio de sesión con el botón en estado de carga.
    await conEspera($('button[type=submit]', f), async () => {
      try {
        // Comprueba correo y contraseña; si falla lanza un error.
        const u = await A.usuarios.entrar(f.correo.value, f.clave.value);
        // Deja que el navegador termine de guardar la sesión antes de cambiar de página.
        await A.pausa(150); // deja que el navegador termine de guardar la sesión antes de cambiar de página
        // Va al panel del administrador o del cliente según su rol.
        location.href = u.rol === 'admin' ? 'admin.html' : 'usuario.html';
      // Si hay error lo muestra y devuelve el foco a la contraseña.
      } catch (x) { mostrarError(err, x.message); f.clave.focus(); }
    });
  });

  /* ---------- Registro con verificador de contraseña ---------- */
  // Campos de contraseña y de repetir contraseña del registro.
  const clave = $('#rClave'), clave2 = $('#rClave2');
  // Activa el verificador de contraseña (barras, reglas y mensaje).
  A.medidorClave(clave, $('#medidor'), $('#nivelClave'), $('#reglasClave'));
  // Marca el campo 'repite' como inválido si no es igual a la contraseña.
  function coinciden() { clave2.setCustomValidity(clave2.value === clave.value ? '' : 'Las contraseñas no coinciden.'); }
  // Revisa la coincidencia mientras se escribe en cualquiera de los dos campos.
  clave.addEventListener('input', coinciden); clave2.addEventListener('input', coinciden);

  // Al enviar el formulario de registro.
  $('#formRegistro').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, err = $('#errRegistro'); err.hidden = true;
    // Revisa por última vez que las contraseñas coincidan.
    coinciden();
    if (!f.checkValidity()) { f.reportValidity(); return; }
    await conEspera($('button[type=submit]', f), async () => {
      try {
        // Crea la cuenta con los datos del formulario.
        await A.usuarios.registrar({ nombre: f.nombre.value, correo: f.correo.value, telefono: f.telefono.value, ciudad: f.ciudad.value, clave: f.clave.value });
        // Inicia sesión automáticamente con la cuenta recién creada.
        await A.usuarios.entrar(f.correo.value, f.clave.value);
        await A.pausa(150);
        // Los registros siempre son clientes: va al panel del cliente.
        location.href = 'usuario.html';
      // Si hay error (por ejemplo correo repetido) lo muestra.
      } catch (x) { mostrarError(err, x.message); }
    });
  });
})();
