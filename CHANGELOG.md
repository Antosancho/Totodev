# Cambios

## 0.8.0 (2026-12-13)

**Diseño de UI que no depende de lo que improvise cada modelo**
- Skill nueva **`reglas-ui`**: checklist corta y comprobable para apps de gestión y POS (teclado y foco, importes con `tabular-nums`, formato local con `Intl`, formularios, botón de carga sin doble envío, confirmar o deshacer lo destructivo, los cuatro estados, tokens, contraste y no solo color, `<select>` en Windows, íconos sin emojis, movimiento corto y `prefers-reduced-motion`, textos), cada regla con ID, cómo se comprueba y su porqué.
- **Base compartida** en `templates/design/base-compartida/` (versión 1): `tokens.css` por rol (fondo, borde, texto, acento, peligro, éxito, aviso) en claro y oscuro con contraste AA verificado, escalas de texto y espaciado, medidas de controles, radios, sombras y movimiento; `componentes.css` con botón, campo, tabla e insignia de estado; `BASE.md` con cada regla y su porqué y el mapeo a shadcn; `muestra.html`. Marca de partida: azul marino neutro.
- Skill nueva **`sistema-diseno`**: releva la UI real del proyecto, saca capturas y escribe `design/sistema/PRODUCTO.md`, `SISTEMA.md` (qué hereda, cambia o agrega, con su porqué), la copia de la base, el archivo de tokens del proyecto e `inventario.md`. El director la propone si el proyecto toca UI y no tiene sistema.
- Skill nueva **`disenar`** (el diseñador): encuadre (problema, para quién, cuánto tiempo vale), 2 o 3 variantes con selector, elección del usuario, estados por `#estado=<nombre>`, textos exactos, solo tokens del sistema, autocrítica y entrega con mockup final `entregas/<slug>.html`. El mensaje de freno del director la nombra.
- `revisar`: "Control Diseño" con capturas, juez, `reglas-ui` y severidad (Bloqueante y Alto → Must fix, Medio → Should fix, Detalle → Nice to have), describiendo el problema y no la receta. Plantillas de pedido (tiempo, breadboard) y de entrega (encuadre, variantes descartadas, estados con captura, excepciones, autocrítica).
- Skill nueva **`verificar-ui`** y **`tools/capturar-ui.mjs`**: en el paso 7, en partes con UI y entrega, el director levanta la app con datos de prueba (Electron por CDP en 9222, web con su servidor), captura app y mockup por estado con foco, axe-core y consola, corre el lint, y un juez (`revisor` en modo juez) da VERIFICADO / NO VERIFICADO / INCONCLUSO. NO VERIFICADO es intento fallido. Modo paridad visual con línea de base y diff de imagen.
- Compuerta de UI en `plan` ("UI: elementos y tokens" y "Reglas de UI"; `plan-check.mjs` las exige con entrega) y **`tools/ui-lint.mjs`** (sin dependencias, con tests).
- Skill nueva **`recorrido`**: friction log de tareas clave (S/M/L) y semáforo en `design/recorridos.md`.
- Director: G1 permite las plantillas de `DISEÑO` y "Reglas del usuario" de `SISTEMA.md` con su sí; al cierre propone esas reglas y un `recorrido`. Ruteo: Prototipo según el playbook actual de pstack y fila nueva Paridad visual.
- `vendor/`: sincronizado con cursor/plugins `67f6abc` (pstack 0.15.51); las skills copiadas no cambiaron upstream.

## 0.7.3 (2026-12-02)

- **Ejecutor por defecto: subagente `programador` en Sonnet con esfuerzo medio.** OpenCode con modelo barato solo si el usuario lo pide o lo deja anotado (`ejecutor: opencode`). El checklist de OpenCode se hace solo en ese caso. Ojo: el subagente gasta cupo de Claude; con OpenCode el ejecutor no lo gastaba.

## 0.7.2 (2026-12-02)

**Paralelo activado por defecto y buscado al dividir** (pedido del usuario)
- El director y el planificador del índice dividen la tarea para que, después de `00-contratos`, la mayor cantidad de partes sean independientes (`paralelo.md`, "Dividir para paralelo": cortar por dueño de archivos, lo compartido a `00` con stubs, dependencias distintas de `00` con su razón en el índice).
- Secuencia solo si el usuario dice expresamente que no quiere paralelo, si falla una de las cinco condiciones, o si el director lo juzga perjudicial o inviable por una razón de la lista (ejecutor corto, proyecto que no se instala o testea en un worktree, estado compartido en tiempo de ejecución, choque previo al integrar), escrita en `estado.md`.
- El paralelo se anuncia cuando vuelven los planes, no en la ronda de dudas. Mensaje de paralelo para el subagente `programador`. Se integran las partes sin Must fix abierto (antes: solo Ship, y una parte con solo Should fix quedaba trabada).
- Revisor de plan: una dependencia entre partes sin razón que impide el paralelo → Should fix.

