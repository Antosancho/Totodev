# Entorno: comandos por shell

Usá la herramienta **PowerShell** si existe; si no, **Bash** (Git Bash). No mezcles sintaxis.

- `NN` es el número de la parte: `01`, `02`… En **modo A** es `00`, y el plan es `plan.md` con su reporte `plan.reporte.md`.
- Las variables no pasan de un comando a otro: el SHA del checkpoint se lee **dentro de cada comando** desde `.plans/NN.checkpoint.txt`. Si ese archivo no existe o está vacío, frená: no compares contra otra cosa.
- Para escribir archivos desde git usá `--output=`: evita problemas de encoding en PowerShell 5.1.

## Checklist del paso 0 (una vez por sesión)

1. `opencode --version`, `opencode run --help`, `opencode models --help`: anotá qué flags existen. `--model` y `--auto` están en todas las versiones. `--dir`, `--title`, `--variant` y `-m` solo en algunas: usalos solo si aparecen en `--help`.
2. **Versión de OpenCode:** V1 si `opencode run --help` muestra `--dir` o si la config del proyecto usa la clave `permission`; V2 si `opencode --version` empieza con `2` o la config usa `permissions`. Si no queda claro, preguntale al usuario.
3. Modelo por defecto (el de la tabla "Modelos" del director, sección 6) disponible y con tool calling, con una corrida de humo que obliga a usar una herramienta: `opencode run "Listá los archivos de la carpeta .plans usando tu herramienta de listado" --model <modelo por defecto> --auto`. Si la salida tiene errores 400/500 o `reasoning_content`, o no listó nada, probá con el de respaldo. Si el modelo no existe, el proveedor no está configurado en OpenCode (`/connect` o la variable de su API key): frená y avisá.
4. OpenCode también lee skills de `.claude/skills/` y `~/.claude/skills/`. Si ahí hay un `director` o un `plan` viejos, avisale al usuario: el ejecutor podría cargarlos.
5. `.plans/` creada; `.gitignore` con `.plans/` y `.opencode/skills/` (los archivos de trabajo no entran en los checkpoints ni en el diff).
6. Rama `totodev/<slug>`.
7. Lectura de `TOTODEV/vendor/` sin pedido de permiso.
8. Opcionales: `codegraph status` y Engram por MCP.

## Comandos

`<excl>` = `':(exclude).plans' ':(exclude)plan.md' ':(exclude)plan.reporte.md'` (igual en los dos shells). Así el diff y el alcance no incluyen los archivos de TotoDev.

| Acción | PowerShell (Windows) | Bash |
|---|---|---|
| Preparar | `New-Item -ItemType Directory -Force .plans \| Out-Null` | `mkdir -p .plans` |
| Rama | `git switch -c totodev/<slug>` | idem |
| Checkpoint | `git add -A; if ($LASTEXITCODE -ne 0) { throw "git add falló" }; git commit --allow-empty -m "checkpoint: antes de <parte>"; if ($LASTEXITCODE -ne 0) { throw "checkpoint falló" }; git rev-parse HEAD \| Set-Content -Encoding ascii .plans\NN.checkpoint.txt` | `git add -A && git commit --allow-empty -m "checkpoint: antes de <parte>" && git rev-parse HEAD > .plans/NN.checkpoint.txt` |
| Copiar skills para el ejecutor | `New-Item -ItemType Directory -Force .opencode\skills \| Out-Null; foreach ($s in 'ponytail','programar',<dominio>) { Copy-Item -Recurse -Force "<TOTODEV>\skills\$s" .opencode\skills\ }` | `mkdir -p .opencode/skills && for s in ponytail programar <dominio>; do cp -r "<TOTODEV>/skills/$s" .opencode/skills/; done` |
| Limpiar skills entre partes | `Remove-Item -Recurse -Force .opencode\skills\*` | `rm -rf .opencode/skills/*` |
| Lanzar ejecutor (background, timeout 30 min) | `[Console]::OutputEncoding = [Text.Encoding]::UTF8; Set-Location <raíz>; opencode run "<mensaje>" --model <modelo> --auto 2>&1 \| Out-File -Encoding utf8 .plans\NN-<slug>.log` | `cd <raíz> && opencode run "<mensaje>" --model <modelo> --auto > .plans/NN-<slug>.log 2>&1` |
| Diff completo con nuevos | `$ck = (Get-Content .plans\NN.checkpoint.txt).Trim(); if (-not $ck) { throw "sin checkpoint" }; git add -N .; git -c core.quotepath=false diff $ck --output=.plans/NN.diff -- . <excl>` | `ck=$(cat .plans/NN.checkpoint.txt) && [ -n "$ck" ] && git add -N . && git -c core.quotepath=false diff "$ck" --output=.plans/NN.diff -- . <excl>` |
| Alcance (archivos tocados) | `$ck = (Get-Content .plans\NN.checkpoint.txt).Trim(); if (-not $ck) { throw "sin checkpoint" }; git add -N .; git -c core.quotepath=false diff $ck --name-status --output=.plans/NN.alcance.txt -- . <excl>` | `ck=$(cat .plans/NN.checkpoint.txt) && [ -n "$ck" ] && git add -N . && git -c core.quotepath=false diff "$ck" --name-status --output=.plans/NN.alcance.txt -- . <excl>` |
| Revertir la parte | `$ck = (Get-Content .plans\NN.checkpoint.txt).Trim(); if (-not $ck) { throw "sin checkpoint" }; git restore --source $ck --staged --worktree -- <todas las rutas del alcance, creadas incluidas>` | `ck=$(cat .plans/NN.checkpoint.txt) && [ -n "$ck" ] && git restore --source "$ck" --staged --worktree -- <rutas>` |

