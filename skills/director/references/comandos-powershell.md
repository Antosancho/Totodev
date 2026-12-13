# Comandos del director en PowerShell

Leé **solo** este archivo o el de la otra shell, nunca los dos. `NN`, `<excl>`, `<excl-diff>`, `<raíz>` y `<wt>`: ver `entorno.md` y `paralelo.md`.

## Parte, verificación y lote (`entorno.md`)

| Acción | Comando |
|---|---|
| Preparar | `New-Item -ItemType Directory -Force .plans \| Out-Null` |
| Guardar entorno (paso 10) | `@("fecha: $(Get-Date -Format yyyy-MM-dd)", "opencode: $(opencode --version)", "version: <V1\|V2>", "flags run: <…>", "modelo: <…>", "shell: PowerShell", "node: <sí\|no>", "codegraph: <sí\|no>", "engram: <sí\|no>") \| Set-Content -Encoding utf8 .plans\entorno.txt` |
| ¿Entorno vigente? | `$v = (opencode --version).Trim(); Select-String -Quiet -Path .plans\entorno.txt -Pattern "^opencode: $([regex]::Escape($v))$"` → `True` = no repetir 1–3 |
| Rama | `git switch -c totodev/<slug>` |
| Checkpoint | `git add -A; if ($LASTEXITCODE -ne 0) { throw "git add falló" }; git commit --allow-empty -m "checkpoint: antes de <parte>"; if ($LASTEXITCODE -ne 0) { throw "checkpoint falló" }; git rev-parse HEAD \| Set-Content -Encoding ascii .plans\NN.checkpoint.txt` |
| Copiar skills para el ejecutor | `New-Item -ItemType Directory -Force .opencode\skills \| Out-Null; foreach ($s in 'ponytail','programar',<dominio>) { Copy-Item -Recurse -Force "<TOTODEV>\skills\$s" .opencode\skills\ }` |
| Limpiar skills entre partes | `Remove-Item -Recurse -Force .opencode\skills\*` |
| Lanzar ejecutor (background, timeout 30 min) | `[Console]::OutputEncoding = [Text.Encoding]::UTF8; Set-Location <raíz>; opencode run "<mensaje>" --model <modelo> --auto 2>&1 \| Out-File -Encoding utf8 .plans\NN-<slug>.log` |
| Diff completo con nuevos | `$ck = (Get-Content .plans\NN.checkpoint.txt).Trim(); if (-not $ck) { throw "sin checkpoint" }; git add -N .; git -c core.quotepath=false diff $ck --output=.plans/NN.diff -- . <excl-diff>` |
| Alcance (archivos tocados) | `$ck = (Get-Content .plans\NN.checkpoint.txt).Trim(); if (-not $ck) { throw "sin checkpoint" }; git add -N .; git -c core.quotepath=false diff $ck --name-status --output=.plans/NN.alcance.txt -- . <excl>` |
| Control de alcance | `node "<TOTODEV>\tools\solapamiento.mjs" --alcance .plans\NN.alcance.txt .plans\NN-<slug>.md \| Out-File -Encoding utf8 .plans\NN.fuera.txt` |
| Tamaño del diff (autorrevisión, paso 8) | `$ck = (Get-Content .plans\NN.checkpoint.txt).Trim(); if (-not $ck) { throw "sin checkpoint" }; git add -N .; git diff $ck --shortstat -- . <excl>` → insertadas + borradas ≤ 40 |
| Verificación a archivo (`NN.verificacion.txt`, `lote.verificacion.txt`, `NN.integracion.txt`) | Cada comando de "Verificación final" por separado, cada uno seguido de su línea `exit=`: `Remove-Item -ErrorAction SilentlyContinue <archivo>; $global:LASTEXITCODE = 1; <comando 1> 2>&1 \| Out-File -Append -Encoding utf8 <archivo>; "exit=$LASTEXITCODE" \| Out-File -Append -Encoding utf8 <archivo>; $global:LASTEXITCODE = 1; <comando 2> …` (el `= 1` evita un `exit=0` falso si el comando no existe o no es un programa externo) |
| ¿Pasó la verificación? | `Select-String -Path <archivo> -Pattern '^exit='` → pasa solo si todas son `exit=0`; sin ninguna línea `exit=`, no pasó |
| Cola del log (antes del intento 1 o 2; solo OpenCode) | `Get-Content .plans\NN-<slug>.log -Tail 80 \| Set-Content -Encoding utf8 .plans\NN.log-cola.txt` |
| Revertir la parte | `$ck = (Get-Content .plans\NN.checkpoint.txt).Trim(); if (-not $ck) { throw "sin checkpoint" }; git restore --source $ck --staged --worktree -- <todas las rutas del alcance, creadas incluidas>` |

