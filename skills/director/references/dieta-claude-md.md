# Dieta de CLAUDE.md (guía y plantillas)

**Por qué:** el `CLAUDE.md` del proyecto (con sus `@imports`) se carga en cada turno del director y de cada subagente que no lo omite. Un `CLAUDE.md` de 244 KB son ~65k tokens releídos en cada llamada, y Anthropic recomienda menos de 200 líneas: un archivo largo además se sigue peor. La meta es un **índice corto** y el detalle en docs que se leen solo cuando hacen falta.

**Cuándo:** el director la propone **una vez** (paso 1) si el `CLAUDE.md` pasa de ~20 KB o de 200 líneas. Si el usuario dice que no, se anota en `.plans/entorno.txt` (`dieta: no <fecha>`) y no se vuelve a proponer.

## Qué va dónde

| Contenido del CLAUDE.md viejo | Destino |
|---|---|
| Descripción (2–3 líneas), stack, comandos, mapa de carpetas de primer nivel, tabla "módulo → doc", cómo se documenta, diseño | `CLAUDE.md` (índice, ≤ 200 líneas, ideal ≤ 10 KB) |
| Reglas que valen para todo el código: capas, plata, migraciones, errores, tests, fin de línea | `docs/convenciones.md` (≤ 60 líneas), importado desde el índice con una línea `@docs/convenciones.md` |
| Reglas que valen al tocar ciertas carpetas (migraciones, renderer, backend, tests, empaquetado) | `.claude/rules/<tema>.md` con `paths:` (≤ 15 líneas cada uno; citan el doc del módulo). Se cargan solas al tocar esos archivos |
| Cómo funciona cada módulo: modelos, canales, reglas de negocio, pantallas, tests propios | `docs/modulos/<modulo>.md`, **texto literal** |
| Mapa completo de carpetas, archivo por archivo | `docs/modulos/estructura.md` |
| Secciones marcadas "HISTÓRICO", "iteración anterior", "en curso"/"próxima" ya terminadas, listas de planes viejos | **Se borran**: están en git. El índice dice cómo recuperarlas (`git show <SHA anterior a la dieta>:CLAUDE.md`) |

Si el proyecto ya usa otra carpeta de docs, el índice la declara con `TotoDev docs: <carpeta>` y se usa esa.

## Reglas

1. **Mover, no reescribir.** Los docs de módulo reciben el texto literal (conservando el fin de línea del archivo). Solo se escriben de cero el índice, `docs/convenciones.md` y las reglas. Así no se pierde nada y el control lo prueba.
2. **Borrar solo lo histórico de verdad:** secciones cuyo título lo dice, o que una sección vigente reemplaza. Ante la duda, se mueve al doc del módulo.
3. **Nada de duplicar a mano:** una regla vive en un solo lugar; las reglas por carpeta citan el doc en vez de copiarlo entero.
4. Tests del proyecto que lean el `CLAUDE.md` (`grep -rn "CLAUDE.md" scripts/ test* backend/ renderer/src` o equivalente) tienen que seguir verdes.

## La tarea "dieta de CLAUDE.md"

Tipo documentación, modo A (sin código del producto). Revisión por el revisor, no autorrevisión (el diff es grande).

1. **Director:** `git show HEAD:CLAUDE.md > .plans/CLAUDE.viejo.md`; `grep -n '^#' CLAUDE.md` y tamaño por sección → `.plans/dieta-secciones.txt`. Lanzá al planificador (Sonnet) con esas dos rutas y esta guía.
2. **Planificador:** el plan es una **tabla de rangos de líneas → destino** (o "borrar: histórico"), sin huecos ni solapes, más el texto del índice, de `docs/convenciones.md` y de cada regla (esos sí se escriben en el plan). No lee el CLAUDE.md entero: los títulos y lo que necesite para el índice y las convenciones.
3. **Ejecutor:** un script de un solo uso en `.plans/` que copia cada rango literal a su destino (un `# Título` arriba y una línea "Movido literal desde el CLAUDE.md (dieta del <fecha>)"), escribe el índice, las convenciones y las reglas, y genera `docs/modulos/README.md` (tabla "sección vieja → doc").
4. **Verificación final:** `node "<TOTODEV>/tools/dieta-check.mjs" .plans/CLAUDE.viejo.md . --reescrito <rangos que el índice y las convenciones reescriben>` → `FALTAN: 0`, índice ≤ 200 líneas y ≤ 20 KB con imports; más los tests del punto 4 de Reglas.
5. **Revisor:** revisa el índice, las convenciones y las reglas contra las líneas "reescritas" que lista el control (que no se haya perdido ni cambiado una regla). Los docs movidos no se revisan línea por línea: el control ya prueba que están.

## Plantilla del índice

```markdown
# <Proyecto> — índice del proyecto

<2–3 líneas: qué es, para quién, restricciones de distribución>

Este archivo es un índice corto (≤ 200 líneas). Lo de cada módulo vive en `docs/modulos/<modulo>.md`; las reglas que valen siempre, en `docs/convenciones.md`.

TotoDev docs: docs/modulos/
TotoDev convenciones: docs/convenciones.md

## Stack            (tabla de 5–8 filas)
## Comandos         (tabla "para → comando": dev, typecheck, tests por área, tests de lo cambiado, todo, build)
## Mapa de carpetas (primer nivel, una línea cada una; el completo en docs/modulos/estructura.md)
## Reglas que no se rompen
@docs/convenciones.md
## Dónde está cada cosa (tabla: módulo | doc | código principal | bloque o comando de tests)
## Cómo se documenta
- Cada tarea actualiza el doc de su módulo (se reemplaza lo vigente, no se agrega historia).
- Este archivo no crece: solo una fila por módulo nuevo, un comando nuevo o una regla de todo el proyecto (a convenciones).
- Lo histórico está en git y en `.plans/`.
## Diseño           (si aplica: fuente de verdad y `TotoDev diseño: <carpeta>`)
```

## Plantilla de una regla por carpeta

```markdown
---
paths:
  - "backend/prisma/**"
---
# <Tema> (se carga al tocar <carpetas>)

- <regla que se rompe fácil, una línea>
- <comando que hay que correr al tocar esto>
- Detalle: `docs/modulos/<modulo>.md`.
```

**Ojo:** los subagentes con `omitClaudeMd: true` (revisor y planificador de TotoDev) no cargan ni el `CLAUDE.md` ni `.claude/rules/`; OpenCode tampoco carga `.claude/rules/`. Por eso el director les pasa siempre la ruta de `docs/convenciones.md`, la del doc del módulo y las reglas que apliquen, y el planificador pega en el plan las reglas que el ejecutor necesita.

## Después de la dieta

- Ninguna tarea agrega texto al `CLAUDE.md`: la documentación de cada parte va al doc de su módulo (lo controlan `plan` y `revisar`).
- Si el índice vuelve a pasar de 20 KB, el director lo avisa en el paso 1 (una línea) en vez de proponer otra dieta entera.