**Pre-merge (lote):** los mismos comandos de diff y alcance, leyendo el checkpoint de la **primera** parte que corrió (`.plans/00.checkpoint.txt` en modo A o si hubo `00-contratos`; si no, `01`) y escribiendo `.plans/lote.diff` y `.plans/lote.alcance.txt`.

Mensaje de `opencode run` (corto; el detalle vive en el plan):
`Leé y ejecutá el plan <ruta del plan> paso a paso siguiendo la skill @programar. Aplicá @ponytail en nivel <full|lite>. Usá también @<skill de dominio>.`

Notas:
- Esperá a que el ejecutor termine antes de verificar. Si pasa el timeout de 30 minutos, cortalo: cuenta como falla.
- En PowerShell 5.1, `2>&1` agrega ruido `NativeCommandError` al log: es esperable.
- `git restore` borra también los archivos creados si antes se corrió `git add -N .`. Si da "pathspec did not match", borralos aparte.

## Paralelo (solo si se cumplen las condiciones del director, sección 6)

`<raíz>` = ruta absoluta del repo principal. `<wt>` = `..\<repo>-NN` (Bash: `../<repo>-NN`), un worktree hermano por parte. Todos los comandos se corren desde `<raíz>` salvo el lanzamiento. Máximo 3 a la vez.

