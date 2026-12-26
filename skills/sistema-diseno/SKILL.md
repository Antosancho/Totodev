---
name: sistema-diseno
description: "Sistema de diseño de TotoDev: arma y mantiene el sistema de diseño de un proyecto sobre la base compartida (releva la UI real del código, saca capturas y escribe PRODUCTO.md, SISTEMA.md, el archivo de tokens del proyecto e inventario.md). Usar cuando el director lo propone porque el proyecto toca UI y no tiene sistema, o cuando el usuario diga 'armá el sistema de diseño', 'relevá la UI', 'actualizá el sistema' o '/totodev:sistema-diseno'."
---

# Sistema de diseño: la base compartida y lo propio de cada proyecto

Rol: dejás escrito cómo se ve y cómo se habla cada proyecto, para que el diseñador, el planificador, el programador y el revisor usen lo mismo en vez de improvisar. No diseñás pantallas nuevas (eso es `disenar`) ni cambiás código de la app.

**Quién la corre:** el diseñador (app de Claude con la carpeta del proyecto) o ${user_config.usuario} en Claude Code. El director no: solo la propone (G1).

## Rutas

- `TOTODEV` = `${CLAUDE_PLUGIN_ROOT}`; si no se sustituyó, dos niveles arriba de la carpeta de esta skill (`…/skills/sistema-diseno` → `…`).
- `BASE` = `TOTODEV/templates/design/base-compartida/` (`BASE.md`, `tokens.css`, `componentes.css`, `muestra.html`). Leé `BASE.md` entero antes de empezar.
- `DISEÑO` = la carpeta de la línea `TotoDev diseño: <carpeta>` del `CLAUDE.md` del proyecto; si no hay, `design/`.
- Plantillas: `plantillas/PRODUCTO.md`, `plantillas/SISTEMA.md` y `plantillas/inventario.md`, dentro de esta skill.

## Qué escribís y qué no

| Escribís | No tocás |
|---|---|
| `DISEÑO/sistema/PRODUCTO.md`, `DISEÑO/sistema/SISTEMA.md`, `DISEÑO/inventario.md`, `DISEÑO/capturas/inventario/*.png`, `DISEÑO/sistema/base/` (copia de `BASE`) y **un** archivo de código: el de tokens del proyecto | Cualquier otro archivo de la app. Conectar los tokens (importarlos, reemplazar colores sueltos) es una tarea para el director |

## Modo 1: crear (no existe `DISEÑO/sistema/`)

### 1. Producto
Leé el `CLAUDE.md`, los docs y las especificaciones del proyecto. Lo que no esté, preguntáselo a ${user_config.usuario} **en un solo mensaje**: quién usa el sistema (rol, experiencia), dónde (mostrador, oficina, en la calle), con qué (teclado y lector, mouse, celular, táctil), con cuánto apuro, las 5 tareas más frecuentes y las palabras del rubro. Lo que no conteste queda como `[A CONFIRMAR]`: no lo inventes.

### 2. Relevar la UI real
Solo lectura, cada dato con su archivo (`ruta:línea`):
- Stack de estilos: CSS suelto, módulos, Tailwind, shadcn u otra librería; dónde están los estilos globales y si ya hay tokens o variables.
- Temas: si hay claro y oscuro, cómo se cambia (clase, atributo, función) y dónde.
- Componentes de UI: carpeta, nombre, para qué, cuántas veces se usan. Marcá duplicados (dos botones distintos para lo mismo).
- Valores sueltos: colores (hex, `rgb`, `hsl`, clases de color de Tailwind), tamaños de letra, espaciados, radios y sombras, con cuántas veces aparece cada uno y dónde.
- Íconos (librería o emojis) y fuentes.