## Partes en paralelo (`paralelo.md`)

| Acción | Comando |
|---|---|
| Rutas largas (una vez, Windows) | `git config core.longpaths true` |
| Decidir | `node "<TOTODEV>\tools\solapamiento.mjs" .plans; $LASTEXITCODE` → 0 = paralelo posible |
| Checkpoint de la tanda | El de "Checkpoint" de `entorno.md`, una vez, con NN = `<primera>` (la primera parte de la tanda), y copiá ese archivo a las demás de la tanda: `foreach ($n in <demás, ej. '02','03'>) { Copy-Item .plans\<primera>.checkpoint.txt ".plans\$n.checkpoint.txt" }` |
| Worktree de la parte | `$ck = (Get-Content .plans\NN.checkpoint.txt).Trim(); if (-not $ck) { throw "sin checkpoint" }; git worktree add <wt> -b totodev/<slug>-NN $ck; if ($LASTEXITCODE -ne 0) { throw "worktree falló" }` |
| Dependencias (si el proyecto tiene) | `Push-Location <wt>; npm ci; Pop-Location` |
| Skills y plan al worktree | Igual que "Copiar skills" de `entorno.md`, con destino `<wt>\.opencode\skills\`; después `New-Item -ItemType Directory -Force <wt>\.plans \| Out-Null; Copy-Item .plans\NN-<slug>.md <wt>\.plans\` |
| Lanzar ejecutor (background, uno por worktree) | `[Console]::OutputEncoding = [Text.Encoding]::UTF8; Push-Location <wt>; opencode run "<mensaje paralelo>" --model <modelo> --auto 2>&1 \| Out-File -Encoding utf8 <raíz>\.plans\NN-<slug>.log; Pop-Location` |
| Commit de la parte (lo hacés vos) | `git -C <wt> add -A; git -C <wt> commit -m "parte NN: <slug>"; if ($LASTEXITCODE -ne 0) { throw "commit falló" }` |
| Traer el reporte | `Copy-Item <wt>\.plans\NN-<slug>.reporte.md .plans\` |
| Diff y alcance de la parte | `$ck = (Get-Content .plans\NN.checkpoint.txt).Trim(); if (-not $ck) { throw "sin checkpoint" }; git -C <wt> -c core.quotepath=false diff $ck HEAD "--output=<raíz>/.plans/NN.diff" -- . <excl-diff>; git -C <wt> -c core.quotepath=false diff $ck HEAD --name-status "--output=<raíz>/.plans/NN.alcance.txt" -- . <excl>` |
| Control de alcance | El de `entorno.md` |
| Verificación de la parte (antes de revisar) | `Push-Location <wt>;` + "Verificación a archivo" de `entorno.md` (cada comando con su `exit=`) con `<archivo>` = `<raíz>\.plans\NN.verificacion.txt` + `; Pop-Location` |
| Integrar (en `totodev/<slug>`, orden del índice) | `git merge --no-ff totodev/<slug>-NN -m "integrar parte NN"; if ($LASTEXITCODE -ne 0) { git merge --abort; throw "merge NN chocó" }` y después la verificación final → `.plans\NN.integracion.txt` (con `exit=`, como en `entorno.md`) |
| Deshacer un merge que rompió la verificación | `git revert -m 1 --no-edit HEAD` |
| Limpiar (después de integrar) | `git worktree remove <wt>` (si Windows lo traba un proceso abierto, cerralo y repetí; la rama queda) |
