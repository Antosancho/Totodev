# Comandos del director en Bash (Git Bash, Linux, macOS)

Leé **solo** este archivo o el de la otra shell, nunca los dos. `NN`, `<excl>`, `<excl-diff>`, `<raíz>` y `<wt>`: ver `entorno.md` y `paralelo.md`.

## Parte, verificación y lote (`entorno.md`)

| Acción | Comando |
|---|---|
| Preparar | `mkdir -p .plans` |
| Guardar entorno (paso 10) | `printf '%s\n' "fecha: $(date +%F)" "opencode: $(opencode --version)" "version: <V1\|V2>" "flags run: <…>" "modelo: <…>" "shell: Bash" "node: <sí\|no>" "codegraph: <sí\|no>" "engram: <sí\|no>" > .plans/entorno.txt` |
| ¿Entorno vigente? | `grep -qxF "opencode: $(opencode --version)" .plans/entorno.txt && echo vigente` |
| Rama | `git switch -c totodev/<slug>` |
| Checkpoint | `git add -A && git commit --allow-empty -m "checkpoint: antes de <parte>" && git rev-parse HEAD > .plans/NN.checkpoint.txt` |
| Copiar skills para el ejecutor | `mkdir -p .opencode/skills && for s in ponytail programar <dominio>; do cp -r "<TOTODEV>/skills/$s" .opencode/skills/; done` |
| Limpiar skills entre partes | `rm -rf .opencode/skills/*` |
| Lanzar ejecutor (background, timeout 30 min) | `cd <raíz> && opencode run "<mensaje>" --model <modelo> --auto > .plans/NN-<slug>.log 2>&1` |
| Diff completo con nuevos | `ck=$(cat .plans/NN.checkpoint.txt) && [ -n "$ck" ] && git add -N . && git -c core.quotepath=false diff "$ck" --output=.plans/NN.diff -- . <excl-diff>` |
| Alcance (archivos tocados) | `ck=$(cat .plans/NN.checkpoint.txt) && [ -n "$ck" ] && git add -N . && git -c core.quotepath=false diff "$ck" --name-status --output=.plans/NN.alcance.txt -- . <excl>` |
| Control de alcance | `node "<TOTODEV>/tools/solapamiento.mjs" --alcance .plans/NN.alcance.txt .plans/NN-<slug>.md > .plans/NN.fuera.txt` |
| Tamaño del diff (autorrevisión, paso 8) | `ck=$(cat .plans/NN.checkpoint.txt) && [ -n "$ck" ] && git add -N . && git diff "$ck" --shortstat -- . <excl>` |
| Verificación a archivo (`NN.verificacion.txt`, `lote.verificacion.txt`, `NN.integracion.txt`) | `{ <comando 1>; echo "exit=$?"; <comando 2>; echo "exit=$?"; } > <archivo> 2>&1` |
| ¿Pasó la verificación? | `grep '^exit=' <archivo>` → pasa solo si todas son `exit=0`; sin ninguna línea `exit=`, no pasó |
| Cola del log (antes del intento 1 o 2; solo OpenCode) | `tail -n 80 .plans/NN-<slug>.log > .plans/NN.log-cola.txt` |
| Revertir la parte | `ck=$(cat .plans/NN.checkpoint.txt) && [ -n "$ck" ] && git restore --source "$ck" --staged --worktree -- <rutas>` |

## Partes en paralelo (`paralelo.md`)

| Acción | Comando |
|---|---|
| Decidir | `node "<TOTODEV>/tools/solapamiento.mjs" .plans; echo $?` |
| Checkpoint de la tanda | `for n in <demás, ej. 02 03>; do cp .plans/<primera>.checkpoint.txt .plans/$n.checkpoint.txt; done` |
| Worktree de la parte | `ck=$(cat .plans/NN.checkpoint.txt) && [ -n "$ck" ] && git worktree add <wt> -b totodev/<slug>-NN "$ck"` |
| Dependencias (si el proyecto tiene) | `(cd <wt> && npm ci)` |
| Skills y plan al worktree | Igual, con destino `<wt>/.opencode/skills/`; después `mkdir -p <wt>/.plans && cp .plans/NN-<slug>.md <wt>/.plans/` |
| Lanzar ejecutor (background, uno por worktree) | `(cd <wt> && opencode run "<mensaje paralelo>" --model <modelo> --auto > <raíz>/.plans/NN-<slug>.log 2>&1)` |
| Commit de la parte (lo hacés vos) | `git -C <wt> add -A && git -C <wt> commit -m "parte NN: <slug>"` |
| Traer el reporte | `cp <wt>/.plans/NN-<slug>.reporte.md .plans/` |
| Diff y alcance de la parte | `ck=$(cat .plans/NN.checkpoint.txt) && [ -n "$ck" ] && git -C <wt> -c core.quotepath=false diff "$ck" HEAD "--output=<raíz>/.plans/NN.diff" -- . <excl-diff> && git -C <wt> -c core.quotepath=false diff "$ck" HEAD --name-status "--output=<raíz>/.plans/NN.alcance.txt" -- . <excl>` |
| Control de alcance | El de `entorno.md` |
| Verificación de la parte (antes de revisar) | `(cd <wt> && { <comando 1>; echo "exit=$?"; <comando 2>; echo "exit=$?"; }) > .plans/NN.verificacion.txt 2>&1` |
| Integrar (en `totodev/<slug>`, orden del índice) | `git merge --no-ff totodev/<slug>-NN -m "integrar parte NN" \|\| { git merge --abort; false; }` y después la verificación final → `.plans/NN.integracion.txt` (con `exit=`) |
| Deshacer un merge que rompió la verificación | `git revert -m 1 --no-edit HEAD` |
| Limpiar (después de integrar) | `git worktree remove <wt>` |
