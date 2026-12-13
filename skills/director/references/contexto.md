# Contexto y memoria (opcionales; si no están, se saltean)

Leelo solo si `.plans/entorno.txt` dice que CodeGraph o Engram están, o si el diff toca `ipcMain`, el preload o `window.api` (mapa IPC).

## Paso 1 del director (Contexto)

- **Engram (si responde):** `mem_context` y `mem_search` sobre el área. Pasale al planificador hasta 5 "Antecedentes" con su #id y fecha (van en `.plans/pedido.md`). Una memoria vieja es una pista: si contradice el código, gana el código.
- **CodeGraph (si está inicializado):** `codegraph context "<tarea>" --no-code` → `.plans/contexto-codegraph.txt`, marcado "sin verificar". Al planificador le pasás la ruta, no el contenido.

## Paso 7 del director (Verificar)

- **CodeGraph (si está):** `codegraph sync`; `codegraph impact <símbolo> --depth 3` por cada función, componente o tipo exportado que cambió → `.plans/NN.impacto.txt`; `codegraph affected --stdin` con los archivos del diff → `.plans/NN.tests-afectados.txt` (lista **tests**).
- Si el diff toca `ipcMain`, el preload o `window.api`: `TOTODEV/tools/ipc-map.ps1` → `.plans/NN.ipc.txt`.

## Paso 10 del director (Cierre)

- **Memoria (si Engram está):** proponé de 0 a 3 memorias (decisión, causa raíz, convención o lección), en español, formato Qué / Por qué / Dónde / Aprendido, `topic_key` `<proyecto>/<tipo>/<slug>`. Guardalas **solo si el usuario dice que sí**, con `capture_prompt: false`. Nunca guardes datos de clientes, CUIT, importes, facturas, prompts, diffs, logs ni contenido de `.plans/`.

## Comandos

`<excl>`: el de `entorno.md`.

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
