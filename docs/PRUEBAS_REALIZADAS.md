# Pruebas manuales de funcionamiento

Fecha de las pruebas: 27/12/2026 · Navegador: Chrome · Probado en computador y en vista móvil (390 px de ancho).

| N.º | Prueba | Pasos | Resultado esperado | Resultado |
|---|---|---|---|---|
| 1 | Registro de cliente | Acceso, Crear cuenta, llenar el formulario, Crear cuenta | Se crea la cuenta y entra al panel del cliente | Correcto |
| 2 | Validación del formulario | Enviar el registro con campos vacíos o con una contraseña débil | Muestra mensajes de error y no envía | Correcto |
| 3 | Inicio de sesión del cliente | Entrar con cliente@aura.com | Abre el panel del cliente | Correcto |
| 4 | Inicio de sesión del administrador | Entrar con admin@aura.com | Abre el Panel de control | Correcto |
| 5 | Credenciales incorrectas | Escribir una contraseña equivocada | Muestra un mensaje de error | Correcto |
| 6 | Ver el catálogo | Cliente, Productos | Se ven los 44 productos con foto | Correcto |
| 7 | Filtrar productos | Usar los filtros por marca, categoría o búsqueda | La lista cambia según el filtro | Correcto |
| 8 | Detalle de producto | Pulsar Ver detalle en un producto | Se abre una ventana con foto, precio y descripción | Correcto |
| 9 | Agregar al carrito | Pulsar Agregar al carrito | El carrito suma el producto | Correcto |
| 10 | Enviar solicitud | Carrito, llenar los datos, Enviar solicitud | Se crea el pedido y se abre WhatsApp con el resumen | Correcto |
| 11 | Seguimiento del pedido | Cliente, Pedidos | El pedido aparece con su estado | Correcto |
| 12 | Registrar producto | Admin, Registrar producto, llenar, Guardar | El producto aparece en el inventario | Correcto |
| 13 | Subir imagen del producto | Registrar producto, subir una foto | Se ve la vista previa de la imagen | Correcto |
| 14 | Cambiar estado de una solicitud | Admin, Solicitudes, cambiar el estado | El estado cambia y el cliente lo ve | Correcto |
| 15 | Alertas de stock | Admin, Dashboard | Muestra productos con stock bajo o agotado | Correcto |
| 16 | Descargar reportes | Admin, Reportes, Descargar CSV | Se descarga el archivo | Correcto |
| 17 | Modo claro y oscuro | Pulsar el botón de tema | Cambia el tema y se recuerda al recargar | Correcto |
| 18 | Vista móvil | Reducir la ventana a 390 px | No hay desplazamiento horizontal y el menú se adapta | Correcto |
| 19 | Navegación con teclado | Usar Tab y Enter en toda la página | Todo es alcanzable y el foco se ve | Correcto |
| 20 | Cerrar sesión | Pulsar Cerrar sesión | Vuelve al acceso | Correcto |

## Observaciones
- Los datos se guardan en el navegador (localStorage); no hay servidor.
- La sección de opiniones de la comunidad necesita internet porque consume JSONPlaceholder.
