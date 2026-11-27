# Cambios

## 0.5.0 (2026-11-27)

**Paso de diseño de UI antes de implementar**
- `director`: si la tarea toca UI (pantalla nueva, cambio visual, componente nuevo o de layout; no prototipos), detecta en la ronda de dudas lo que pide el pedido, escribe `<DISEÑO>/pedidos/<slug>.md` y frena hasta que exista `<DISEÑO>/entregas/<slug>.md`, que escribe el diseñador fuera de Claude Code. "sin diseño" lo saltea. Las tareas sin UI no cambian.
- `DISEÑO` es por proyecto: línea `TotoDev diseño: <carpeta>` en el `CLAUDE.md`; si no está, la opción `carpeta_diseno` (por defecto `design/`). Si la carpeta no existe, el director copia las plantillas.
- `plan`: con entrega no toma decisiones de UI; lo que la entrega no cubre vuelve como duda.
- `revisar`: control "Diseño": cada diferencia con la entrega es un hallazgo.
- Cierre: el director completa "Estado de implementación" en la entrega (fecha, rama y HEAD).
- Nuevas plantillas en `templates/design/` (README, pedido, entrega).
- Configuración al habilitar el plugin (`userConfig`): nombre, idioma, modelos ejecutor y de respaldo, carpeta de diseño y dónde se diseña. Las skills y agentes de Claude la leen con `${user_config.…}`; las que van a OpenCode no dependen de ella.
- Sin nombres de personas ni de proyectos propios en skills y README.

## 0.4.0 (2026-11-26)

**Partes en paralelo con contratos (modo B, solo a pedido)**
- `plan`: cada parte lista sus "Archivos permitidos". Si varias partes tocarían archivos compartidos (exports, registros, rutas, menú, docs, changelog), van a una parte `00-contratos` que corre primero y sola; después ningún archivo puede estar en dos partes. Plantilla de índice con tabla de partes, dependencias y archivos.
- `director`: paralelo solo si el usuario lo pide, `00-contratos` está commiteada, `tools/solapamiento.mjs` da alcances disjuntos y hay verificación automática. Un worktree y una rama por parte, máximo 3 a la vez, merge en el orden del índice con verificación después de cada merge. Si un merge choca o rompe la verificación, la parte se rehace en secuencia.
- `director`: regla explícita: en el mismo árbol, en paralelo, solo roles de lectura.
- `director`, paso 7: control de alcance por script (`NN.fuera.txt`) en toda parte con "Archivos permitidos".
- `references/entorno.md`: comandos PowerShell y Bash para worktrees, commit e integración de partes en paralelo; el pre-merge toma el checkpoint de `00` cuando hubo contratos.
- `references/ruteo.md`: `00-contratos` en Feature B y fila nueva "Feature B en paralelo".
- `programar`: no tocar archivos fuera de "Archivos permitidos"; con worktree, trabajar solo en esa carpeta y escribir el reporte en la ruta absoluta que da el director.
- Nuevo `tools/solapamiento.mjs` (Node, sin dependencias) con 11 tests.
- En paralelo, cada parte se verifica y se revisa dentro de su worktree **antes** de integrarla; solo se integran las que dan Ship. El plan se copia al `.plans/` del worktree y el reporte vuelve al terminar (las plantillas de OpenCode no dejan leer fuera de la carpeta de trabajo). Una parte que falla se rehace en secuencia con checkpoint nuevo.
- `revisar`: el alcance se compara con "Archivos permitidos" y con `NN.fuera.txt`; en paralelo, un archivo fuera es Must fix.
- Si el usuario pide paralelo y no se puede, el director se lo dice apenas lo sabe, con la condición que falta.
- Base: investigación y experimento del 26/11/2026 (worktrees sin contratos: 6 bloques en conflicto siempre; con contratos: 0, entre 1,4 y 2,3 veces más rápido).

## 0.3.0 (2026-11-26)

