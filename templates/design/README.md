# design/

Pedidos y entregas de diseño de UI. El diseño de cada feature que toca la interfaz se resuelve **antes** de implementarla y **fuera** de Claude Code, con el diseñador (por ejemplo, Claude en la app con el Design System y los mockups como artifacts, o una persona en Figma). El director de TotoDev y el diseñador no se hablan entre sí: se comunican solo por los archivos de esta carpeta.

## Flujo

```
1. Director   discute la feature con vos ──► escribe pedidos/<slug>.md y frena
2. Diseñador  lee el pedido ──► diseña con vos ──► escribe entregas/<slug>.md
              (y, si cambian tokens, los archivos de tokens del código)
3. Director   "ya está el diseño" ──► lee la entrega ──► planificador, programador, revisor
              al terminar completa "Estado de implementación" en la entrega
```

- **Toca UI** = pantalla nueva, cambio visual, componente nuevo o cambio de layout. Bugs de lógica, backend o un texto puntual no pasan por acá.
- Decí **"sin diseño"** al director para saltear este paso en una tarea. Los prototipos no pasan por acá.

## Carpetas

| Ruta | Quién la escribe | Qué es |
|---|---|---|
| `pedidos/<slug>.md` | Director | Qué hay que diseñar: objetivo, datos, acciones, reglas, estados, restricciones. Plantilla: `pedidos/_plantilla.md` |
| `entregas/<slug>.md`, `<slug>.html` y `<slug>/` | Diseñador (skill `disenar`) | Cómo queda: componentes, textos exactos, estados, tokens; el mockup final con un estado por `#estado=<nombre>` y sus capturas. Plantilla: `entregas/_plantilla.md` |
| `sistema/` | La skill `sistema-diseno` (diseñador o el usuario) | `PRODUCTO.md` (quién usa y en qué contexto), `SISTEMA.md` (qué hereda de la base compartida y qué agrega) y `base/` (copia de la base) |
| `inventario.md` y `capturas/inventario/` | La skill `sistema-diseno` | La UI actual tal como está en el código, con capturas |

## Slug

kebab-case, corto y descriptivo (`cierre-de-caja`, `alta-cliente-rapida`). **El mismo** en el pedido, la entrega y la rama `totodev/<slug>`.

## Para el diseñador

En la app de Claude, con la carpeta del repo conectada (necesita escribir acá) y la skill `totodev:disenar`: "Usá la skill totodev:disenar y diseñá el pedido <slug>". La skill dice cómo: encuadre, 2 o 3 variantes para elegir, estados y textos con los tokens del sistema, autocrítica y la entrega (`entregas/<slug>.md` + mockup `entregas/<slug>.html`). Lo que no esté en la entrega o el mockup no se implementa: vuelve como duda.
