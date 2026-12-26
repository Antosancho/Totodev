# Partes en paralelo (activado por defecto)

**Por qué:** el ejecutor es la fase más larga de cada parte (10–35 min medidos). Dos o tres partes independientes en paralelo bajan el reloj del lote sin sacar ningún control: cada parte se verifica y se revisa sola antes de integrarse, y después de cada merge se verifica de nuevo.

**El paralelo está activado por defecto y se busca:** al definir las partes (paso 3), el director y el planificador del índice dividen la tarea para que la mayor cantidad posible de partes sean independientes (ver "Dividir para paralelo"). Va en secuencia **solo** si el usuario dijo expresamente que no quiere paralelo, o si el director lo juzga perjudicial o inviable y escribe por qué.

Va en paralelo si se cumplen **las cinco**; si falta una, secuencia para esas partes (las demás de la tanda siguen en paralelo). Anunciáselo al usuario en una línea cuando vuelven los planes ("las partes 02 y 03 van en paralelo") y seguí sin esperar respuesta:
1. El usuario no dijo expresamente que no quiere paralelo en esta tarea (o en general, en `CLAUDE.md` o en `entorno.txt`).
2. `00-contratos` ya está ejecutada, verificada y commiteada (o el índice dice que no hay archivos compartidos).
3. `node "TOTODEV/tools/solapamiento.mjs" .plans` sale con 0 (ningún archivo en dos partes; `00-*` no cuenta). Una parte que "Depende de" otra espera a que esa esté integrada.
4. La "Verificación final" tiene al menos un comando automático (tests, typecheck o build). Sin eso, un merge roto no se ve.
5. Ninguna de las partes de la tanda crea o cambia migraciones (el orden de las migraciones se decide en secuencia).

**Perjudicial o inviable** (el director decide secuencia aunque se cumplan las cinco) solo por una de estas razones, escrita en `estado.md` con la regla y el dato (`secuencia: 02–03, <razón>`):
- El ejecutor de cada parte es corto (plan de ≤ 3 pasos o diff estimado < ~150 líneas): el costo fijo de worktree, instalación y merge (~5 min por parte) no se recupera.
- El proyecto no se puede instalar o testear en un worktree (instalación que tarda más de ~10 min, servicios, puertos o una base de datos que dos partes usarían a la vez).
- Las partes tocan el mismo estado en tiempo de ejecución aunque no compartan archivos (la misma tabla, la misma clave de configuración, el mismo canal IPC con orden de mensajes).
- Ya falló un paralelo en este lote por choque al integrar.
"Me parece más seguro" sin una de estas razones no alcanza.

## Dividir para paralelo

Al definir las partes, el objetivo es que, después de `00-contratos`, las partes queden **independientes** (archivos disjuntos, sin "Depende de"):
- Cortá por dueño de archivos, no por capa del pedido: cada parte es dueña de sus archivos (por ejemplo, backend del cálculo + sus tests / pantalla + sus tests / reporte + sus tests).
- Todo lo que dos partes tocarían (tipos, firmas, exports, rutas, menú, canales IPC, README, CHANGELOG) va a `00-contratos`, con stubs de la firma final para que cada parte compile y testee sola.
- Una parte que solo usa la API de otra no depende de ella si el contrato fija la firma: depende de `00`.
- No partas de más: valen las reglas de la sección 0b del ruteo (cada parte cuesta ~12 min fijos). Partí para paralelo cuando cada parte tiene un ejecutor de peso (más de ~150 líneas o 3 pasos); juntá lo que quedaría chico.
- Si dos partes tienen que cambiar la misma función o el mismo componente, no se separan: una parte o una dependencia explícita.

