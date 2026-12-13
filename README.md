# TotoDev

Un equipo de desarrollo dentro de Claude Code. Le pedís algo a un **director** y él coordina al resto: un **planificador** (modelo caro) diseña la solución en un plan, uno o más **programadores** (modelos baratos vía OpenCode) lo ejecutan, y un **revisor** independiente controla el resultado. Si la tarea toca la interfaz, antes de planificar pasa por un **diseñador** fuera de Claude Code.

Pensado para que los modelos caros piensen y los baratos tipeen, con cambios mínimos ([Ponytail](https://github.com/DietrichGebert/ponytail)) y principios de diseño de [Pstack](https://github.com/cursor/plugins/tree/main/pstack).

## Cómo funciona

```mermaid
flowchart TD
    U([Vos]) -->|/totodev:director| D[Director<br/>entiende, pregunta una vez,<br/>elige tipo y modo]
    D -->|¿toca UI?| P{Diseño}
    P -->|sí, sin entrega| PE[design/pedidos/slug.md<br/>el director frena]
    PE --> DS([Diseñador<br/>skill disenar, fuera de Claude Code])
    DS --> EN[design/entregas/slug.md]
    EN -->|"ya está el diseño"| D
    P -->|no, o ya hay entrega| PL[Planificador<br/>escribe el plan]
    PL --> CK[Checkpoint git<br/>rama totodev/slug]
    CK --> PR[Programador<br/>OpenCode + modelo barato]
    PR --> V[Director verifica<br/>tests, diff, alcance;<br/>juez visual si hay entrega]
    V --> R[Revisor<br/>sin shell, revisión en .plans/NN.revision.md]
    R -->|Must fix| PR
    R -->|Ship| PM[Pre-merge<br/>suite completa; revisor solo si hace falta]
    PM --> C([Cierre: tabla, atajos pendientes,<br/>propuestas])
```

1. **Pedido.** Le contás al director qué querés. Reformula lo que entendió y te hace **una sola ronda** de preguntas.
2. **Tipo y modo.** Decide si es feature, bug fix, refactor, prototipo, investigación o rendimiento, y si va en una parte (A), varias (B) o es delicado (C: datos, plata, seguridad, con planificador Opus y revisión del plan).
3. **Diseño (solo si toca UI).** Escribe un pedido de diseño en el repo y se detiene. Lo llevás al diseñador (por ejemplo, Claude en la app con la skill `disenar`: encuadre, 2 o 3 variantes para que elijas, estados, autocrítica con `reglas-ui`). Cuando el diseñador deja la entrega y el mockup, el director sigue y nadie toma decisiones de UI que la entrega no tenga. Al verificar, un juez visual compara capturas de la app con el mockup.
4. **Plan → código → verificación → revisión.** El planificador escribe un plan sin ambigüedades; el programador lo ejecuta paso a paso; el director corre los tests y arma el diff; el revisor compara contra el pedido, el plan y la entrega de diseño, deja la revisión completa en un archivo y al director le devuelve solo el resumen. Hasta 3 intentos por parte, con un modelo de respaldo. Antes de cerrar, suite completa; el revisor de pre-merge entra solo en modo C, refactor, partes en paralelo, 3+ partes, si la única parte la autorrevisó el director o si pediste una revisión previa a merge.
5. **Cierre.** Tabla de partes, atajos que quedaron pendientes y propuestas para más adelante. No hace push.

Cada rol también se usa solo: `/totodev:plan`, `/totodev:programar`, `/totodev:revisar`, `/totodev:prompt` (reescribe tu pedido), `/totodev:ponytail-audit`, `/totodev:bombadil`, `/totodev:test-ux-manual`.

## Novedades de la 0.8: diseño de UI

- **Base compartida** (`templates/design/base-compartida/`): tokens por rol en tema claro y oscuro con contraste AA, escalas de texto y espaciado, y cuatro componentes (botón, campo, tabla, insignia de estado). Abrí `muestra.html` para verla y cambiá la marca en `tokens.css`.
- **`sistema-diseno`:** arma `design/sistema/` de cada proyecto (producto, qué hereda y qué agrega, tokens, inventario con capturas).
- **`disenar`:** la skill del diseñador, con variantes, elección, estados, autocrítica y mockup final por estado.
- **`reglas-ui`:** checklist comprobable de UI para apps de gestión y POS (teclado, foco, importes, formularios, estados, contraste, movimiento, textos), con IDs que citan el plan, el revisor y el juez.
- **Compuerta de UI en `plan`** (elemento → componente y medida → token) y **`tools/ui-lint.mjs`** sin IA.
- **`verificar-ui`:** juez visual con capturas de la app (Electron por CDP o web) contra el mockup, y paridad visual por diff de imagen. Para levantar la app con datos de prueba: `TotoDev UI: <comando> · <cdp:9222 | url>` en el `CLAUDE.md`.
- **`recorrido`:** friction log de las tareas clave y semáforo en `design/recorridos.md`.

## Novedades de la 0.7

- **Menos tokens:** el revisor y el planificador no cargan el `CLAUDE.md` del proyecto (lo reciben por ruta en cada encargo), y el director propone una vez una "dieta" que deja el `CLAUDE.md` como índice corto con el detalle en `docs/modulos/` (`skills/director/references/dieta-claude-md.md`, control `tools/dieta-check.mjs`).
- **Director en Sonnet:** diez compuertas con el archivo que prueba cada una, tabla de escalamiento y consulta Opus puntual. Recomendado `"model": "sonnet"` en `.claude/settings.local.json`.
- **Modo por parte** (siete preguntas verificables); la revisión del plan solo en partes C; Opus solo para planificar partes C y para el pre-merge de lotes con partes C.
- **Planes sin código literal**, con presupuesto por modo (`tools/plan-check.mjs`).
- **Una sesión de director por lote** con `estado.md` y `handoff.md`.
- **Ejecutor por defecto:** el agente `programador` en Sonnet con esfuerzo medio; OpenCode con modelo barato (`modelo_ejecutor`) solo si lo pedís o anotás `ejecutor: opencode`.
- **Paralelo activado por defecto:** el director divide la tarea para que las partes queden independientes y las corre a la vez en worktrees; secuencia solo si lo pedís o si es inviable (`references/paralelo.md`).

## Instalación

```text
/plugin marketplace add <usuario>/<repo>      # o la ruta a esta carpeta
/plugin install totodev@totodev
```

Al habilitarlo, Claude Code te pregunta lo necesario para personalizarlo (después se cambia en `/config`):

| Opción | Para qué | Por defecto |
|---|---|---|
| `usuario` | Cómo te nombran los roles | (obligatorio) |
| `idioma` | Idioma de respuestas, informes y revisiones | español rioplatense |
| `modelo_ejecutor` | Modelo barato de OpenCode para programar | `openrouter/deepseek/deepseek-v4.1-flash` |
| `modelo_respaldo` | Modelo del intento 2, idealmente de otro laboratorio | `openrouter/z-ai/glm-5.3-flash` |
| `carpeta_diseno` | Carpeta de pedidos y entregas de diseño | `design/` |
| `disenador` | Dónde se diseña (aparece en el mensaje del pedido) | la app de Claude |

Por proyecto: una línea `TotoDev diseño: <carpeta>` en el `CLAUDE.md` del repo cambia la carpeta de diseño solo para ese proyecto, y una línea `TotoDev UI: <comando con datos de prueba> · <cdp:9222 | url>` le dice al juez visual cómo levantar la app.

Requisitos: Claude Code reciente (con `userConfig` en plugins), Git, Node (para `tools/solapamiento.mjs`) y, para ejecutar con modelos baratos, [OpenCode](https://opencode.ai) con un proveedor configurado (por ejemplo OpenRouter). Sin OpenCode, programa el agente `programador` (Sonnet). Funciona en Windows (PowerShell) y en Linux/macOS (Bash).

Recomendado:
- **Lectura de `vendor/`:** en `.claude/settings.local.json` de cada proyecto, agregá la carpeta del plugin a `permissions.additionalDirectories` para que los roles lean Pstack y Thermo-nuclear sin pedir permiso. El director te avisa si falta.
- **OpenRouter:** en la cuenta, `data_collection = deny` y proveedores con `only`.
- **Permisos de OpenCode:** el director copia al proyecto la plantilla de `templates/` según tu versión (bloquea leer `.env`, claves y bases). No es una barrera completa: ver `templates/README.md`.

## Qué incluye

| Rol o skill | Qué hace |
|---|---|
| `director` | Coordina todo; dueño de git y de la verificación. Detalle en `references/` (`ruteo`, `entorno`, y `diseno`, `paralelo`, `contexto` cuando aplican) |
| `plan` + agente `planificador` | Diseña y escribe el plan |
| `programar` + agente `programador` | Ejecuta un plan (en OpenCode o con Sonnet) |
| `revisar` + agente `revisor` | Revisa plan, parte o lote; sin shell |
| `prompt` | Reescribe un pedido en borrador |
| `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt` | Cambio mínimo, review, auditoría del repo, atajos pendientes |
| `react-development`, `modern-web-guidance`, `electron-forge` | Dominio: React, web moderna, empaquetado Electron |
| `bombadil` | Tests de propiedades (fuzzing) de UI con Bombadil |
| `test-ux-manual` | Prueba manual como usuario (desde la app de Claude) |
| `afinar-lectura-facturas` | Método para medir y mejorar la lectura de comprobantes con IA (orientado a Argentina) |
| `reglas-ui` | Reglas comprobables de UI para gestión y POS, con su porqué |
| `sistema-diseno` | Sistema de diseño del proyecto sobre la base compartida |
| `disenar` | El diseñador: del pedido a la entrega con mockup |
| `verificar-ui` | Juez visual: app contra mockup, y paridad visual |
| `recorrido` | Friction log de tareas clave y semáforo |
| `templates/design/` | README, plantillas de pedido y entrega, y la base compartida (`base-compartida/`) |

### Opcionales: contexto y memoria

El director los usa si están y los saltea si no. **Nunca corras sus instaladores** (`codegraph install`, `engram setup`, plugins de Engram): escriben configuración global y rompen el esquema de un único coordinador.

| Herramienta | Para qué | Instalación acotada |
|---|---|---|
| [CodeGraph](https://github.com/colbymchenry/codegraph) | Contexto e impacto del código (candidatos, no prueba) | `npm i -g @colbymchenry/codegraph@1.6.4` · variables `DO_NOT_TRACK=1` y `CODEGRAPH_NO_UPDATE_CHECK=1` · en el proyecto: `codegraph init --local-only` |
| [Engram](https://github.com/Gentleman-Programming/engram) | Memoria de decisiones entre tareas, solo para el director | Binario de Releases · desde el proyecto: `claude mcp add -e ENGRAM_NO_UPDATE_CHECK=1 --transport stdio --scope local engram -- <ruta>\engram.exe mcp --tools=mem_current_project,mem_context,mem_search,mem_get_observation,mem_save,mem_update` · `.engram/` al `.gitignore` · solo las tools de lectura en `permissions.allow` |

CodeGraph no ve el IPC de Electron; para eso está `tools/ipc-map.ps1`, que el director corre cuando el cambio toca `ipcMain`, el preload o `window.api`.

## Herramientas incluidas

| Archivo | Qué hace |
|---|---|
| `tools/ipc-map.ps1` | Lista cada canal IPC con su lado main y su lado renderer/preload, y marca los que tienen un solo lado o no se pudieron resolver |
| `tools/solapamiento.mjs` | Cruza los "Archivos permitidos" de las partes: dice si pueden ir en paralelo y qué archivos tocó una parte fuera de su lista (Node, sin dependencias; tests en `solapamiento.test.mjs`) |
| `tools/plan-check.mjs` | Control mecánico de planes: modo contra los archivos, presupuesto, código literal sin marcar y, con entrega de diseño, las secciones de UI |
| `tools/ui-lint.mjs` | Lint de UI sin IA, con el ID de `reglas-ui` de cada marca (tests en `ui-lint.test.mjs`) |
| `tools/capturar-ui.mjs` | Capturas para el juez visual y diff de imagen para paridad visual (Playwright, instalado aparte en una carpeta de caché) |
| `tools/sync-terceros.ps1` | Actualiza Ponytail, Pstack y Thermo-nuclear desde GitHub y muestra qué cambió |
| `templates/opencode.v1.json`, `opencode.v2.jsonc` | Permisos de OpenCode que reducen el riesgo en proyectos con datos sensibles |

## Créditos y licencias

TotoDev es MIT. Incluye trabajo de terceros, todo MIT, sin modificar su contenido:

| Componente | Autor | Dónde | Licencia |
|---|---|---|---|
| `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt` | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | `skills/ponytail*` (cuerpo idéntico a upstream; frontmatter re-serializado) | `LICENSE-ponytail.txt` en cada carpeta |
| 31 skills de Pstack | Lauren Tan, [cursor/plugins/pstack](https://github.com/cursor/plugins/tree/main/pstack) | `vendor/pstack/` | `vendor/pstack/LICENSE` |
| `bombadil` (skill escrita para TotoDev a partir del manual) | [antithesishq/bombadil](https://github.com/antithesishq/bombadil) | `skills/bombadil/` (ver `UPSTREAM.txt`) | MIT (`LICENSE-bombadil.txt`) |
| `thermo-nuclear-code-quality-review` | Cursor, [cursor/plugins/cursor-team-kit](https://github.com/cursor/plugins/tree/main/cursor-team-kit) | `vendor/cursor-team-kit/` | `vendor/cursor-team-kit/LICENSE` |

No se incluyen los hooks de Ponytail: en TotoDev, Ponytail lo aplican el planificador, los programadores y el revisor, no toda la sesión. El router `poteto-mode` de Pstack tampoco se incluye: sus playbooks están destilados en `skills/director/references/ruteo.md`.
