# Problemas encontrados y cómo se resolvieron

| N.º | Herramienta | Problema | Solución |
|---|---|---|---|
| 1 | WAVE | Referencias ARIA rotas: las ventanas de detalle apuntaban con `aria-labelledby` a un título creado después con JavaScript | Se usó un `aria-label` fijo |
| 2 | WAVE | Enlaces a la misma página rotos: las secciones de los paneles no tenían `id` | Se asignó a cada sección el mismo nombre que usa el menú (`#inventario`, `#pedidos`, etc.) |
| 3 | WAVE | Contraste muy bajo (2.9:1) en la insignia de «Solicitudes» del menú | Se cambió a un fondo más oscuro con texto claro |
| 4 | WAVE | «Possible heading»: las cifras y precios eran párrafos grandes en negrita | Se cambiaron a `div` para que no parezcan encabezados falsos |
| 5 | WAVE | Enlace redundante: el logo y el botón «Volver al inicio» iban al mismo destino | El logo del panel va al inicio del panel; en el acceso es solo imagen |
| 6 | Lighthouse | Orden de encabezados: el catálogo saltaba de `h1` a `h3` | Se añadió un `h2` oculto visualmente «Listado de productos» |
| 7 | Validador HTML | Un `select` obligatorio sin opción vacía, una imagen con `src` vacío y un `autocomplete` no válido | Se corrigieron los tres atributos |
| 8 | Validador CSS | Una máscara con sintaxis no válida y una regla `@property` no admitida | Se reemplazaron por una animación equivalente con `box-shadow` |
| 9 | Pruebas | Las imágenes de los productos no cargaban en los paneles de la carpeta `html/` | Se agregó una función que ajusta la ruta de la imagen según la página |
| 10 | Pruebas | Se veían productos viejos sin foto por los datos guardados en el navegador | Se agregó un número de versión de los datos para que el catálogo se recargue solo |

## Aprendizajes
- Usar HTML nativo siempre que sea posible y WAI-ARIA solo cuando HTML no basta.
- Probar las páginas en modo móvil, en modo claro y oscuro, y con el teclado.
