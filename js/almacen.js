/* =========================================================
   almacen.js — "Base de datos" de demostración.
   Guarda productos, usuarios, pedidos y carritos en el
   localStorage del navegador. En un sistema real esto lo
   haría un servidor con base de datos; aquí imita ese
   comportamiento para poder probar todo sin backend.
   ========================================================= */
// Función que se ejecuta sola para no mezclar variables con otros archivos.
(function () {
  // Modo estricto: avisa de errores comunes.
  'use strict';
  // A = objeto compartido; CFG = ajustes de config.js.
  const A = window.Aura, CFG = window.AURA_CONFIG;
  // Claves (nombres) con las que se guardan los datos en localStorage. Todas empiezan con 'aura_' para no
  // chocar con otros sitios. 'car' es solo el inicio: se le suma el id del usuario.
  const K = { prod: 'aura_productos', usr: 'aura_usuarios', ped: 'aura_pedidos', ses: 'aura_sesion', car: 'aura_carrito_', ini: 'aura_inicializado' };
  // Respaldo en memoria por si el navegador bloquea localStorage (los datos duran solo mientras la página
  // está abierta).
  const mem = {}; // respaldo si el navegador bloquea localStorage

  // Lee un dato guardado. Si no existe devuelve 'def'.
  function leer(k, def) {
    // Intenta leer de localStorage; los datos se guardan como texto JSON y aquí se convierten a objeto.
    try { const v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); }
    // Si falla, usa el respaldo en memoria.
    catch (e) { return k in mem ? mem[k] : def; }
  }
  // Guarda un dato (convertido a texto JSON). Devuelve true si se pudo.
  function escribir(k, v) {
    // Guarda en localStorage.
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) {
      // Si el navegador se quedó sin espacio (por imágenes grandes), avisa y devuelve false.
      if (e && e.name === 'QuotaExceededError') { A.toast('No hay espacio guardado. Usa una imagen más pequeña.', 'error'); return false; }
      // Cualquier otro fallo: guarda en el respaldo de memoria.
      mem[k] = v; return true;
    }
  }
  // Borra un dato guardado (y su respaldo en memoria).
  function borrar(k) { try { localStorage.removeItem(k); } catch (e) { /* nada */ } delete mem[k]; }

  /* ---------- Contraseñas: se guarda un resumen (hash SHA-256), nunca el texto ---------- */
  // Convierte la contraseña en un 'resumen' SHA-256 (hash). Se guarda el resumen, nunca el texto real. Es
  // async porque el navegador calcula el hash de forma asíncrona.
  A.hash = async txt => {
    try {
      // Calcula SHA-256 del texto con el prefijo 'aura|' (una sal simple).
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('aura|' + txt));
      // Convierte los bytes del resumen en texto hexadecimal.
      return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
    // Respaldo para navegadores sin crypto.subtle: un resumen simple (menos seguro, solo para
    // demostración).
    } catch (e) { let h = 5381; for (const c of 'aura|' + txt) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return 'f' + h.toString(16); }
  };

  /* ---------- Productos ---------- */
  // Listas fijas que usan los formularios y filtros: categorías, usos y marcas.
  A.CATEGORIAS = ['Nutrición', 'Bebidas', 'Cuidado personal', 'Bienestar'];
  A.USOS = ['Desayuno', 'Snack', 'Energía diaria', 'Relajación', 'Cuidado de la piel', 'Higiene'];
  A.MARCAS = ['Omnilife', 'Ganoderma'];

  // CRUD de productos: leer, buscar, guardar, eliminar y ajustar stock.
  A.productos = {
    // Devuelve todos los productos (lista vacía si no hay).
    todos: () => leer(K.prod, []),
    // Busca un producto por su id.
    porId: id => A.productos.todos().find(p => p.id === id),
    // Crea o actualiza un producto.
    guardar(p) {
      // Carga la lista y busca la posición del producto (-1 si es nuevo).
      const l = A.productos.todos(), i = l.findIndex(x => x.id === p.id);
      // Si existe lo reemplaza; si no, lo agrega al final.
      if (i >= 0) l[i] = p; else l.push(p);
      // Guarda la lista completa; devuelve false si no hubo espacio.
      return escribir(K.prod, l);
    },
    // Quita un producto de la lista y guarda.
    eliminar(id) { return escribir(K.prod, A.productos.todos().filter(p => p.id !== id)); },
    // Suma o resta unidades al stock (delta puede ser negativo).
    ajustarStock(id, delta) {
      // Busca el producto; si no existe, no hace nada.
      const l = A.productos.todos(), p = l.find(x => x.id === id); if (!p) return;
      // Actualiza el stock sin dejarlo menor que 0 y guarda.
      p.stock = Math.max(0, p.stock + delta); escribir(K.prod, l);
    }
  };

  /* ---------- Usuarios y sesión ---------- */
  // Gestión de usuarios y sesión.
  A.usuarios = {
    // Devuelve todos los usuarios.
    todos: () => leer(K.usr, []),
    // Busca un usuario por correo (sin espacios y en minúsculas).
    porCorreo: c => A.usuarios.todos().find(u => u.correo === String(c).trim().toLowerCase()),
    // Crea una cuenta nueva con los datos del formulario.
    async registrar(d) {
      // Normaliza el correo para que Ana@x.com y ana@x.com sean el mismo.
      const correo = d.correo.trim().toLowerCase();
      // Si el correo ya existe, lanza un error que el formulario muestra.
      if (A.usuarios.porCorreo(correo)) throw new Error('Ese correo ya está registrado. Inicia sesión.');
      // Objeto del usuario nuevo. rol 'usuario' = cliente; claveHash es el resumen de la contraseña.
      const u = { id: A.nuevoId(), nombre: d.nombre.trim(), correo, telefono: d.telefono.trim(), ciudad: d.ciudad.trim(), rol: 'usuario', claveHash: await A.hash(d.clave), creado: new Date().toISOString() };
      // Lo agrega a la lista y guarda.
      const l = A.usuarios.todos(); l.push(u); escribir(K.usr, l);
      // Devuelve el usuario creado.
      return u;
    },
    // Inicia sesión: comprueba correo y contraseña.
    async entrar(correo, clave) {
      // Busca la cuenta por correo.
      const u = A.usuarios.porCorreo(correo);
      // Si no existe o el resumen de la contraseña no coincide, lanza un error (mensaje genérico, no dice
      // cuál falló).
      if (!u || u.claveHash !== await A.hash(clave)) throw new Error('Correo o contraseña incorrectos.');
      // Guarda la sesión: solo el id del usuario.
      escribir(K.ses, { id: u.id }); return u;
    },
    // Cierra la sesión borrando su dato.
    salir() { borrar(K.ses); },
    // Devuelve el usuario con sesión abierta, o null.
    actual() { const s = leer(K.ses, null); return s ? (A.usuarios.todos().find(u => u.id === s.id) || null) : null; },
    // Cambia datos de un usuario (nombre, teléfono, ciudad, clave).
    actualizar(id, cambios) {
      const l = A.usuarios.todos(), u = l.find(x => x.id === id); if (!u) return;
      // Copia los campos nuevos sobre el usuario y guarda.
      Object.assign(u, cambios); escribir(K.usr, l);
    },
    // Cambia la contraseña guardando el nuevo resumen.
    async cambiarClave(id, nueva) { A.usuarios.actualizar(id, { claveHash: await A.hash(nueva) }); }
  };
  // Protege una página: si no hay sesión con ese rol, manda al inicio de sesión
  // Guardia de seguridad de cada panel: devuelve el usuario si tiene el rol correcto; si no, lo manda al
  // acceso.
  A.exigirRol = rol => {
    // Usuario con sesión abierta.
    const u = A.usuarios.actual();
    // Sin sesión o con otro rol: va a acceso.html. 'replace' evita que el botón Atrás vuelva a la página
    // protegida.
    if (!u || u.rol !== rol) { location.replace('acceso.html'); return null; }
    // Rol correcto: devuelve el usuario.
    return u;
  };

  /* ---------- Pedidos (solicitudes de compra) ---------- */
  // Estados posibles de un pedido, en orden.
  A.ESTADOS = ['Pendiente', 'Confirmado', 'En camino', 'Entregado', 'Cancelado'];
  // Gestión de pedidos (solicitudes de compra).
  A.pedidos = {
    // Devuelve todos los pedidos.
    todos: () => leer(K.ped, []),
    // Pedidos de un cliente.
    deUsuario: id => A.pedidos.todos().filter(p => p.usuarioId === id),
    // Busca un pedido por su número.
    porId: id => A.pedidos.todos().find(p => p.id === id),
    // lineas = [{id, cant}] → valida stock, descuenta inventario y guarda el pedido
    // Crea el pedido: valida stock, descuenta inventario y lo guarda.
    crear(usuario, entrega, lineas) {
      // Productos actuales e ítems del pedido (se llenará abajo).
      const prods = A.productos.todos(), items = [];
      // Revisa cada línea del carrito.
      for (const l of lineas) {
        // Busca el producto de esa línea.
        const p = prods.find(x => x.id === l.id);
        // El producto ya no existe o fue ocultado.
        if (!p || !p.activo) throw new Error('Un producto de tu carrito ya no está disponible.');
        // No hay suficiente stock.
        if (l.cant > p.stock) throw new Error('Stock insuficiente de "' + p.nombre + '" (quedan ' + p.stock + ').');
        // Copia nombre, marca y precio dentro del pedido, para que el historial no cambie si luego se
        // edita el producto.
        items.push({ id: p.id, nombre: p.nombre, marca: p.marca, precio: p.precio, cant: l.cant });
      }
      // Un pedido vacío no se permite.
      if (!items.length) throw new Error('El carrito está vacío.');
      // Descuenta del inventario lo pedido (el stock queda reservado).
      items.forEach(i => A.productos.ajustarStock(i.id, -i.cant));
      // Pedidos existentes.
      const lista = A.pedidos.todos();
      // Calcula el siguiente número: el mayor existente + 1.
      const n = lista.reduce((m, p) => Math.max(m, parseInt(p.id.slice(2), 10) || 0), 0) + 1;
      // Objeto del pedido: datos del cliente y entrega, ítems, total y estado 'Pendiente'.
      const ped = {
        id: 'P-' + String(n).padStart(4, '0'), usuarioId: usuario.id, cliente: entrega.nombre, correo: usuario.correo,
        telefono: entrega.telefono, ciudad: entrega.ciudad, direccion: entrega.direccion, notas: entrega.notas || '', pago: entrega.pago,
        items, total: A.suma(items, i => i.precio * i.cant), estado: 'Pendiente', fecha: new Date().toISOString()
      };
      // Agrega, guarda y devuelve el pedido.
      lista.push(ped); escribir(K.ped, lista); return ped;
    },
    // Cambia el estado y mantiene el inventario coherente (cancelar devuelve stock)
    // Cambia el estado y mantiene el inventario coherente.
    cambiarEstado(id, estado) {
      // Busca el pedido.
      const lista = A.pedidos.todos(), p = lista.find(x => x.id === id);
      // Si no existe o ya tiene ese estado, no hace nada.
      if (!p || p.estado === estado) return;
      // Cancelar: devuelve las unidades al inventario.
      if (estado === 'Cancelado') p.items.forEach(i => A.productos.ajustarStock(i.id, i.cant));
      // Reactivar un pedido cancelado: comprueba que haya stock y lo vuelve a reservar.
      else if (p.estado === 'Cancelado') {
        // Productos actuales.
        const prods = A.productos.todos();
        // Verifica cada ítem.
        for (const i of p.items) { const pr = prods.find(x => x.id === i.id); if (!pr || pr.stock < i.cant) throw new Error('No hay stock para reactivar este pedido.'); }
        // Descuenta otra vez las unidades.
        p.items.forEach(i => A.productos.ajustarStock(i.id, -i.cant));
      }
      // Guarda el nuevo estado.
      p.estado = estado; escribir(K.ped, lista);
    }
  };

  /* ---------- Carrito (uno por usuario) ---------- */
  // Carrito: uno por usuario (la clave incluye su id).
  A.carrito = { leer: uid => leer(K.car + uid, []), guardar: (uid, l) => escribir(K.car + uid, l) };

  /* ---------- Datos de ejemplo (la primera vez que se abre el sitio) ---------- */
  // Datos de ejemplo de productos: nombre, marca, categoría, uso, precio, stock, stock mínimo, descripción
  // y ruta de la foto (carpeta img/productos/). Si un producto no lleva foto, se usa el dibujo de relleno.
  // Los precios de Omnilife salen del catálogo; los de Ganoderma son de ejemplo y se pueden cambiar.
  const DEMO = [
    ["BIOCROS", "Omnilife", "Bebidas", "Energía natural", 38.0, 40, 8, "Suplemento alimenticio en polvo para preparar bebida energética con vitaminas y minerales. Sabor cítrico. Caja con 30 sobres.", "img/productos/omnilife/biocros.jpg"],
    ["IQU", "Omnilife", "Bebidas", "Neuroenergía", 6.3, 7, 10, "Bebida con pirroloquinolina quinona (PQQ), coenzima Q10 y vitamina D3. Sabor jengibre y mandarina.", "img/productos/omnilife/iqu.jpg"],
    ["EGO 10", "Omnilife", "Bebidas", "Energizante", 4.1, 60, 10, "Bebida energizante con taurina, ribosa y vitaminas del complejo B. Sabor fruta de la pasión.", "img/productos/omnilife/ego-10.jpg"],
    ["AQTÚA", "Omnilife", "Bienestar", "Corazón y circulación", 74.0, 25, 6, "Suplemento alimenticio en polvo con coenzima Q10, magnesio, ribosa y L-carnitina. Sabor mandarina.", "img/productos/omnilife/aqtua.jpg"],
    ["ESTOP PLUS", "Omnilife", "Bienestar", "Colesterol y triglicéridos", 74.5, 18, 6, "Suplemento alimenticio en polvo con fitoesteroles y aceites de almendra y oliva. Sabor avellanas y almendras.", "img/productos/omnilife/estop-plus.jpg"],
    ["COFFEE", "Omnilife", "Bebidas", "Termogénicos", 37.0, 0, 6, "Mezcla de café y cromo para preparar bebida caliente o fría.", "img/productos/omnilife/coffee.jpg"],
    ["DOLCEVITA", "Omnilife", "Bienestar", "Diabéticos", 54.5, 30, 8, "Mezcla de fibra de arroz, manzana y salvado de avena con inulina de agave y café verde. Sabor toronja.", "img/productos/omnilife/dolcevita.jpg"],
    ["STARBIEN", "Omnilife", "Bienestar", "Sistema nervioso", 39.0, 28, 8, "Suplemento alimenticio en polvo con niacina, fibra de manzana, vitaminas C, E y del complejo B. Sabor naranja.", "img/productos/omnilife/starbien.jpg"],
    ["OPTIMUS", "Omnilife", "Bienestar", "Cerebro y circulación", 44.5, 22, 6, "Suplemento alimenticio en polvo con vitaminas, colina, taurina y minerales. Sabor lima-limón.", "img/productos/omnilife/optimus.jpg"],
    ["FLU-Y", "Omnilife", "Bienestar", "Relajación", 26.0, 35, 8, "Cápsulas con magnesio y extracto de naranja dulce. Sabor naranja dulce.", "img/productos/omnilife/flu-y.jpg"],
    ["FIBER'NPLUS", "Omnilife", "Nutrición", "Sistema digestivo", 57.5, 20, 6, "Mezcla de fibra de salvado de avena, de maíz y de soya con inulina. Sabor durazno.", "img/productos/omnilife/fibernplus.jpg"],
    ["ALOEBETA", "Omnilife", "Bebidas", "Limpia y desintoxica", 4.1, 45, 10, "Bebida con sábila (aloe vera), betacaroteno y vitaminas C y E. Sabor piña.", "img/productos/omnilife/aloebeta.jpg"],
    ["PROBIOTIC", "Omnilife", "Bienestar", "Sistema digestivo", 50.5, 26, 6, "Suplemento alimenticio en polvo con probióticos, fibra prebiótica, selenio, zinc y vitamina B12. Sabor limón mora.", "img/productos/omnilife/probiotic.jpg"],
    ["EGO PLANT", "Omnilife", "Bebidas", "Sistema renal", 4.1, 50, 10, "Bebida con extractos vegetales, vitaminas B12, D y E. Sabor herbal.", "img/productos/omnilife/ego-plant.jpg"],
    ["KOLINA", "Omnilife", "Bebidas", "Sistema digestivo", 4.1, 40, 10, "Bebida con extractos de piña y coco y ácido caprílico. Sabor toronja.", "img/productos/omnilife/kolina.jpg"],
    ["EGOFRUTAS", "Omnilife", "Bebidas", "Hígado sano", 4.25, 38, 10, "Bebida con extracto de regaliz y vitaminas del complejo B y C. Sabor frutas del bosque.", "img/productos/omnilife/egofrutas.jpg"],
    ["CAFEZZINO PLUS", "Omnilife", "Bebidas", "Control de peso", 46.0, 3, 5, "Mezcla de café soluble colombiano y extracto de café verde, para preparar en caja de varios sobres.", "img/productos/omnilife/cafezzino-plus.jpg"],
    ["EGOLIFE", "Omnilife", "Bebidas", "Hidratante natural", 35.5, 32, 8, "Bebida en polvo con electrolitos, carbohidratos y vitaminas. Sabor piña. Caja con 30 sobres.", "img/productos/omnilife/egolife.jpg"],
    ["TEATINO SUPREME", "Omnilife", "Bienestar", "Control de peso", 68.0, 16, 5, "Suplemento con L-carnitina, L-tirosina, alcachofa, romero y algas marinas.", "img/productos/omnilife/teatino-supreme.jpg"],
    ["TEATINO", "Omnilife", "Bienestar", "Control de peso", 39.0, 34, 8, "Bebida a base de té negro y cromo. Sabor limón.", "img/productos/omnilife/teatino.jpg"],
    ["OMNIPLUS", "Omnilife", "Bienestar", "Defensas", 61.5, 24, 6, "Suplemento alimenticio con vitaminas y minerales concentrados. Sabor frutas y naranja.", "img/productos/omnilife/omniplus.jpg"],
    ["UZO", "Omnilife", "Nutrición", "Defensas", 122.0, 12, 4, "Mezcla en polvo con salvado de arroz modificado, selenio, vitamina E y fibra de avena. Sabor vainilla francesa.", "img/productos/omnilife/uzo.jpg"],
    ["ONECMIX", "Omnilife", "Bienestar", "Antioxidante", 36.5, 29, 8, "Suplemento con glutatión, cisteína, vitaminas y minerales. Sabor mango verde. Caja con 30 sobres.", "img/productos/omnilife/onecmix.jpg"],
    ["OMNIOST", "Omnilife", "Bienestar", "Sistema óseo", 49.0, 21, 6, "Suplemento con vitamina C, D, K2, calcio, fósforo, magnesio y zinc. Sabor plátano.", "img/productos/omnilife/omniost.jpg"],
    ["UNDÚ", "Omnilife", "Bienestar", "Regenerador de tejidos", 66.0, 15, 5, "Suplemento con sulfato de condroitina, clorhidrato de glucosamina y extractos naturales.", "img/productos/omnilife/undu.jpg"],
    ["POWER MAKER", "Omnilife", "Nutrición", "Regenerador de tejidos", 69.0, 19, 6, "Suplemento en polvo con arginina, taurina, glicina, minerales y vitaminas. Sabor naranja.", "img/productos/omnilife/power-maker.jpg"],
    ["HOMO PLUS", "Omnilife", "Bienestar", "Sistema hormonal masculino", 38.0, 23, 6, "Suplemento con boro, vitaminas C y E, calcio, zinc, cromo y aceites vegetales.", "img/productos/omnilife/homo-plus.jpg"],
    ["VKIDS", "Omnilife", "Nutrición", "Para bebés y niños", 53.5, 27, 8, "Bebida en polvo sin derivados de la vaca, con betaglucanos, DHA (omega 3) y vitaminas.", "img/productos/omnilife/vkids.jpg"],
    ["SUPERMIX", "Omnilife", "Nutrición", "Alimento completo", 57.0, 17, 6, "Alimento en polvo con proteínas, minerales, carbohidratos y vitaminas. Sabor vainilla.", "img/productos/omnilife/supermix.jpg"],
    ["FEM PLUS", "Omnilife", "Bienestar", "Sistema hormonal femenino", 39.0, 31, 8, "Suplemento en polvo con vitaminas A, C y E, cromo, niacina y arginina. Sabor durazno.", "img/productos/omnilife/fem-plus.jpg"],
    ["Gano Plus", "Ganoderma", "Bienestar", "Defensas", 38.0, 20, 5, "Producto con Ganoderma lucidum de tercera generación. Precio de ejemplo.", "img/productos/ganoderma/gano-plus.jpg"],
    ["Piel & Brillo (P8B)", "Ganoderma", "Cuidado personal", "Cuidado del cabello", 18.5, 30, 6, "Línea de baño con Ganoderma: shampoo, acondicionador y exfoliante. Precio de ejemplo.", "img/productos/ganoderma/p8b-piel-brillo.jpg"],
    ["Kibnabalu dentífrico", "Ganoderma", "Cuidado personal", "Higiene bucal", 8.75, 28, 8, "Pasta dental con Ganoderma de uso diario. Precio de ejemplo.", "img/productos/ganoderma/kibnabalu.jpg"],
    ["Kibnabalu Transparent Soap", "Ganoderma", "Cuidado personal", "Higiene", 9.5, 45, 10, "Jabón transparente con Ganoderma y aloe. Precio de ejemplo.", "img/productos/ganoderma/kibnabalu-transparent-soap.jpg"],
    ["Luvoco", "Ganoderma", "Bebidas", "Desayuno", 24.0, 26, 6, "Café en cápsulas con Ganoderma: fuerte, medio y suave. Precio de ejemplo.", "img/productos/ganoderma/luvoco.jpg"],
    ["PIOIR C'real Spirulina", "Ganoderma", "Nutrición", "Desayuno", 16.0, 22, 6, "Mezcla de cereales con espirulina y Ganoderma para el desayuno. Precio de ejemplo.", "img/productos/ganoderma/pioir-creal-spirulina.jpg"],
    ["PIOIR Cápsulas", "Ganoderma", "Bienestar", "Energía diaria", 38.0, 18, 6, "Cápsulas de Ganoderma y Excellium. Precio de ejemplo.", "img/productos/ganoderma/pioir-capsulas.jpg"],
    ["RESKINE Colágeno Drink", "Ganoderma", "Bienestar", "Cuidado de la piel", 32.0, 14, 5, "Bebida de colágeno con Ganoderma lucidum. Precio de ejemplo.", "img/productos/ganoderma/reskine-colageno-drink.jpg"],
    ["PIOIR Café 3 en 1", "Ganoderma", "Bebidas", "Desayuno", 21.0, 50, 10, "Café 3 en 1 con Ganoderma. Precio de ejemplo.", "img/productos/ganoderma/pioir-cafe-3-en-1.jpg"],
    ["PIOIR Chocolate", "Ganoderma", "Bebidas", "Relajación", 19.5, 35, 8, "Bebida de chocolate con Ganoderma. Precio de ejemplo.", "img/productos/ganoderma/pioir-chocolate.jpg"],
    ["PIOIR Café Negro", "Ganoderma", "Bebidas", "Desayuno", 20.0, 40, 8, "Café negro con Ganoderma. Precio de ejemplo.", "img/productos/ganoderma/pioir-cafe-negro.jpg"],
    ["Mocha Rico", "Ganoderma", "Bebidas", "Desayuno", 22.0, 33, 8, "Línea Rico: bebida sabor moca con Ganoderma. Precio de ejemplo.", "img/productos/ganoderma/mocha-rico.jpg"],
    ["Latte Rico", "Ganoderma", "Bebidas", "Desayuno", 22.0, 29, 8, "Línea Rico: bebida sabor latte con Ganoderma. Precio de ejemplo.", "img/productos/ganoderma/latte-rico.jpg"],
    ["Shoko Rico", "Ganoderma", "Bebidas", "Relajación", 22.0, 25, 8, "Línea Rico: bebida de chocolate con Ganoderma. Precio de ejemplo.", "img/productos/ganoderma/shoko-rico.jpg"]
  ];

  // Número de versión de los datos de ejemplo; si cambia, el sitio vuelve a cargar el catálogo.
  const VERSION_DATOS = 2;

  // 'Siembra' los datos de ejemplo la primera vez que se abre el sitio.
  async function sembrar() {
    // Si ya se sembró con esta versión del catálogo, no repite.
    if (leer(K.ini, false) === VERSION_DATOS) return;
    // Si había datos de una versión anterior (por ejemplo, sin fotos), se borran para cargar el catálogo nuevo.
    try { Object.keys(localStorage).filter(k => k.startsWith('aura_') && k !== K.ses && k !== 'aura_tema').forEach(k => localStorage.removeItem(k)); } catch (e) { /* nada */ }
    // Convierte cada fila de DEMO en un producto completo (id prod-1, prod-2...).
    const prods = DEMO.map((d, i) => ({ id: 'prod-' + (i + 1), nombre: d[0], marca: d[1], categoria: d[2], uso: d[3], precio: d[4], stock: d[5], minimo: d[6], descripcion: d[7], imagen: d[8] || null, activo: true, creado: new Date().toISOString() }));
    // Guarda los productos.
    escribir(K.prod, prods);
    // Fecha actual para 'creado'.
    const ahora = new Date().toISOString();
    // Crea la cuenta del administrador y la del cliente demo con la contraseña convertida en hash.
    const usuarios = [
      { id: 'u-admin', nombre: CFG.admin.nombre, correo: CFG.admin.correo, telefono: '', ciudad: '', rol: 'admin', claveHash: await A.hash(CFG.admin.clave), creado: ahora },
      { id: 'u-demo', nombre: CFG.demoCliente.nombre, correo: CFG.demoCliente.correo, telefono: CFG.demoCliente.telefono, ciudad: CFG.demoCliente.ciudad, rol: 'usuario', claveHash: await A.hash(CFG.demoCliente.clave), creado: ahora }
    ];
    // Guarda los usuarios.
    escribir(K.usr, usuarios);
    // Pedidos de ejemplo repartidos en la última semana para que el dashboard se vea con datos
    // Plan de pedidos de ejemplo: [hace cuántos días, estado, [[número de producto, cantidad]...]].
    const plan = [[6, 'Entregado', [[1, 2], [7, 1]]], [5, 'Entregado', [[10, 1]]], [4, 'Entregado', [[5, 2], [11, 3]]], [3, 'En camino', [[8, 2], [4, 1]]], [2, 'Confirmado', [[2, 5], [12, 2]]], [1, 'Pendiente', [[7, 2], [3, 1]]], [0, 'Pendiente', [[6, 1], [1, 1]]], [2, 'Cancelado', [[9, 1]]]];
    // Convierte cada plan en un pedido completo con fecha y total.
    const peds = plan.map((p, i) => {
      // Arma los ítems a partir de los productos.
      const items = p[2].map(([n, c]) => { const pr = prods[n - 1]; return { id: pr.id, nombre: pr.nombre, marca: pr.marca, precio: pr.precio, cant: c }; });
      // Fecha del pedido: hoy menos N días (y unas horas de diferencia).
      const f = new Date(Date.now() - p[0] * 864e5 - i * 36e5);
      // El pedido de ejemplo; el pago alterna entre Transferencia y Contra entrega.
      return { id: 'P-' + String(i + 1).padStart(4, '0'), usuarioId: 'u-demo', cliente: CFG.demoCliente.nombre, correo: CFG.demoCliente.correo, telefono: CFG.demoCliente.telefono, ciudad: 'Quevedo', direccion: 'Av. Principal y calle 5 (ejemplo)', notas: '', pago: i % 2 ? 'Transferencia' : 'Contra entrega', items, total: A.suma(items, x => x.precio * x.cant), estado: p[1], fecha: f.toISOString() };
    });
    // Guarda los pedidos.
    escribir(K.ped, peds);
    // Marca que ya se sembró.
    escribir(K.ini, VERSION_DATOS);
  }
  // Promesa que las páginas esperan con 'await Aura.listo' antes de leer datos.
  A.listo = sembrar(); // las páginas hacen: await Aura.listo

  // Borra los datos y vuelve a crear los de ejemplo (la sesión se conserva)
  // Botón 'Restablecer datos' del administrador.
  A.reiniciarDatos = async () => {
    // Borra todas las claves 'aura_' excepto la sesión y el tema.
    try { Object.keys(localStorage).filter(k => k.startsWith('aura_') && k !== K.ses && k !== 'aura_tema').forEach(k => localStorage.removeItem(k)); } catch (e) { /* nada */ }
    // Vuelve a crear los datos de ejemplo.
    await sembrar();
  };
})();
