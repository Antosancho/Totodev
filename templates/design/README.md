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
| `entregas/<slug>.md` | Diseñador | Cómo queda: mockup, componentes, textos exactos, estados, tokens. Plantilla: `entregas/_plantilla.md` |
| `inventario.md` | Una vez, a pedido (por ejemplo: "director, relevá la UI actual en design/inventario.md sin tocar código") | La UI actual tal como está en el código. Base para armar el Design System |

## Slug

kebab-case, corto y descriptivo (`cierre-de-caja`, `alta-cliente-rapida`). **El mismo** en el pedido, la entrega y la rama `totodev/<slug>`.

## Para el diseñador

Necesita acceso de escritura a esta carpeta (en la app de Claude, con la carpeta del repo conectada).


1. Leé `pedidos/<slug>.md`, `inventario.md` y el Design System.
2. Diseñá y discutí con el usuario hasta que esté aprobado.
3. Escribí `entregas/<slug>.md` con `entregas/_plantilla.md`. Todo lo que el programador necesite tiene que estar ahí: lo que no esté, no se implementa (vuelve como duda).
4. Si cambiaste tokens, editá también sus archivos en el código y listalos en la entrega. No toques otro código.
