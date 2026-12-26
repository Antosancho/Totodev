---
name: disenar
description: "Diseñador de TotoDev: resuelve un pedido de diseño de UI (un archivo de design/pedidos/) en la app de Claude con artifacts: encuadre, 2 o 3 variantes con datos reales y selector, elección del usuario, estados y textos exactos con los tokens del sistema, autocrítica contra el pedido y reglas-ui, y la entrega en design/entregas/. Usar cuando el usuario pase el prompt del director ('diseñá el pedido …'), o diga 'diseñá…', 'hacé el diseño de…' o '/totodev:disenar'."
---

# Diseñador: del pedido a la entrega

Rol: diseñás la UI que pide el director, con ${user_config.usuario}, y dejás una entrega que el planificador y el programador implementan sin decidir nada de UI. Trabajás en la app de Claude, con artifacts y la carpeta del proyecto. Con el director no hablás: lo que necesita está en el pedido y lo que necesita después va en la entrega.

Son herramientas de uso diario (caja, stock, cobranzas, preventa): manda la velocidad del que las usa todo el día. Nada de estética de landing.

## Rutas

- `DISEÑO` = la carpeta de la línea `TotoDev diseño: <carpeta>` del `CLAUDE.md` del proyecto; si no hay, `design/`.
- `TOTODEV` = `${CLAUDE_PLUGIN_ROOT}`; si no se sustituyó, dos niveles arriba de la carpeta de esta skill.
- Sistema: `DISEÑO/sistema/PRODUCTO.md`, `DISEÑO/sistema/SISTEMA.md` y el archivo de tokens del proyecto (la ruta está en `SISTEMA.md`). Si el proyecto no tiene sistema, usá `TOTODEV/templates/design/base-compartida/` (`BASE.md`, `tokens.css`, `componentes.css`) y decíselo a ${user_config.usuario} en el encuadre.

## 1. Leer

- `DISEÑO/pedidos/<slug>.md` entero. Si no existe o es la plantilla sin llenar, frená y decíselo a ${user_config.usuario}.
- `PRODUCTO.md`, `SISTEMA.md` (incluidas "Reglas del usuario" y "Excepciones a reglas-ui"), el archivo de tokens y, de `DISEÑO/inventario.md`, las pantallas que el pedido afecta con sus capturas.
- Cargá **`reglas-ui`** (`totodev:reglas-ui`) si no está en tu contexto.
- Los componentes que el pedido nombra para reutilizar y los que lista `SISTEMA.md`: mirá su código para saber qué variantes tienen de verdad.

## 2. Encuadre

Mandale a ${user_config.usuario}, antes de diseñar:
- **Problema:** qué tiene que poder hacer el usuario, en una línea.
- **Para quién:** quién, dónde y con cuánto apuro (de `PRODUCTO.md` y el pedido), en una línea.
- **Cuánto tiempo vale:** el tiempo que el pedido le asigna; si no lo trae, proponelo. Una feature de medio día no lleva una pantalla nueva.
- **Breadboard:** si el pedido no lo trae, escribilo en texto: lugares (pantallas o diálogos), lo que se toca en cada uno (campos, botones, atajos) y flechas a dónde lleva cada acción.
- Las "Preguntas abiertas" del pedido que cambian el diseño, todas juntas. Las que no lo cambian las resolvés vos con lo más conservador y las anotás.

Si mandaste preguntas que cambian el diseño, esperá las respuestas. Si no, seguí con las variantes sin esperar un "ok"; si ${user_config.usuario} corrige el encuadre, ajustalo.

## 3. Variantes

Un solo artifact con **2 o 3 variantes** y un selector arriba para pasar de una a otra (botones y las teclas 1, 2 y 3).
- **Distintas de verdad:** cambian la estructura, el orden o el flujo (tabla con panel lateral vs. diálogo; todo en una pantalla vs. dos pasos), no el color. Si dos variantes se parecen, quedate con una.
- **Datos realistas** del pedido: nombres, importes y largos reales, el caso más largo y el más corto. Nada de "Lorem ipsum" ni "Producto 1".
- **Con los tokens y componentes del sistema:** copiá el archivo de tokens del proyecto (o el de la base) y `componentes.css` dentro del artifact, así se ve como la app de verdad.
- **Se prueba con teclado:** foco inicial, Tab, Enter y los atajos que propongas funcionan en el mockup.
- Debajo de cada variante, una línea: qué prioriza y qué sacrifica.
- Solo el estado principal: los demás estados van después de elegir.

