/* =========================================================
   config.js — Ajustes generales del sitio.
   Aquí cambias el WhatsApp, los textos de contacto y las
   cuentas de prueba SIN tocar el resto del código.
   ========================================================= */
// Objeto global con los ajustes. Los demás archivos lo leen como window.AURA_CONFIG (en ellos se llama
// CFG).
window.AURA_CONFIG = {
  // Nombre que aparece en títulos de pestaña y en los mensajes de WhatsApp.
  tienda: 'Aura Natural',          // nombre que aparece en el sitio
  // Símbolo que A.dinero() pone delante de los precios.
  moneda: '$',                       // símbolo de moneda
  // Número al que se envían todos los mensajes de WhatsApp (código de país + número, sin +).
  whatsapp: '593999999999',          // ← CAMBIA por tu número: código de país + número, sin + ni espacios
  // Correo que se muestra en la sección Contáctanos del panel del cliente.
  correoContacto: 'ventas@aura-natural.com',
  // Ciudad mostrada en los datos de contacto (landing y panel del cliente).
  ciudad: 'Quevedo, Ecuador',
  // Horario de atención mostrado en los datos de contacto.
  horario: 'Lunes a sábado · 08:00 a 18:00',

  // API pública que se consume con fetch + async/await (Fase 3 de la práctica)
  // Dirección de la API pública que consume js/api.js (Fase 3): pide 6 comentarios de ejemplo.
  apiComentarios: 'https://jsonplaceholder.typicode.com/comments?_limit=6',

  // Pon false para ocultar el cuadro "Cuentas de prueba" en la pantalla de acceso
  // true muestra la caja 'Cuentas de prueba' en el acceso; false la oculta (acceso.js).
  mostrarCuentasDemo: true,

  // Cuenta del dueño (administrador). Se crea la primera vez que se abre el sitio.
  // Datos de la cuenta del dueño; almacen.js la crea la primera vez que se abre el sitio.
  admin: { nombre: 'Administrador', correo: 'admin@aura.com', clave: 'Admin2026!' },
  // Cuenta de ejemplo para probar el lado del cliente
  // Cuenta de ejemplo de un cliente, y también el dueño de los pedidos de ejemplo.
  demoCliente: { nombre: 'Cliente Demo', correo: 'cliente@aura.com', clave: 'Cliente2026!', telefono: '0987654321', ciudad: 'Quevedo' }
};