| Acción | PowerShell (Windows) | Bash |
|---|---|---|
| Rutas largas (una vez, Windows) | `git config core.longpaths true` | — |
| Decidir | `node "<TOTODEV>\tools\solapamiento.mjs" .plans; $LASTEXITCODE` → 0 = paralelo posible | `node "<TOTODEV>/tools/solapamiento.mjs" .plans; echo $?` |
| Checkpoint de la tanda | El de "Checkpoint", una vez, con NN = `<primera>` (la primera parte de la tanda), y copiá ese archivo a las demás de la tanda: `foreach ($n in <demás, ej. '02','03'>) { Copy-Item .plans\<primera>.checkpoint.txt ".plans\$n.checkpoint.txt" }` | `for n in <demás, ej. 02 03>; do cp .plans/<primera>.checkpoint.txt .plans/$n.checkpoint.txt; done` |
| Worktree de la parte | `$ck = (Get-Content .plans\NN.checkpoint.txt).Trim(); if (-not $ck) { throw "sin checkpoint" }; git worktree add <wt> -b totodev/<slug>-NN $ck; if ($LASTEXITCODE -ne 0) { throw "worktree falló" }` | `ck=$(cat .plans/NN.checkpoint.txt) && [ -n "$ck" ] && git worktree add <wt> -b totodev/<slug>-NN "$ck"` |
| Dependencias (si el proyecto tiene) | `Push-Location <wt>; npm ci; Pop-Location` | `(cd <wt> && npm ci)` |
| Skills y plan al worktree | Igual que "Copiar skills", con destino `<wt>\.opencode\skills\`; después `New-Item -ItemType Directory -Force <wt>\.plans \| Out-Null; Copy-Item .plans\NN-<slug>.md <wt>\.plans\` | Igual, con destino `<wt>/.opencode/skills/`; después `mkdir -p <wt>/.plans && cp .plans/NN-<slug>.md <wt>/.plans/` |
| Lanzar ejecutor (background, uno por worktree) | `[Console]::OutputEncoding = [Text.Encoding]::UTF8; Push-Location <wt>; opencode run "<mensaje paralelo>" --model <modelo> --auto 2>&1 \| Out-File -Encoding utf8 <raíz>\.plans\NN-<slug>.log; Pop-Location` | `(cd <wt> && opencode run "<mensaje paralelo>" --model <modelo> --auto > <raíz>/.plans/NN-<slug>.log 2>&1)` |
| Commit de la parte (lo hacés vos) | `git -C <wt> add -A; git -C <wt> commit -m "parte NN: <slug>"; if ($LASTEXITCODE -ne 0) { throw "commit falló" }` | `git -C <wt> add -A && git -C <wt> commit -m "parte NN: <slug>"` |
| Traer el reporte | `Copy-Item <wt>\.plans\NN-<slug>.reporte.md .plans\` | `cp <wt>/.plans/NN-<slug>.reporte.md .plans/` |
| Diff y alcance de la parte | `$ck = (Get-Content .plans\NN.checkpoint.txt).Trim(); if (-not $ck) { throw "sin checkpoint" }; git -C <wt> -c core.quotepath=false diff $ck HEAD "--output=<raíz>/.plans/NN.diff" -- . <excl>; git -C <wt> -c core.quotepath=false diff $ck HEAD --name-status "--output=<raíz>/.plans/NN.alcance.txt" -- . <excl>` | `ck=$(cat .plans/NN.checkpoint.txt) && [ -n "$ck" ] && git -C <wt> -c core.quotepath=false diff "$ck" HEAD "--output=<raíz>/.plans/NN.diff" -- . <excl> && git -C <wt> -c core.quotepath=false diff "$ck" HEAD --name-status "--output=<raíz>/.plans/NN.alcance.txt" -- . <excl>` |
| Control de alcance | `node "<TOTODEV>\tools\solapamiento.mjs" --alcance .plans\NN.alcance.txt .plans\NN-<slug>.md \| Out-File -Encoding utf8 .plans\NN.fuera.txt` | `node "<TOTODEV>/tools/solapamiento.mjs" --alcance .plans/NN.alcance.txt .plans/NN-<slug>.md > .plans/NN.fuera.txt` |
| Verificación de la parte (antes de revisar) | `Push-Location <wt>; <comandos de "Verificación final"> 2>&1 \| Out-File -Encoding utf8 <raíz>\.plans\NN.verificacion.txt; Pop-Location` | `(cd <wt> && <comandos de "Verificación final">) > .plans/NN.verificacion.txt 2>&1` |
| Integrar (en `totodev/<slug>`, orden del índice) | `git merge --no-ff totodev/<slug>-NN -m "integrar parte NN"; if ($LASTEXITCODE -ne 0) { git merge --abort; throw "merge NN chocó" }` y después la verificación final → `.plans\NN.integracion.txt` | `git merge --no-ff totodev/<slug>-NN -m "integrar parte NN" \|\| { git merge --abort; false; }` y después la verificación final → `.plans/NN.integracion.txt` |
| Deshacer un merge que rompió la verificación | `git revert -m 1 --no-edit HEAD` | idem |
| Limpiar (después de integrar) | `git worktree remove <wt>` (si Windows lo traba un proceso abierto, cerralo y repetí; la rama queda) | `git worktree remove <wt>` |

Mensaje de `opencode run` en paralelo:
`Tu carpeta de trabajo es <wt>: no toques nada fuera de ella. Leé y ejecutá el plan .plans\NN-<slug>.md paso a paso siguiendo la skill @programar y escribí el reporte en .plans\NN-<slug>.reporte.md, los dos dentro de tu carpeta. Aplicá @ponytail en nivel <full|lite>. Usá también @<skill de dominio>.`

Notas de paralelo:
- `.plans/` está en `.gitignore` y no viaja a los worktrees: el director copia el plan al `.plans/` del worktree antes de lanzar y trae el reporte al terminar. El log y los archivos de verificación los escribe el director directo en `<raíz>\.plans\`. Así el ejecutor no sale de su carpeta, que es lo que permiten las plantillas de OpenCode.
- Cada worktree es un checkout nuevo: sin `npm ci` (o el instalador del proyecto) los tests no corren. En proyectos grandes eso cuesta tiempo y disco por worktree.
- `git worktree remove` no se traba por archivos ignorados (`node_modules`, `.opencode/skills`); sí por archivos sin commitear: si aparece, es que no se hizo el commit de la parte.

## Modelos

Los IDs los define el usuario al habilitar el plugin (`modelo_ejecutor` y `modelo_respaldo`, editables en `/config`) y figuran en el director, sección 6. Tienen que ser modelos baratos con tool calling. Si el usuario pide otro modelo para una tarea, resolvé el ID con `opencode models | Select-String <nombre>` (Bash: `grep -i <nombre>`) y confirmá que el precio sea de ejecutor barato.

- Si usás OpenRouter (una vez, en la cuenta): `data_collection = deny` y proveedores con `only`, sin `order`. Antes de fijar `only`, mirá en `https://openrouter.ai/api/v1/models/<id>/endpoints` que los dos modelos tengan al menos un proveedor permitido.
- Errores de tool calling (400/500, `reasoning_content`) suelen ser del proveedor: excluilo con `ignore` o pasá al respaldo.
- Si el proyecto no tiene `opencode.json`/`opencode.jsonc`, copiá la plantilla de `TOTODEV/templates/` según la versión (`opencode.v1.json` → `opencode.json`; `opencode.v2.jsonc` → `opencode.jsonc`). Si ya tiene uno, avisale al usuario y no lo pises. Las plantillas reducen el riesgo: bloquean leer secretos, bases y fotos de facturas, y los comandos de terminal que los nombran. No son una barrera completa.

