# Base compartida

Versión de la base: **1** (TotoDev 0.8.0). Subí este número cada vez que cambie un token o un componente: `sistema-diseno` lo compara con el que anota cada proyecto.

Lo que comparten todos tus proyectos: colores por rol, escalas de texto y espaciado, radios, sombras, movimiento y cuatro componentes comunes. Cada proyecto la hereda y en su `design/sistema/SISTEMA.md` dice qué agrega o cambia, con su porqué.

| Archivo | Qué es |
|---|---|
| `tokens.css` | Los tokens, en variables CSS `--td-*`, con tema claro (`:root`) y oscuro (`[data-tema="oscuro"]`). |
| `componentes.css` | Botón, campo, tabla e insignia de estado: medidas y estados de referencia, solo con tokens. |
| `muestra.html` | Muestra para abrir en el navegador y ver todo junto, en los dos temas. |

**Fuente única:** esta carpeta, dentro del plugin. Un proyecto no edita su copia de `tokens.css`: lo que cambia va en su propio archivo de tokens (`sistema-diseno` explica cómo). Cambiar la base es una decisión del usuario para todos los proyectos; se hace acá y se anota en el CHANGELOG del plugin.

**Tu marca:** `--td-marca` (`#0a1826`) y la familia `--td-acento-*` son un azul marino neutro de partida. Para usar tu marca, cambialos acá verificando contraste en los dos temas.

## Colores: por rol, nunca por nombre

Los tokens dicen **para qué** se usa el color (`--td-texto-2`), no **cuál** es (`gris-600`). Por qué: si cambia la marca o se agrega un tema, se cambia el valor en un lugar y nadie tiene que revisar pantallas.

| Rol | Tokens | Para qué |
|---|---|---|
| Fondo | `fondo`, `superficie`, `superficie-2` | Detrás de todo; paneles, tablas y campos; encabezado de tabla y hover |
| Borde | `borde-suave`, `borde`, `borde-control` | Separadores; contorno de tarjetas; contorno de campos y botones secundarios |
| Texto | `texto`, `texto-2`, `texto-3` | Principal; secundario (etiquetas, ayudas, encabezados de tabla); placeholder y deshabilitado |
| Acento | `acento`, `acento-hover`, `acento-fondo`, `acento-borde`, `acento-texto`, `sobre-acento`, `foco` | Acción principal, selección, links, anillo de foco |
| Peligro | `peligro`, `peligro-fondo`, `peligro-texto` | Lo destructivo, errores, vencido |
| Éxito | `exito`, `exito-fondo`, `exito-texto` | Cobrado, guardado, al día |
| Aviso | `aviso`, `sobre-aviso`, `aviso-fondo`, `aviso-texto` | A revisar, vence hoy, stock bajo |
| Marca | `marca` | Solo identidad (logo, barra de título); nunca para acciones |

Reglas:
- **Un color con significado se usa solo para eso.** Rojo es peligro o vencido, nunca decoración. Por qué: si el rojo aparece en todos lados, deja de alertar.
- **Contraste AA en los dos temas** (texto ≥ 4,5:1; bordes de control, foco y texto grande ≥ 3:1), verificado para cada par de esta base. Un token nuevo de un proyecto se verifica igual. Por qué: `reglas-ui V2`.
- **Sin negro ni blanco puros:** el texto más oscuro es `--td-texto` y la superficie más clara es `--td-superficie`. Por qué: el contraste extremo cansa en jornadas de ocho horas.
- **Aviso lleva texto oscuro encima** (`--td-sobre-aviso`). Por qué: el ámbar con texto blanco no llega a 4,5:1.

## Tipografía

- **La fuente del sistema** (`--td-fuente`: Segoe UI en Windows). Por qué: no se descarga, anda sin internet, se ve nítida con ClearType y trae números tabulares.
- **Escala fija:** 12, 13, 14, 16, 18, 22, 28 y 36 px (`--td-texto-xs` a `--td-texto-3xl`). Base 14 px para tablas y formularios; 16 px para campos de caja y lectura; 28–36 px para totales y vuelto. Por qué: con una escala corta, cada tamaño significa algo; 14 px entra mucho dato sin forzar la vista.
- **Tres pesos:** 400 texto, 500 etiquetas y botones, 600 títulos y totales. Por qué: la jerarquía sale de tamaño y peso, no de colores nuevos.
- **Importes con `tabular-nums`** siempre (`reglas-ui N1`).

