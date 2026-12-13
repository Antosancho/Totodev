# Entorno: comandos por shell

Usá la herramienta **PowerShell** si existe; si no, **Bash** (Git Bash). No mezcles sintaxis. Los comandos de cada shell están en `comandos-powershell.md` y `comandos-bash.md`: leé solo el tuyo.

- `NN` es el número de la parte según su orden en el lote (`01`, `02`…; `00` solo para `00-contratos`), nunca según su modo. Todo plan va en `.plans/NN-<slug>.md` con su reporte `.plans/NN-<slug>.reporte.md`, también en modo A; el índice, en `.plans/indice.md`. Nada de TotoDev se escribe en la raíz del repo (el proyecto puede tener su propio `plan.md`).
- Las variables no pasan de un comando a otro: el SHA del checkpoint se lee **dentro de cada comando** desde `.plans/NN.checkpoint.txt`. Si ese archivo no existe o está vacío, frená: no compares contra otra cosa.
- Para escribir archivos desde git usá `--output=`: evita problemas de encoding en PowerShell 5.1.

## Checklist del paso 0 (una vez por sesión)

El ejecutor por defecto es el subagente `programador` (`sonnet`, `effort: medium`). Los pasos 1–4 (OpenCode) se hacen **solo si el ejecutor va a ser OpenCode**: el usuario lo pidió o `ejecutor: opencode` está anotado en `CLAUDE.md` o `.plans/entorno.txt`. Si no, saltealos y anotá `ejecutor: subagente` en `.plans/entorno.txt`.

1. `opencode --version`, `opencode run --help`, `opencode models --help`: anotá qué flags existen. `--model` y `--auto` están en todas las versiones. `--dir`, `--title`, `--variant` y `-m` solo en algunas: usalos solo si aparecen en `--help`.
2. **Versión de OpenCode:** V1 si `opencode run --help` muestra `--dir` o si la config del proyecto usa la clave `permission`; V2 si `opencode --version` empieza con `2` o la config usa `permissions`. Si no queda claro, preguntale al usuario.
3. Modelo por defecto (el de la tabla "Modelos" del director, paso 6) disponible y con tool calling, con una corrida de humo que obliga a usar una herramienta: `opencode run "Listá los archivos de la carpeta .plans usando tu herramienta de listado" --model <modelo por defecto> --auto`. Si la salida tiene errores 400/500 o `reasoning_content`, o no listó nada, probá con el de respaldo. Si el modelo no existe, el proveedor no está configurado en OpenCode (`/connect` o la variable de su API key): frená y avisá.
4. OpenCode también lee skills de `.claude/skills/` y `~/.claude/skills/`. Si ahí hay un `director` o un `plan` viejos, avisale al usuario: el ejecutor podría cargarlos.
5. `.plans/` creada; `.gitignore` con `.plans/` y `.opencode/skills/` (los archivos de trabajo no entran en los checkpoints ni en el diff).
6. Rama `totodev/<slug>`.
7. `node --version` (para `TOTODEV/tools/solapamiento.mjs`). Sin Node, no hay control de alcance por script ni partes en paralelo.
8. Lectura de `TOTODEV/vendor/` sin pedido de permiso. Si pide, decile al usuario que agregue la carpeta del plugin a `additionalDirectories` en `.claude/settings.local.json`. Antes de copiar o lanzar, verificá que existan `TOTODEV/skills/ponytail/SKILL.md`, `TOTODEV/skills/programar/SKILL.md` y `TOTODEV/vendor/pstack/skills/in-your-own-words/SKILL.md`. Si falta alguna, frená: es una copia vieja del director o `vendor/` no viajó.
9. Opcionales: `codegraph status` y Engram por MCP (si están, `contexto.md`).
10. Guardá `.plans/entorno.txt` (comando abajo): fecha, salida de `opencode --version`, V1/V2, flags disponibles de `opencode run`, modelo que pasó la prueba de humo, shell, Node sí/no, CodeGraph/Engram sí/no.

**Caché:** en sesiones siguientes, si `.plans/entorno.txt` existe y `opencode --version` coincide con el anotado, no repitas `--help` ni la prueba de humo (pasos 1–3) y usá el modelo anotado en `entorno.txt`. Se rehace todo si cambia la versión o el modelo configurado, si una corrida falla por tool calling o si el usuario lo pide.

## Comandos