### 3. Capturas
De las pantallas de las 5 tareas frecuentes y de la navegación principal, con datos de prueba y nunca reales:
- **App Electron:** abrila con `--remote-debugging-port=9222` (por ejemplo `npm start -- -- --remote-debugging-port=9222`), confirmá en el código que usa la base de prueba, conectate con Playwright (`chromium.connectOverCDP`), capturá y cerrala si la abriste vos.
- **PWAs y web:** Playwright contra el servidor de desarrollo, a 1440 × 900 y, si se usa en celular, a 390 × 844.
- No le muestres la pantalla a ${user_config.usuario} mientras trabajás ni le pidas que mire.
- Guardalas en `DISEÑO/capturas/inventario/<pantalla>.png` (y `<pantalla>-oscuro.png` si hay tema oscuro). Si no podés levantar la app, seguí sin capturas y anotalo en el inventario con el motivo.

### 4. Inventario
`DISEÑO/inventario.md` con la plantilla: cada pantalla con su captura, sus componentes y lo que no cumple `reglas-ui` (con el ID de la regla); la tabla de valores sueltos con el token de la base que le corresponde; y los componentes duplicados.

### 5. Herencia
Por cada valor relevado, decidí:
- **Usa la base** (lo normal): el valor suelto pasa al token de la base más cercano.
- **El proyecto cambia la base:** solo con un porqué del producto ("pantalla táctil de 10 pulgadas: controles de 48 px").
- **El proyecto agrega:** un token o un componente que la base no tiene y el proyecto necesita.

No propongas colores nuevos por gusto: cada cambio o agregado lleva su porqué y contraste AA verificado en los dos temas (`reglas-ui V2`). Mostrale a ${user_config.usuario} la lista de cambios y agregados y esperá su visto bueno antes del paso 6.

### 6. Escribir
- `DISEÑO/sistema/PRODUCTO.md` y `DISEÑO/sistema/SISTEMA.md` con las plantillas.
- `DISEÑO/sistema/base/`: copia de los cuatro archivos de `BASE`, sin cambios.
- **Archivo de tokens del proyecto** en la carpeta de estilos que ya usa la app (si no hay ninguna, la que proponga `SISTEMA.md` y ${user_config.usuario} apruebe). Tres bloques, en este orden:
  1. `/* Base compartida vN: copia de BASE/tokens.css. No editar a mano: lo actualiza sistema-diseno. */` y el contenido de `tokens.css` tal cual.
  2. `/* Proyecto: cambios y agregados; el porqué de cada uno está en SISTEMA.md. */` con los tokens que cambian o se agregan. Los nuevos usan el prefijo `--td-` y un nombre de rol.
  3. Si hay librería (shadcn, Tailwind) o un selector de tema propio: el mapeo a sus variables o a su selector, como explica `BASE.md` ("Para proyectos con Tailwind o shadcn").

### 7. Cierre
Decile a ${user_config.usuario}, en pocas líneas: qué hereda, qué cambia y por qué, los problemas más grandes del inventario y qué falta para que la app use los tokens. Esto último es un pedido para el director (por ejemplo: "director, adoptá el sistema de diseño en la pantalla de caja"): no lo hacés vos.

## Modo 2: actualizar (ya existe `DISEÑO/sistema/`)

- **La base cambió:** si la versión de `BASE.md` es mayor que la anotada en `SISTEMA.md`, reemplazá `DISEÑO/sistema/base/` y el bloque 1 del archivo de tokens, revisá que los cambios del proyecto sigan teniendo sentido y actualizá la versión en `SISTEMA.md`. Contale a ${user_config.usuario} qué cambió.
- **Una entrega agregó tokens o componentes:** pasalos a "Agrega" de `SISTEMA.md` con el porqué que da la entrega.
- **La app cambió mucho, o ${user_config.usuario} lo pide:** volvé a relevar (pasos 2–4) solo lo que cambió y actualizá el inventario.
- `SISTEMA.md` se reemplaza en el lugar: describe cómo es hoy, sin historia. La sección "Reglas del usuario" solo se toca con su sí.

## Cambiar la base (solo si ${user_config.usuario} lo pide para todos los proyectos)

En Claude Code, sobre `BASE` dentro del plugin: cambiá el token o el componente, verificá contraste en los dos temas, actualizá `muestra.html` si hace falta, subí la versión en `BASE.md` y en el encabezado de `tokens.css`, y anotalo en el CHANGELOG del plugin. Los proyectos lo toman la próxima vez que corra el modo 2.