Cómo (comandos abajo):
- **Máximo 3 partes a la vez**; si hay más, por tandas en el orden del índice.
- Checkpoint de la tanda: un commit "checkpoint: antes de <partes>" y su SHA en el `.plans/NN.checkpoint.txt` de cada parte.
- Por parte, un worktree hermano `../<repo>-NN` en la rama `totodev/<slug>-NN` desde ese checkpoint. Instalá dependencias si el proyecto las tiene, copiá ahí las skills del ejecutor y **copiá su plan a `<worktree>/.plans/`** (`.plans/` está ignorada y no viaja; las plantillas de OpenCode no dejan leer fuera de la carpeta de trabajo).
- Lanzá los ejecutores en background, uno por worktree, con el mensaje de paralelo de abajo. El reporte queda en `<worktree>/.plans/`: copialo al `.plans/` del repo principal cuando termina.
- Por parte, antes de integrar y dentro de su worktree: commit (lo hacés vos), diff, alcance y control de alcance (paso 7 del director), y la verificación final → `.plans/NN.verificacion.txt` (cada comando con su `exit=`). Después, revisión (paso 8). Un archivo fuera de "Archivos permitidos" es falla de la parte.
- Integrá las partes sin Must fix abierto (Ship, o solo Should fix anotados en `lote.pendientes.md`), en el orden del índice: merge `--no-ff` de cada rama en `totodev/<slug>` y, **después de cada merge**, la verificación final completa → `.plans/NN.integracion.txt`. Si el merge choca o esa verificación falla, deshacé ese merge.
- Una parte que falló (antes o después del merge) se rehace en secuencia sobre la rama integrada, con checkpoint nuevo (paso 5); lo del worktree cuenta como intento 0 y seguís la tabla de intentos. Ese worktree se descarta con `git worktree remove --force`; su rama queda. Al final, pre-merge (paso 9) sobre el lote y `git worktree remove` de cada worktree; las ramas quedan.

## Comandos

`<raíz>` = ruta absoluta del repo principal. `<wt>` = `..\<repo>-NN` (Bash: `../<repo>-NN`), un worktree hermano por parte. `<excl>` y `<excl-diff>`: los de `entorno.md`. Todos los comandos se corren desde `<raíz>` salvo el lanzamiento. Máximo 3 a la vez.

Los comandos de esta sección están en `comandos-bash.md` / `comandos-powershell.md` (sección "Partes en paralelo").

Mensaje de `opencode run` en paralelo (solo si el ejecutor es OpenCode):
`Tu carpeta de trabajo es <wt>: no toques nada fuera de ella. Leé y ejecutá el plan .plans\NN-<slug>.md paso a paso siguiendo la skill @programar y escribí el reporte en .plans\NN-<slug>.reporte.md, los dos dentro de tu carpeta. Aplicá @ponytail en nivel <full|lite>. Usá también @<skill de dominio>.`

Mensaje para el subagente `totodev:programador` en paralelo (ejecutor por defecto, `model: sonnet` y `effort: medium`):
`Tu carpeta de trabajo es <wt> (ruta absoluta): no leas ni escribas nada fuera de ella. Ejecutá el plan <wt>/.plans/NN-<slug>.md siguiendo la skill programar y escribí el reporte en <wt>/.plans/NN-<slug>.reporte.md. Ponytail en nivel <full|lite>.` Hasta 3 a la vez, en background.

Notas de paralelo:
- `.plans/` está en `.gitignore` y no viaja a los worktrees: el director copia el plan al `.plans/` del worktree antes de lanzar y trae el reporte al terminar. El log y los archivos de verificación los escribe el director directo en `<raíz>\.plans\`. Así el ejecutor no sale de su carpeta, que es lo que permiten las plantillas de OpenCode.
- Cada worktree es un checkout nuevo: sin `npm ci` (o el instalador del proyecto) los tests no corren. En proyectos grandes eso cuesta tiempo y disco por worktree.
- `git worktree remove` no se traba por archivos ignorados (`node_modules`, `.opencode/skills`); sí por archivos sin commitear: si aparece, es que no se hizo el commit de la parte.
