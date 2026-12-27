/* =========================================================
   api.js — Consumo de una API pública (JSONPlaceholder)
   con fetch + async/await. Al pulsar el botón se piden los
   datos y se muestran en tarjetas. Se usa en la landing y
   en el panel del cliente (Fase 3 de la práctica).
   ========================================================= */
// Función que se ejecuta sola para no mezclar variables con otros archivos.
(function () {
  // Modo estricto: avisa de errores comunes.
  'use strict';
  // A = utilidades compartidas; CFG = ajustes (aquí, la dirección de la API).
  const A = window.Aura, CFG = window.AURA_CONFIG;

  // Pide los datos a la API. 'async' permite usar 'await' (esperar la respuesta sin congelar la página).
  async function pedirOpiniones() {
    // fetch hace la petición HTTP; 'Accept: application/json' indica que esperamos JSON.
    const r = await fetch(CFG.apiComentarios, { headers: { Accept: 'application/json' } });
    // Si el servidor responde con error (404, 500...), lanza un error con el código.
    if (!r.ok) throw new Error('El servicio respondió con el código ' + r.status);
    // Convierte la respuesta en objetos JavaScript.
    return r.json();
  }

  // Activa el botón 'Cargar opiniones' (existe en la landing y en el panel del cliente).
  A.iniciarApi = () => {
    // btn = botón, lista = donde van las tarjetas, estado = mensaje para lectores de pantalla.
    const btn = A.$('#btnApi'), lista = A.$('#listaApi'), estado = A.$('#estadoApi');
    // Si esta página no tiene el botón, no hace nada.
    if (!btn) return;
    // Al pulsar el botón:
    btn.addEventListener('click', async () => {
      // Desactiva el botón (evita pedidos repetidos) y avisa que la lista se está actualizando.
      btn.disabled = true; lista.setAttribute('aria-busy', 'true');
      // Mensaje de estado (role='status'): los lectores de pantalla lo leen sin mover el foco.
      estado.textContent = 'Cargando opiniones…';
      // Intenta pedir los datos; si algo falla pasa a 'catch'.
      try {
        // Espera la respuesta de la API.
        const datos = await pedirOpiniones();
        // Crea una tarjeta por comentario. A.esc() limpia el texto para evitar inyección de código.
        lista.innerHTML = datos.map(d => `
          <article class="tarjeta opinion">
            <div class="avatar" aria-hidden="true">${A.esc(d.email.charAt(0).toUpperCase())}</div>
            <h3>${A.esc(d.name)}</h3>
            <p>${A.esc(d.body)}</p>
            <p class="opinion-pie">${A.esc(d.email)}</p>
          </article>`).join('');
        // Avisa cuántas opiniones llegaron.
        estado.textContent = 'Se cargaron ' + datos.length + ' opiniones de ejemplo desde JSONPlaceholder.';
        // El botón ahora sirve para volver a cargar.
        btn.textContent = 'Actualizar opiniones';
      // Si no hay internet o la API falla:
      } catch (e) {
        // Limpia la lista.
        lista.innerHTML = '';
        // Muestra el error de forma entendible.
        estado.textContent = 'No se pudieron cargar las opiniones (' + e.message + '). Revisa tu conexión e inténtalo de nuevo.';
      // Pase lo que pase, al terminar:
      } finally { btn.disabled = false; lista.removeAttribute('aria-busy'); }
    });
  };
})();