## Contexto y memoria (opcionales; si no están, se saltean)

| Acción | PowerShell | Bash |
|---|---|---|
| Índice al día | `codegraph sync` | idem |
| Contexto del área | `codegraph context "<tarea>" --no-code \| Out-File -Encoding utf8 .plans\contexto-codegraph.txt` | `codegraph context "<tarea>" --no-code > .plans/contexto-codegraph.txt` |
| Impacto de un símbolo (uno por símbolo exportado que cambió) | `codegraph impact <símbolo> --depth 3 \| Out-File -Append -Encoding utf8 .plans\NN.impacto.txt` | `codegraph impact <símbolo> --depth 3 >> .plans/NN.impacto.txt` |
| Tests afectados (solo tests) | `$ck = (Get-Content .plans\NN.checkpoint.txt).Trim(); git -c core.quotepath=false diff --name-only $ck -- . <excl> \| codegraph affected --stdin \| Out-File -Encoding utf8 .plans\NN.tests-afectados.txt` | `git -c core.quotepath=false diff --name-only "$(cat .plans/NN.checkpoint.txt)" -- . <excl> \| codegraph affected --stdin > .plans/NN.tests-afectados.txt` |
| Mapa IPC | `& "<TOTODEV>\tools\ipc-map.ps1" -Root src -Out .plans\NN.ipc.txt` | `powershell -NoProfile -ExecutionPolicy Bypass -File "<TOTODEV>/tools/ipc-map.ps1" -Root src -Out .plans/NN.ipc.txt` |

- CodeGraph no cruza el IPC de Electron. Si el diff toca `ipcMain`, el preload o `window.api`, corré también el mapa IPC.
- Todo lo que sale de CodeGraph es **candidato**. `affected` lista solo tests; el impacto en código sale de `impact`.
- En PowerShell 5.1, antes de las filas de CodeGraph: `[Console]::OutputEncoding = [Text.Encoding]::UTF8`.
- **Nunca** corras `codegraph install`, `engram setup`, el plugin de Engram, `graphify install` ni `flowbrain install`/`setup`: escriben configuración global.