## 0.7.1 (2026-12-02)

**Ajustes después de las evals de la 0.7.0** (8 corridas sobre lotes reales de un proyecto: calidad igual, cupo total 54 % del original, director 16 %, reloj 74 %; falló planificador+revisor, 103 %)
- Modo C: las revisiones de plan y de parte van en Sonnet en todos los modos. Opus solo en el planificador de las partes C, el revisor pre-merge de lotes con partes C (Thermo-nuclear, `effort: high`) y la consulta Opus. En t4 la 0.7.0 mandó tres revisiones Opus en la parte C y la corrida costó 126 % del original; la revisión de parte en Sonnet del otro brazo encontró el mismo hallazgo. Columna Modelo en la tabla de encargos del director.
- Encargos: las verificaciones se citan con sus líneas `exit=` tal cual (`grep -H`), con todas las corridas y la cuenta, nunca "todo verde".
- Presupuesto de planes: A 8 KB y B 20 KB (antes 6 y 15; C 25 e índice 20 sin cambios), en `plan` y `tools/plan-check.mjs`.
- Paso 7: el director comprueba que exista el reporte del ejecutor; si falta y la respuesta trae verificación y desvíos, lo escribe desde ahí y lo anota. `programar`: el reporte es obligatorio.
- Pedido con contrato: por cada nombre fijado, qué hace y quién lo llama; si no está, pregunta cerrada en la ronda de dudas (un contrato no la saltea).
- Encargos sin alcance ni diseño del director: nada de "evaluá también…"; cada punto con su fuente (en t3 eso terminó en un Should fix de alcance).
- Rojo en algo que la parte no tocó: el nombre del test en el archivo, una sola repetición a otro archivo, prohibido medir la base con `git stash`/`checkout`/`restore` con la parte sin commitear (en t4: ~18 corridas extra y la parte dentro de un stash).
- Verificaciones pedidas: solo comandos sobre lo existente; un test nuevo se pide como hallazgo (`revisar`), y el director no escribe código temporal para correrlas (G1).
- Planes siempre en `.plans/NN-<slug>.md` (también en modo A) e índice en `.plans/indice.md`; `NN` por orden en el lote, nunca por modo. TotoDev no escribe nada en la raíz del repo (en t2 el plan de modo A pisó el `plan.md` versionado del proyecto).
- Ruteo: paralelo por defecto con las cinco condiciones, igual que el director y `paralelo.md`.
- Rojo en algo que la parte no tocó: nunca se avanza ni se cierra con un `exit=` distinto de 0; un intermitente conocido se excluye a la vista, con su propio `exit=`, y va a Observaciones.
- Pre-merge con revisor si alguna parte fue autorrevisada (antes solo si era la única).
- Sin cambios: revisión independiente por parte, revisión del plan en C, separación planificador/ejecutor, verificación final del director, Thermo-nuclear en refactor y pre-merge de C.

## 0.7.0 (2026-12-02)

**Menos tokens y menos tiempo, con las mismas compuertas** (base: ccusage 26/11–02/12 y horarios de `.plans` de los lotes 61–68)
- Presupuesto de contexto: el director mide el `CLAUDE.md` y propone una vez la "dieta" (guía `references/dieta-claude-md.md`, control `tools/dieta-check.mjs`). Ninguna tarea agrega texto al `CLAUDE.md`: la doc va al doc del módulo, dentro de la parte (`plan`, `programar`, `revisar`).
- `revisor` y `planificador` con `omitClaudeMd: true` y caché de 1 h; leen primero `Convenciones:` y los `Docs:`/`Reglas:` que les pasa el director en cada encargo.
- Modo por parte (sección 0 del ruteo, siete preguntas verificables); revisión del plan solo en partes C; `tools/plan-check.mjs` falla si una parte A/B toca migraciones, schema o SQL.
- Director en Sonnet: diez compuertas con el archivo que las prueba, tabla de escalamiento y consulta Opus puntual, tabla de encargos y checklists por paso.
- Planes sin código literal: el plan da archivos, contratos, comportamiento, casos de test y verificación; código solo en bloques `Código exacto (excepción: …)`. Presupuesto A 6 / B 15 / C 25 / índice 20 KB, controlado por `plan-check.mjs` y por el revisor del plan.
- Una sesión de director por lote: `estado.md` + `handoff.md` (plantilla corta que se reemplaza) y sesión nueva; al retomar lee solo eso y `pedido.md`. Recomendado `"model": "sonnet"` y `"autoCompactWindow": 200000`.
- Comandos por shell (`comandos-bash.md` / `comandos-powershell.md`): el director lee solo el suyo.
- Tiempo: menos partes (sección 0b del ruteo), todas las partes planificadas antes de ejecutar con una revisión de plan conjunta, paralelo por defecto cuando el índice lo permite (nunca con migraciones), verificación por parte con los tests de lo que toca y suite completa al cierre, Should fix agrupados en una sola parte de ajustes.
- Sin cambios: revisión independiente de cada parte, revisión del plan en partes C, separación planificador/ejecutor, verificación final del director, Thermo-nuclear en refactor y pre-merge con partes C.