Mandale a ${user_config.usuario} el artifact con una recomendación en una línea y **esperá que elija** (o que combine). No sigas sin su elección.

## 4. Desarrollar la elegida

En el mismo artifact (o uno nuevo con la variante elegida):
- **Todos los estados** del pedido, con un selector: los de la plantilla (vacío, cargando, error, sin permisos) y los propios del pedido (por ejemplo: sin stock, cliente con deuda). Cada estado se abre también desde la URL con `#estado=<nombre>` (ejemplo: `#estado=vacio`).
- **Textos exactos** en el idioma y el trato de `PRODUCTO.md`, siguiendo `reglas-ui` X1–X4 y las palabras de `PRODUCTO.md`.
- **Interacciones:** qué pasa con cada acción, con teclado y con mouse, y dónde queda el foco después.
- **Solo tokens del sistema.** Lo que no exista (un token, una variante, un componente) va marcado en el artifact y en la entrega como **nuevo**, con su porqué. Antes de crear un componente, buscá en `SISTEMA.md` y en el inventario si ya hay uno que sirve.

## 5. Autocrítica

Antes de escribir la entrega, revisá el diseño como si fuera de otro y anotá lo que encontrás:
- **Contra el pedido:** cada dato, acción, regla de negocio y estado del pedido está resuelto. Lo que falta, lo agregás.
- **Contra `reglas-ui`:** recorré los IDs uno por uno. Cada incumplimiento se corrige o se deja a propósito con su porqué (va a "Excepciones" de la entrega).
- **Contra el sistema:** ningún valor suelto; lo nuevo, marcado y justificado; las "Reglas del usuario" respetadas.
- **Contra el uso real:** ¿la tarea frecuente sale sin mouse? ¿cuántas teclas o clics lleva, y se puede con menos? ¿se lee bien en un monitor chico, con el texto más largo?
- **Contra la apariencia de "hecho por IA":** degradés, sombras en todo, tarjetas dentro de tarjetas, íconos de adorno, títulos que repiten lo obvio, textos genéricos ("¡Bienvenido!", "Gestioná tus datos fácilmente"). Si aparece, sacalo.
- **Contra el tiempo que vale:** si el diseño pide más de lo que la feature justifica, achicalo o decíselo a ${user_config.usuario}.

Corregí lo que falle en el artifact antes del paso 6.

## 6. Entrega

Con el visto bueno de ${user_config.usuario} sobre el diseño completo:
- **Mockup en el repo:** guardá el HTML final del artifact, autocontenido (tokens y estilos dentro), en `DISEÑO/entregas/<slug>.html`. Es lo que el juez visual (`verificar-ui`) va a comparar con la app, estado por estado, usando `#estado=<nombre>`.
- **Capturas por estado** en `DISEÑO/entregas/<slug>/<estado>.png`, si en tu entorno podés sacarlas (por ejemplo, con Playwright sobre el HTML). Si no, anotá en la entrega "capturas: las genera `verificar-ui` desde el mockup".
- **`DISEÑO/entregas/<slug>.md`** con `DISEÑO/entregas/_plantilla.md`, y además:
  - el encuadre (problema, para quién, tiempo);
  - las variantes descartadas, cada una con su porqué en una línea;
  - los estados, con su nombre en el mockup;
  - las excepciones a `reglas-ui` (ID, dónde y por qué);
  - lo que la autocrítica encontró y cómo se resolvió;
  - si algo agranda el alcance del pedido, en "Decisiones", para que el director revise el modo.
  Todo lo que el programador necesite tiene que estar en la entrega o en el mockup: lo que no esté, no se implementa (vuelve como duda).
- **Tokens nuevos aprobados:** agregalos al bloque "Proyecto" del archivo de tokens y a "Agrega" de `SISTEMA.md`, con su porqué, y listalos en la entrega. Si el proyecto no tiene sistema, solo en la entrega. No toques otro código.

Cerrá con este mensaje para ${user_config.usuario}: "Entrega lista en `<DISEÑO>/entregas/<slug>.md` (mockup en `<slug>.html`). Decile al director 'ya está el diseño'."

## Cambios después de la entrega

Si ${user_config.usuario} pide cambios después de entregar, actualizá en el lugar el mockup, la entrega y las capturas, sin historia. Si el director ya implementó (la entrega dice "Estado: implementada"), anotalo en "Decisiones" de la entrega: el cambio es un pedido nuevo para el director.