- Nueva skill `bombadil`: tests de propiedades (fuzzing) de UI con [Bombadil](https://github.com/antithesishq/bombadil) 0.8.x. Cubre apps web, Integral (Electron, con `test-external` y remote debugging desde WSL2) y terminal; plantilla de spec con filtro de acciones peligrosas, patrones de propiedades en `references/spec.md`, y reproducir, achicar e inspeccionar traces.
- Director y ruteo: `bombadil` como skill de dominio. El ejecutor solo escribe la spec; la corrida la hace el director contra base de prueba.

**Correcciones (evaluación contra la fuente de Bombadil 0.8.0)**
- `bombadil`: `--reproduce` choca con `--time-limit` y `--exit-on-violation`; ahora se usa el comando de reproducción que imprime Bombadil.
- `bombadil`: `test-external` sin `--create-target` toma la primera ventana `page` y no navega a la URL; dejar solo la ventana principal y reiniciar la app antes de reproducir.
- `bombadil`: `--headless` no existe en `test-external`; `--output-path-overwrite` para reusar un archivo; `mkdir -p trazas`; Chrome en WSL solo para `browser test`/`shrink`/`fuzz`.
- `bombadil`: el filtro de clics no cubre el Enter de `inputs` ni las acciones custom (nota en la plantilla).
- `bombadil/references/spec.md`: `extras/resources` no está en el `exports` del paquete npm; `paths` de tsconfig para que `tsc` no dé TS2307.
- `programar` y ruteo: los comandos de "Verificación final" marcados `(solo director)` (como la corrida de Bombadil) no los corre el ejecutor.
- `electron-forge` y README: rótulos de versión viejos.

## 0.2.0 (2026-11-25)

**Flujo del director**
- Flujo 0–10: entorno, contexto, dudas, tipo × modo, planificar (+ revisión del plan en modo C), checkpoint por parte, programar, verificar, revisar, pre-merge, cierre.
- Tipo de tarea (feature, bug fix, refactor, prototipo, investigación, rendimiento, pre-merge) con tabla de ruteo en `skills/director/references/ruteo.md`.
- Comandos PowerShell y Bash en `skills/director/references/entorno.md` (sin `&&` en PowerShell, `--output=` para evitar problemas de encoding, checkpoint leído en cada comando).
- El director es dueño de git y de la verificación final; el revisor ya no tiene shell y pide verificaciones.
- Falla definida (un desvío anotado ya no es falla), tabla de intentos y qué pasa después del 2.º fallo.
- Checkpoint antes de cada parte y en rama `totodev/<slug>`; partes en secuencia por defecto. El diff incluye archivos nuevos y excluye `.plans/`.
- Modo C: planificador con `model: opus` y `effort: high` en la llamada.

**Skills y agentes**
- Nueva skill `prompt`: redactor de prompts para el director u otra IA.
- `plan`: sección "Principios aplicados", reglas por tipo de tarea y skills prohibidas para ejecutores.
- `programar`: sin git ni dependencias nuevas; nivel de Ponytail según el plan.
- `revisar`: modos plan, parte y pre-merge; reglas T1/T2 para Thermo-nuclear; control del IPC de Electron.
- Agentes con `disallowedTools` y precarga de skills; revisor sin shell.
- `react-development`: reglas de `unknown`, branding y exhaustividad en TypeScript.

**Terceros (en `vendor/`, leídos por ruta, sin registrarse como skills)**
- 31 skills de Pstack (21 principios + 10 de tarea) y Thermo-nuclear, con licencias.
- `tools/sync-terceros.ps1` para actualizarlas desde GitHub.

**Herramientas**
- `tools/ipc-map.ps1`: mapa de canales IPC de Electron.
- `templates/opencode.v1.json` y `opencode.v2.jsonc`: permisos de OpenCode para datos sensibles.
- Soporte opcional para CodeGraph (contexto e impacto) y Engram (memoria del director).

**Pendiente**
- `electron-forge`: faltan sus archivos de referencia y el script de verificación (marcado en la skill).