`<excl>` = `':(exclude).plans'` (igual en los dos shells). Así el diff y el alcance no incluyen los archivos de TotoDev.
`<excl-diff>` = `<excl>` + `':(exclude,glob)**/package-lock.json' ':(exclude,glob)**/pnpm-lock.yaml' ':(exclude,glob)**/yarn.lock' ':(exclude,glob)**/*.snap'`. Va **solo** en los comandos que escriben `.diff` (parte, paralelo y lote). El alcance, la reversión, el tamaño del diff y CodeGraph siguen con `<excl>` y sí listan lockfiles y snapshots.

Los comandos (parte, verificación, lote y paralelo) están en **`comandos-bash.md`** o **`comandos-powershell.md`**: leé solo el de tu shell.

**Pre-merge (lote):** los mismos comandos de diff (con `<excl-diff>`) y alcance, leyendo el checkpoint de la **primera** parte que corrió (el `NN.checkpoint.txt` de número más bajo) y escribiendo `.plans/lote.diff` y `.plans/lote.alcance.txt`.

Ejecutor OpenCode: copiá a `.opencode/skills/<id>/` solo `ponytail`, `programar` y las skills de dominio permitidas que liste el plan. Lanzá con el comando de arriba, con log en `.plans/NN-<slug>.log`. Nombrá con `@` las skills de "Skills a usar" en el mensaje de `opencode run`: es el único lugar con `@`.

Mensaje de `opencode run` (corto; el detalle vive en el plan):
`Leé y ejecutá el plan <ruta del plan> paso a paso siguiendo la skill @programar. Aplicá @ponytail en nivel <full|lite>. Usá también @<skill de dominio>.`

Mensaje de reintento (intento 1 o 2; sin el log completo). Con subagente programador, el mismo texto sin `.plans/NN.log-cola.txt` (no hay log) y sin `@`:
`Reintento del plan <ruta del plan>. Antes de seguir, leé el reporte <ruta del reporte> (si existe), .plans/NN.log-cola.txt, .plans/NN.verificacion.txt, .plans/NN.juez.md (si existe; con las capturas de .plans/NN.ui/) y .plans/NN.revision.md (si existe). Corregí solo los hallazgos <números> (Must fix y Should fix T1), las diferencias Bloqueantes y Altas del juez y lo que falló en la verificación; no toques los Nice to have ni las Propuestas estructurales. Ejecutá el plan paso a paso siguiendo la skill @programar. Aplicá @ponytail en nivel <full|lite>. Usá también @<skill de dominio>.`

Notas:
- Lanzalo con la opción de background de la herramienta (`run_in_background`) y `timeout: 1800000` (30 min) en la llamada, y esperá la notificación de fin antes de verificar. Mientras corre, prohibido consultar el log, hacer `sleep` o "ver cómo va": cada consulta es un turno que relee toda la sesión. Si la herramienta lo corta por timeout, cuenta como falla.
- En PowerShell 5.1, `2>&1` agrega ruido `NativeCommandError` al log: es esperable.
- `git restore` borra también los archivos creados si antes se corrió `git add -N .`. Si da "pathspec did not match", borralos aparte.

## Modelos

Los IDs los define el usuario al habilitar el plugin (`modelo_ejecutor` y `modelo_respaldo`, editables en `/config`) y figuran en la tabla "Modelos" del director, paso 6 (es la única tabla de modelos). Tienen que ser modelos baratos con tool calling. Si el usuario pide otro modelo para una tarea, resolvé el ID con `opencode models | Select-String <nombre>` (Bash: `grep -i <nombre>`) y confirmá que el precio sea de ejecutor barato.

- Si usás OpenRouter (una vez, en la cuenta; obligatorio con datos sensibles como facturas o clientes): `data_collection = deny` y proveedores con `only`, sin `order`. Antes de fijar `only`, mirá en `https://openrouter.ai/api/v1/models/<id>/endpoints` que los dos modelos tengan al menos un proveedor permitido.
- Errores de tool calling (400/500, `reasoning_content`) suelen ser del proveedor: excluilo con `ignore` o pasá al respaldo.
- Con datos sensibles, `opencode.json` del proyecto con las reglas `deny` de `TOTODEV/templates/`. Si el proyecto no tiene `opencode.json`/`opencode.jsonc`, copiá la plantilla de `TOTODEV/templates/` según la versión (`opencode.v1.json` → `opencode.json`; `opencode.v2.jsonc` → `opencode.jsonc`). Si ya tiene uno, avisale al usuario y no lo pises. Las plantillas reducen el riesgo: bloquean leer secretos, bases y fotos de facturas, y los comandos de terminal que los nombran. No son una barrera completa.

## Otros references

- Partes en paralelo (condiciones, comandos y mensaje): `paralelo.md`.
- CodeGraph, Engram y mapa IPC: `contexto.md`.
