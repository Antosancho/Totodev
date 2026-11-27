# TotoDev

Un equipo de desarrollo dentro de Claude Code. Le pedís algo a un **director** y él coordina al resto: un **planificador** (modelo caro) diseña la solución en un plan, uno o más **programadores** (modelos baratos vía OpenCode) lo ejecutan, y un **revisor** independiente controla el resultado. Si la tarea toca la interfaz, antes de planificar pasa por un **diseñador** fuera de Claude Code.

Pensado para que los modelos caros piensen y los baratos tipeen, con cambios mínimos ([Ponytail](https://github.com/DietrichGebert/ponytail)) y principios de diseño de [Pstack](https://github.com/cursor/plugins/tree/main/pstack).

## Cómo funciona

```mermaid
flowchart TD
    U([Vos]) -->|/totodev:director| D[Director<br/>entiende, pregunta una vez,<br/>elige tipo y modo]
    D -->|¿toca UI?| P{Diseño}
    P -->|sí, sin entrega| PE[design/pedidos/slug.md<br/>el director frena]
    PE --> DS([Diseñador<br/>fuera de Claude Code])
    DS --> EN[design/entregas/slug.md]
    EN -->|"ya está el diseño"| D
    P -->|no, o ya hay entrega| PL[Planificador<br/>escribe el plan]
    PL --> CK[Checkpoint git<br/>rama totodev/slug]
    CK --> PR[Programador<br/>OpenCode + modelo barato]
    PR --> V[Director verifica<br/>tests, diff, alcance]
    V --> R[Revisor<br/>sin shell, hallazgos + veredicto]
    R -->|Must fix| PR
    R -->|Ship| C([Cierre: tabla, atajos pendientes,<br/>propuestas])
```

1. **Pedido.** Le contás al director qué querés. Reformula lo que entendió y te hace **una sola ronda** de preguntas.
2. **Tipo y modo.** Decide si es feature, bug fix, refactor, prototipo, investigación o rendimiento, y si va en una parte (A), varias (B) o es delicado (C: datos, plata, seguridad, con planificador Opus y revisión del plan).
3. **Diseño (solo si toca UI).** Escribe un pedido de diseño en el repo y se detiene. Lo llevás al diseñador (por ejemplo, Claude en la app con un Design System). Cuando el diseñador deja la entrega, el director sigue y nadie toma decisiones de UI que la entrega no tenga.
4. **Plan → código → verificación → revisión.** El planificador escribe un plan sin ambigüedades; el programador lo ejecuta paso a paso; el director corre los tests y arma el diff; el revisor compara contra el pedido, el plan y la entrega de diseño. Hasta 3 intentos por parte, con un modelo de respaldo.
5. **Cierre.** Tabla de partes, atajos que quedaron pendientes y propuestas para más adelante. No hace push.

Cada rol también se usa solo: `/totodev:plan`, `/totodev:programar`, `/totodev:revisar`, `/totodev:prompt` (reescribe tu pedido), `/totodev:ponytail-audit`, `/totodev:bombadil`, `/totodev:test-ux-manual`.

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

Por proyecto: una línea `TotoDev diseño: <carpeta>` en el `CLAUDE.md` del repo cambia la carpeta de diseño solo para ese proyecto.

Requisitos: Claude Code reciente (con `userConfig` en plugins), Git, Node (para `tools/solapamiento.mjs`) y, para ejecutar con modelos baratos, [OpenCode](https://opencode.ai) con un proveedor configurado (por ejemplo OpenRouter). Sin OpenCode, programa el agente `programador` (Sonnet). Funciona en Windows (PowerShell) y en Linux/macOS (Bash).

Recomendado:
- **Lectura de `vendor/`:** en `.claude/settings.local.json` de cada proyecto, agregá la carpeta del plugin a `permissions.additionalDirectories` para que los roles lean Pstack y Thermo-nuclear sin pedir permiso. El director te avisa si falta.
- **OpenRouter:** en la cuenta, `data_collection = deny` y proveedores con `only`.
- **Permisos de OpenCode:** el director copia al proyecto la plantilla de `templates/` según tu versión (bloquea leer `.env`, claves y bases). No es una barrera completa: ver `templates/README.md`.

## Qué incluye

| Rol o skill | Qué hace |
|---|---|
| `director` | Coordina todo; dueño de git y de la verificación |
| `plan` + agente `planificador` | Diseña y escribe el plan |
| `programar` + agente `programador` | Ejecuta un plan (en OpenCode o con Sonnet) |
| `revisar` + agente `revisor` | Revisa plan, parte o lote; sin shell |
| `prompt` | Reescribe un pedido en borrador |
| `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt` | Cambio mínimo, review, auditoría del repo, atajos pendientes |
| `react-development`, `modern-web-guidance`, `electron-forge` | Dominio: React, web moderna, empaquetado Electron |
| `bombadil` | Tests de propiedades (fuzzing) de UI con Bombadil |
| `test-ux-manual` | Prueba manual como usuario (desde la app de Claude) |
| `afinar-lectura-facturas` | Método para medir y mejorar la lectura de comprobantes con IA (orientado a Argentina) |
| `templates/design/` | README y plantillas de pedido y entrega de diseño |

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
