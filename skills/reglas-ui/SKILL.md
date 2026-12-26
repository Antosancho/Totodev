---
name: reglas-ui
description: "Reglas de UI de TotoDev para apps de gestión y POS (escritorio Electron, PWAs): checklist corta y comprobable de teclado, foco, importes, formato local, formularios, estados, contraste, movimiento y textos, cada regla con su porqué. La cargan disenar, plan, revisar y verificar-ui. Usar también cuando el usuario pida 'reglas de UI', 'checklist de UI' o '/totodev:reglas-ui'."
---

# Reglas de UI

Para herramientas de uso diario (caja, stock, cobranzas, preventa): manda la velocidad del que la usa ocho horas por día, no el impacto visual. Cada regla tiene un ID para citarla (`reglas-ui T2`), cómo se comprueba y por qué existe.

**Excepciones:** una regla se rompe solo si `SISTEMA.md` del proyecto o la entrega de diseño lo dicen, con su porqué. Si no está escrito, es un incumplimiento.

## Teclado y foco

- **T1. Todo se hace con teclado y el foco siempre se ve.** Comprobar: recorrer la pantalla solo con Tab, Shift+Tab, Enter, Esc y flechas; el orden de Tab sigue el orden visual; todo control enfocado muestra un anillo (`:focus-visible`) con contraste ≥ 3:1; ningún `outline: none` sin reemplazo. Por qué: el cajero tiene una mano en el lector y otra en el teclado; ir al mouse cuesta segundos en cada venta.
- **T2. El foco arranca en el campo que se usa primero.** Comprobar: al abrir la pantalla o un diálogo, se puede tipear sin hacer clic (en venta, el buscador de producto o el código); al cerrar un diálogo, el foco vuelve a donde estaba. Por qué: un clic de más por operación son cientos por día.
- **T3. Lo frecuente tiene atajo, y el atajo se ve.** Comprobar: cobrar, buscar, nuevo y guardar tienen tecla; el atajo figura en el botón o en su tooltip; no pisa atajos del sistema ni de Electron (Ctrl+R, Ctrl+W, F5, Alt+F4); Enter dispara la acción principal y Esc cierra o cancela. Por qué: el usuario experto vive en el teclado; un atajo que no se ve no se aprende.
- **T4. Las acciones de teclado no se animan.** Comprobar: moverse entre filas, abrir con atajo o confirmar con Enter cambia la pantalla en el acto, sin transición. Por qué: se repiten cientos de veces; cualquier animación se siente como demora.

## Números y formato

- **N1. Importes y cantidades con `tabular-nums` y a la derecha.** Comprobar: en tablas, totales y tickets, `font-variant-numeric: tabular-nums` y alineación a la derecha, con los decimales encolumnados. Por qué: se comparan columnas de un vistazo y los dígitos no "bailan" cuando el total cambia.
- **N2. Formato local, siempre con `Intl`.** Comprobar: moneda, fecha y decimales con `Intl` en el locale del producto (en es-AR: `$ 1.234,56` con `Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })`, fecha `13/12/2026`, coma decimal); el campo de importe acepta coma decimal; nunca se muestra `1234.5` ni `2026-12-13`; nada de formateo a mano con `toFixed` o concatenando. Por qué: así lee y escribe el usuario; un punto mal leído es un error de plata.

## Formularios y acciones

- **F1. Cada campo tiene su `<label>` visible.** Comprobar: todo `<input>`, `<select>` y `<textarea>` tiene `<label>` asociado (o `aria-label` si el diseño lo justifica); el placeholder es un ejemplo, no el nombre del campo. Por qué: el placeholder desaparece al tipear y el lector de pantalla no lo nombra.
- **F2. Los errores van junto al campo.** Comprobar: el mensaje aparece debajo del campo que falla, en texto; al enviar con errores, el foco va al primero. Por qué: un error arriba de todo obliga a buscar qué campo era.
- **F3. El botón de carga conserva su texto y no deja enviar dos veces.** Comprobar: mientras procesa, el botón queda bloqueado, mantiene el texto y el ancho, y suma un indicador al lado; un doble clic o un doble Enter manda una sola vez. Por qué: doble clic en "Cobrar" es una venta duplicada.
- **F4. Lo destructivo se confirma o se puede deshacer.** Comprobar: anular, borrar o cerrar caja pide confirmación que nombra lo que se pierde ("Se anula la venta 1234 de $ 8.500"), con el foco en la opción segura; o se hace y ofrece "Deshacer". Por qué: un Enter de más no puede borrar una venta.