## 0.6.0 (2026-12-01)

**Menos tokens, misma calidad**
- `director` y `entorno.md`: el ejecutor (OpenCode o subagente) corre con `run_in_background` y `timeout: 1800000` en la llamada, y el director espera la notificación de fin; prohibido consultar el log, `sleep` o "ver cómo va" mientras corre. El timeout sigue siendo de 30 minutos y cortarlo cuenta como falla.
- `director`: lectura económica. No lee enteros `.diff`, `.log`, `.verificacion.txt`, `.integracion.txt`, `.impacto.txt` ni las revisiones; para pasa/falla, las líneas `exit=` y las últimas 30 líneas. Excepción: la autorrevisión.
- `entorno.md`: cada comando de la verificación final se corre por separado y deja una línea `exit=<código>` en `NN.verificacion.txt`, `lote.verificacion.txt` y `NN.integracion.txt`; pasa solo si todas son `exit=0`.
- Pre-merge con revisor solo en modo C, refactor, partes en paralelo, 3+ partes, si la única parte la autorrevisó el director o "Revisión previa a merge" pedida por el usuario (siempre queda al menos una revisión independiente); si no, suite completa + `ponytail-debt`. La regla vive solo en el director, paso 9. Con una sola parte, el pre-merge revisaba el mismo diff con la misma suite.
- `revisar` y agente `revisor`: la revisión completa va a un archivo (`NN.revision.md`, `NN.revision-plan.md`, `lote.revision.md`, `thermo-previo.md`) y al director vuelve solo un resumen. El revisor tiene `Write`, solo para ese archivo. En reintentos se pasa la ruta, no el texto.
- `director`: al final del paso 3 (con tipo y modo elegidos) escribe `.plans/pedido.md` (pedido, respuestas, antecedentes, tipo y modo) y a cada rol le pasa esa ruta con un encargo tipo corto. Del `CLAUDE.md`, la ruta, no una copia.
- `entorno.md`: `.plans/entorno.txt` como caché del paso 0; si `opencode --version` coincide, no se repiten `--help` ni la prueba de humo y se usa el modelo anotado (se rehace si cambia el modelo configurado).
- `director` más liviano: diseño a `references/diseno.md`, paralelo a `references/paralelo.md`, CodeGraph/Engram/IPC a `references/contexto.md`, skills de dominio a `ruteo.md`. La tabla de modelos queda solo en el director (es donde se resuelven `modelo_ejecutor` y `modelo_respaldo`); los `references/` nombran al usuario como "el usuario" porque `${user_config.…}` no se sustituye en archivos leídos por ruta. Skills para ejecutores: lista de permitidas (`programar`, `ponytail`, `react-development`, `bombadil`) en vez de prohibidas.
- Agentes, `plan`, `programar` y `revisar`: no vuelven a cargar las skills que ya traen precargadas.
- `entorno.md` y `revisar`: el `.diff` excluye lockfiles y snapshots (`<excl-diff>`); el alcance los sigue listando y el revisor controla que el plan los nombre; de un `.snap` modificado pide el diff.
- Reintentos con lo justo: `NN.log-cola.txt` (últimas 80 líneas del log; solo con OpenCode) en vez del log completo, más reporte, verificación y revisión. Mensaje de reintento en `entorno.md`, igual para el subagente sin la cola. El ejecutor corrige solo los Must fix y Should fix (T1) que el director lista por número.
- `plan`: verificaciones con salida resumida cuando el proyecto la soporta (`--reporter=dot`, `--silent`, `--quiet`…), sin inventar flags.
- `plan`: plantilla corta para modo A de un solo archivo.
- Autorrevisión del director por tamaño: modo A con ≤ 40 líneas cambiadas (`--shortstat`) y sin datos persistidos, plata ni seguridad, en vez de "≤ 2 archivos". El director escribe sus hallazgos en `NN.revision.md` con el formato de `revisar`.
- `director`: `.plans/estado.md` (una línea por parte) reemplaza a `NN.estado.md`; en B/C con 3+ partes puede sugerir `/compact` y retomar desde `estado.md` y `pedido.md`.
- Versión 0.6.0 en `plugin.json`.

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
