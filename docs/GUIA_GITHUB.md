<div align="center">

# 🚀 Guía: subir el proyecto a GitHub y publicarlo en línea

**Aura Natural · GitHub Pages**

Para todo el grupo. **Cada integrante debe tener commits propios.**

</div>

---

## 📑 Contenido

| Paso | Tema | Quién lo hace |
|:---:|---|---|
| 0 | [Preparación](#0--preparación) | Todos |
| 1 | [Crear el repositorio](#1--crear-el-repositorio) | Líder |
| 2 | [Un commit por fase](#2--un-commit-por-fase) | Líder |
| 3 | [Commits de todos](#3--commits-de-todos) | Todos |
| 4 | [Publicar con GitHub Pages](#4--publicar-con-github-pages) | Líder |
| 5 | [Qué entregar](#5--qué-entregar) | Grupo |

Al final: [Problemas comunes](#-problemas-comunes).

---

## 0 · Preparación

*Una sola vez por persona.*

1. Crea tu cuenta en <https://github.com>
2. Instala Git desde <https://git-scm.com/downloads> (en Windows deja las opciones por defecto).
3. Abre **Git Bash** y configura tu nombre y correo:

```bash
git config --global user.name  "Tu Nombre y Apellido"
git config --global user.email "tu-correo@ejemplo.com"
```

> ⚠️ Usa **el mismo correo de tu cuenta de GitHub**. Así los commits salen a tu nombre.

---

## 1 · Crear el repositorio

*Lo hace un solo integrante: el líder.*

1. En GitHub: **New** → nombre `aurora-natural` → **Public** → **no** marques "Add README" → **Create repository**.
2. Descomprime el ZIP y entra a la carpeta `aurora` (la que tiene `index.html`).
3. Abre la terminal en esa carpeta y ejecuta (cambia `USUARIO` por tu usuario):

```bash
git init
git branch -M main
git remote add origin https://github.com/USUARIO/aurora-natural.git
```

---

## 2 · Un commit por fase

*Lo pide la guía del proyecto. Respeta el orden.*

### Fase 1 · HTML5 (semana 2)

```bash
git add index.html html/ README.md docs/
git commit -m "Fase 1: estructura semantica HTML5 y formularios con validacion nativa"
```

> ⚠️ Si no existe la carpeta `docs/`, quítala del comando. Si no, Git dará error y no agregará nada.

### Fase 2 · CSS3 (semana 3)

```bash
git add css/ img/
git commit -m "Fase 2: CSS3 con variables, Grid, Flexbox y diseno mobile-first"
```

### Fase 3 · JavaScript (semana 4)

```bash
git add js/
git commit -m "Fase 3: JavaScript ES6+, consumo de API JSONPlaceholder con fetch y async/await"
```

### Fase 4 · Cierre

```bash
git add .
git commit -m "Fase 4: auditoria Lighthouse/WAVE, bibliografia e informe"
git push -u origin main
```

> 🔑 **¿GitHub pide contraseña?** Usa un *token*, no tu contraseña:
> **Settings** (de tu cuenta) → **Developer settings** → **Personal access tokens** → **Tokens (classic)** → **Generate new token**, con permiso `repo`.
> Otra opción es instalar GitHub Desktop y usar **Publish repository**.

---

## 3 · Commits de todos

> ❗ **Es criterio de evaluación.**

**El líder:**

1. En el repositorio: **Settings → Collaborators → Add people** y agrega a cada compañero.

**Cada compañero:**

2. Acepta la invitación que llega al correo.
3. Descarga el proyecto:

```bash
git clone https://github.com/USUARIO/aurora-natural.git
cd aurora-natural
```

4. Crea su propia rama (recomendado):

```bash
git checkout -b nombre-tarea
```

5. Hace **un cambio real** y lo sube:

```bash
git add .
git commit -m "Describe lo que hiciste"
git push -u origin nombre-tarea
```

6. En GitHub abre un **Pull Request**. El líder lo aprueba con **Merge**.

**Ideas de aportes:**

| Integrante | Aporte |
|:---:|---|
| A | Cambiar el número de WhatsApp en `js/config.js` y subir sus imágenes a `img/` |
| B | Agregar capturas de los validadores en `evidencias/` |
| C | Agregar capturas de Lighthouse y WAVE |
| D | Corregir textos o productos de ejemplo |

> **¿Sin ramas?** Después del commit ejecuta `git pull --rebase` y luego `git push`.

**Ver quién hizo cada commit:** pestaña **Commits** del repositorio, o:

```bash
git log --format="%an - %s"
```

---

## 4 · Publicar con GitHub Pages

*Es gratis.*

1. En el repositorio: **Settings → Pages**.
2. En *Build and deployment*: **Deploy from a branch** → rama `main` → carpeta `/ (root)` → **Save**.
3. Espera 1 o 2 minutos. Tu sitio queda en:

```text
https://USUARIO.github.io/aurora-natural/
```

Usa esa dirección para **Lighthouse**, **WAVE** y la entrega.

---

## 5 · Qué entregar

- [ ] Enlace al repositorio
- [ ] Enlace a GitHub Pages
- [ ] Informe en PDF
- [ ] ZIP del proyecto (por si piden archivos)

---

## 🛠️ Problemas comunes

| Problema | Solución |
|---|---|
| "Page not found" en Pages | `index.html` debe estar en la raíz del repositorio, no dentro de otra carpeta |
| Los datos no se ven en otro dispositivo | Es normal: se guardan en el navegador de cada persona (no hay servidor) |
| No funciona WhatsApp | Revisa el número en `js/config.js` (código de país + número, sin `+`) |