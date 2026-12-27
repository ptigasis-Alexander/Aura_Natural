<div align="center">

# 🌿 Aura Natural

**Tienda de productos Omnilife y Ganoderma**

Proyecto Fin de Curso · Frontend

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript&logoColor=black)

</div>

---

## 📑 Contenido

- [Cómo abrirlo](#-cómo-abrirlo)
- [Cuentas de prueba](#-cuentas-de-prueba)
- [Estructura de carpetas](#-estructura-de-carpetas)
- [Configuración](#-configuración)
- [Productos y fotos](#-productos-y-fotos)
- [Limitaciones](#-limitaciones)
- [Integrantes](#-integrantes)
- [Sitio publicado](#-sitio-publicado)

---

## 🚀 Cómo abrirlo

Abre `index.html` con doble clic. **No necesita servidor.**
Los datos se guardan en el navegador (`localStorage`).

---

## 🔑 Cuentas de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador (dueño) | `admin@aura.com` | `Admin2026!` |
| Cliente | `cliente@aura.com` | `Cliente2026!` |

> También puedes crear tu propia cuenta de cliente en **Crear cuenta**.

---

## 📁 Estructura de carpetas

```text
Aura_/
├── index.html          Portada: marcas, productos, API y contacto
├── html/
│   ├── acceso.html     Iniciar sesión / crear cuenta (tarjeta giratoria)
│   ├── usuario.html    Panel del cliente
│   └── admin.html      Panel del administrador
├── css/
│   ├── base.css        Estilos compartidos (colores, botones, formularios, tarjetas)
│   ├── landing.css     Solo la portada
│   ├── acceso.css      Solo el acceso (giro 3D)
│   └── panel.css       Barra lateral y piezas de los dos paneles
├── js/
│   ├── config.js       WhatsApp, textos y cuentas de prueba
│   ├── iconos.js       Iconos SVG
│   ├── utiles.js       Funciones compartidas (tema, avisos, CSV, imágenes…)
│   ├── almacen.js      Datos en localStorage (productos, usuarios, pedidos)
│   ├── api.js          Consulta a JSONPlaceholder (fetch + async/await)
│   ├── landing.js
│   ├── acceso.js
│   ├── usuario.js
│   └── admin.js
├── img/                fondo.svg, hero.svg, marca-*.svg, logo.svg
│   └── productos/      Fotos de Omnilife y Ganoderma
└── docs/               Guías y documentación del proyecto
```

---

## ⚙️ Configuración

### Número de WhatsApp

En `js/config.js`, cambia el número de ejemplo por el real (código de país + número, **sin** `+`):

```js
whatsapp: '593999999999'
```

---

## 🖼️ Productos y fotos

| Tema | Detalle |
|---|---|
| Carpetas | `img/productos/omnilife/` y `img/productos/ganoderma/` |
| Formato | JPG de 800 × 600 (proporción 4:3) |
| Asignación | En la lista `DEMO` de `js/almacen.js`, el último dato es la ruta de la foto |
| Sin foto | Se muestra un dibujo de relleno |
| Precios | Omnilife: tomados del catálogo. Ganoderma: **de ejemplo** |

> 💡 **¿Cambiaste los datos de ejemplo y no se ven?**
> Entra al panel de administrador → **Reportes** → **Restablecer datos de ejemplo**.

---

## ⚠️ Limitaciones

Al no tener servidor:

- Las contraseñas se guardan con hash en el navegador.
- Los datos **no se comparten** entre dispositivos.

En una versión real, esto lo manejaría un backend con base de datos.

---

## 👥 Integrantes

| Integrante | Rol principal |
|---|---|
| Tigasi Sampedro Paul Alexander | Desarrollo del frontend y repositorio |
| Sánchez Centeno Roselin Andreina | Documentación del proyecto |
| Trujillo Vega Mayummy Jailly | Pruebas y control de calidad |

Docente: Palma Jaramillo Mario Andrés · Quinto nivel, paralelo A · UTEQ

---

## 🌐 Sitio publicado

https://ptigasis-alexander.github.io/Aura_Natural/