## Espaciado y medidas

- **Escala de 4 px:** 4, 8, 12, 16, 20, 24, 32, 40, 48 (`--td-esp-1` a `--td-esp-12`). Por qué: elegir entre nueve valores es más rápido y más parejo que inventar un número cada vez.
- **Controles de 36 px** en escritorio y **48 px** para la acción principal de caja y en pantallas táctiles. Filas de tabla de 36 px (44 px en táctil). Por qué: 36 px es denso pero cómodo con mouse; 48 px se acierta con el dedo o apurado.

## Radios, sombras y movimiento

- **Radios:** 4 px insignias, 6 px botones y campos, 8 px tarjetas y diálogos. Por qué: esquinas apenas suavizadas; una herramienta no tiene que parecer de juguete.
- **Sombras solo en lo que flota** (menús, diálogos). Las tarjetas van con borde. Por qué: la sombra dice "esto está encima"; si todo tiene sombra, no dice nada.
- **Movimiento:** 120–180 ms con `ease-out`, y 0 con `prefers-reduced-motion` (ya está en `tokens.css`). Por qué: `reglas-ui M1`.

## Componentes comunes

Los cuatro están en `componentes.css`. Cada proyecto los implementa en su stack con estas medidas y estados (componente propio, variante de shadcn, etc.).

**Botón**
- Variantes: primario (acento), secundario (borde de control), peligro, fantasma (acciones de tabla y terciarias). Tamaños: normal (36 px) y grande (48 px).
- Estados: normal, hover, foco (anillo de 2 px), deshabilitado, cargando (`aria-busy`: conserva texto y ancho, indicador al lado, no recibe otro clic).
- Reglas: **un solo primario por pantalla o diálogo** (por qué: el Enter y la vista tienen que saber cuál es la acción principal); el texto dice la acción (`reglas-ui X1`); el atajo se muestra dentro (`.td-atajo`) o en el tooltip.

**Campo**
- Anatomía: etiqueta arriba, control, y debajo ayuda o error (nunca los dos). Error con `aria-invalid` y borde de peligro.
- `<select>` y `<option>` con fondo y color de tokens (`reglas-ui V3`). Campos de importe alineados a la derecha con `tabular-nums` (`.td-num`).

**Tabla**
- Encabezado fijo arriba, en `superficie-2` y `texto-2`. Filas de 36 px separadas por `borde-suave`, sin cebra. Hover en `superficie-2`; seleccionada en `acento-fondo` con una línea de acento a la izquierda; foco de fila visible.
- Columnas de importe y cantidad a la derecha (`.td-num`). Por qué la línea a la izquierda: la selección se ve aunque el monitor muestre mal el celeste.

**Insignia de estado**
- Variantes: éxito, aviso, peligro, info y neutra. Siempre con texto y un punto de color. Por qué: `reglas-ui V2`, nunca solo color.

## Para proyectos con Tailwind o shadcn

shadcn usa sus propias variables (`--background`, `--foreground`, `--primary`, `--destructive`, `--border`, `--input`, `--ring`, `--muted`, `--muted-foreground`…). El archivo de tokens del proyecto las define **a partir de** las `--td-*` (por ejemplo `--primary: var(--td-acento)`, `--ring: var(--td-foco)`, `--input: var(--td-borde-control)`), y el tema oscuro de shadcn (`.dark`) se alinea con `[data-tema="oscuro"]`. Así el proyecto sigue usando shadcn y los colores salen de la base. Si el proyecto usa la versión vieja de shadcn, que espera tripletes HSL (`hsl(var(--primary))`), el archivo de tokens escribe los valores convertidos y anota al lado de cada uno de qué `--td-*` sale.