## Estados

- **E1. Vacío, cargando, error y sin permisos siempre están diseñados.** Comprobar: cada pantalla y cada lista tiene los cuatro (o la entrega dice por qué uno no aplica). Cargando: indicador solo si tarda más de ~300 ms, sin saltos de layout al terminar. Error: qué pasó y cómo reintentar. Sin permisos: qué falta y quién lo habilita. Por qué: son los estados que el usuario ve cuando algo sale mal, justo cuando más ayuda necesita.

## Visual

- **V1. Colores, espaciados y radios salen de los tokens.** Comprobar: nada de hex, `rgb()` o px sueltos fuera del archivo de tokens; ni `#000` ni `#fff` puros (usar los tokens de texto y fondo). Por qué: un color suelto es una inconsistencia que nadie va a encontrar después; el negro y blanco puros cansan la vista en jornadas largas.
- **V2. Contraste AA y nunca solo color.** Comprobar: texto ≥ 4,5:1, texto grande y bordes de controles ≥ 3:1; un estado (pagado, vencido, sin stock) lleva también texto o ícono, no solo verde o rojo. Por qué: monitores baratos con brillo alto, sol en el mostrador y uno de cada doce hombres con daltonismo.
- **V3. `<select>` con fondo y color explícitos.** Comprobar: todo `<select>` y sus `<option>` tienen `background-color` y `color` de tokens. Por qué: en Windows el desplegable nativo toma colores del sistema y puede quedar texto blanco sobre blanco.
- **V4. Íconos de la librería del sistema, no emojis.** Comprobar: ningún emoji cumple función de ícono en botones, estados o menús. Por qué: el emoji se ve distinto en cada Windows, no toma el color del texto y no escala igual.

## Movimiento

- **M1. Animaciones cortas y opcionales.** Comprobar: duración < 300 ms (150–200 ms lo normal), `ease-out` al entrar; con `prefers-reduced-motion: reduce`, sin desplazamiento (fundido o nada). Por qué: una animación larga es tiempo de espera; a algunas personas el movimiento las marea.
- **M2. Se anima solo `transform` y `opacity`.** Comprobar: nada de `transition: all` ni animar `width`, `height`, `top` o `left`. Por qué: las PCs de comercio son viejas; animar el layout traba, y `all` anima cosas que nadie quiso animar.

## Textos (en el idioma del producto)

- **X1. El botón dice lo que pasa.** Comprobar: verbo (y objeto si hace falta): "Cobrar", "Guardar cliente", "Anular venta"; nunca "Aceptar", "OK" ni "Enviar"; el aviso posterior repite la palabra ("Venta cobrada"). Por qué: el usuario confirma leyendo una palabra, no un párrafo.
- **X2. Los errores dicen cómo arreglarlo y no piden perdón.** Comprobar: qué pasó y qué hacer ("Falta el CUIT. Cargalo para hacer factura A."); sin "Lo sentimos", sin culpar al usuario, sin códigos técnicos a la vista (pueden ir en un detalle). Por qué: la disculpa ocupa lugar y no resuelve nada.
- **X3. El estado vacío invita a actuar.** Comprobar: dice qué va ahí y ofrece la acción para empezar ("Todavía no cargaste productos." + "Cargar producto"). Por qué: una pantalla vacía sin salida parece rota.
- **X4. Un solo registro.** Comprobar: el mismo trato en todo (vos o tú, el que diga `PRODUCTO.md`: "Elegí" o "Elige", nunca mezclados), mayúscula solo al principio, sin signos de exclamación, con las palabras del rubro que usa `PRODUCTO.md` (si dice "comprobante", no aparece "documento"). Por qué: mezclar tú y vos, o dos nombres para lo mismo, hace dudar de si son cosas distintas.

## Cómo la usa cada rol

| Rol | Uso |
|---|---|
| `disenar` | Diseña con todas; en la autocrítica recorre la lista y anota en la entrega cada regla que se rompe a propósito, con su porqué. |
| `plan` | En cada paso de UI pega las reglas que aplican (ID y texto de la regla, sin el porqué), así el ejecutor no necesita esta skill. |
| `revisar` | Cada incumplimiento que se ve en el diff o en las capturas es un hallazgo que cita el ID. |
| `verificar-ui` | Comprueba en la app las que se ven en pantalla (T1–T4, N1, N2, F2–F4, E1, V2, V3, X1–X3). |
