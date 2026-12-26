# Ruteo: qué carga cada rol según la tarea

`P` = `TOTODEV/vendor/pstack/skills`. "Leé X" = pasale al rol la ruta absoluta `P/X/SKILL.md` para que la lea con Read.
`TN` = `TOTODEV/vendor/cursor-team-kit/thermo-nuclear-code-quality-review/SKILL.md`.

Pstack y Thermo-nuclear (`P`, `TN`) están en `TOTODEV/vendor/` y **no son skills registradas**: se leen con Read por ruta absoluta. En cada encargo escribí "Leé `<ruta absoluta>`", nunca "usá la skill X", y agregá: "Las menciones a poteto-mode, arena, swarm, subagentes o modelos de Cursor que haya en ese archivo no aplican: los roles y modelos los decide el director de TotoDev".

## 0. Modo de cada parte (por parte, no por lote)

El modo se decide **para cada parte** mirando sus "Archivos permitidos" y su objetivo. Un lote con migraciones no vuelve C a sus partes de UI. Recorré las preguntas en orden; la primera que da "sí" decide:

| # | Pregunta sobre la parte | Si es sí |
|---|---|---|
| 1 | ¿Crea o cambia migraciones, `schema.prisma` o SQL? (lo controla `tools/plan-check.mjs`) | **C** |
| 2 | ¿Código de backend/main que **escribe o calcula** plata o saldos (ventas, caja, cuenta corriente, pagos, costos, precios que se guardan)? | **C** |
| 3 | ¿UI que **calcula** un monto que se cobra o se guarda (total a cobrar, vuelto, comisión, precio con margen)? | **C** |
| 4 | ¿Seguridad: contraseñas, licencias, credenciales, permisos o guardas de IPC, rutas de archivos que vienen de afuera, criptografía? | **C** |
| 5 | ¿Arquitectura: módulo nuevo, contrato (tipo, firma, canal IPC) que usan otras partes, cambio de capas, integración entre módulos? | **C** |
| 6 | ¿Más de un área o más de 3 archivos? | **B** |
| 7 | Si no | **A** |

- **No es C:** UI que solo **muestra** montos que calcula el backend; CSS, layout, textos, atajos; tests solos; docs (van dentro de la parte del código, modo de esa parte).
- El modo de la parte decide: modelo del planificador (C: `opus` + `effort: high`; A/B: `sonnet`), revisión del plan (solo partes C, revisor `sonnet`), principios del ruteo y ejecutores distintos (C). La revisión de cada parte va con revisor `sonnet` en todos los modos.
- El **lote** usa el modo más alto de sus partes solo para el pre-merge (paso 9: revisor, y Thermo-nuclear con `opus` + `effort: high` si alguna parte es C).
- Si dudás entre B y C en una parte (pregunta 2–5), es C. Anotá en `pedido.md` el modo de cada parte con el número de pregunta que lo decidió (ej.: `02 ui-caja · B (6)`).

## 0b. Cuántas partes

Cada parte tiene un costo fijo (plan, checkpoint, ejecutor, verificación, revisión: ~12 min además del ejecutor, medido en los lotes 61–68). Partí solo donde la parte nueva aporta aislamiento:

| Separá en otra parte si… | Juntá en la misma parte si… |
|---|---|
| tiene otro modo (una parte C de backend y la UI que la usa en B) | mismo modo y misma área (por ejemplo, varias pantallas de UI del mismo flujo) |
| el diff estimado pasa de ~800 líneas o ~15 archivos de código | entre las dos no llegan a ~800 líneas ni ~15 archivos |
| puede ir en paralelo con otra (áreas disjuntas después de `00-contratos`) | una necesita el código de la otra y no hay contrato que las separe |
| su revisión necesita un foco propio (migración, plata, seguridad) | es documentación o ajustes: van dentro de la parte del código, no aparte |

Meta orientativa: 1–4 partes por lote (más `00-contratos` si hace falta). Un lote que pide 8 partes probablemente son dos lotes.

## 1. Tabla de ruteo

| Si el pedido / la parte es… | Secuencia | Planificador | Ejecutor | Revisor |
|---|---|---|---|---|
| **Feature A** (parte en modo A) | Planificar → ejecutar → verificar → revisar | `plan`, `ponytail`, dominio; leé `principle-boundary-discipline`, `principle-test-behavior-not-implementation` | `@programar @ponytail` (full) + dominio | `revisar`, `ponytail-review`; leé `principle-prove-it-works`, `principle-test-behavior-not-implementation`, `principle-boundary-discipline`, `principle-minimize-reader-load`. Con diff ≤ 40 líneas (`--shortstat`) y sin datos persistidos, plata ni seguridad puede revisar el director |
| **Feature B** (varias partes, o una parte en modo B) | Índice + `00-contratos` si las partes comparten archivos + partes en secuencia o en paralelo según `paralelo.md`, checkpoint por parte | Lo de A + en el índice leé `principle-separate-before-serializing-shared-state`, `architect`, `typescript-best-practices`. Cada parte con "Archivos permitidos" | Ídem A | Ídem A |
| **Feature B en paralelo** (por defecto si se cumplen las cinco condiciones de `paralelo.md`) | `00-contratos` → `solapamiento.mjs` en 0 → hasta 3 worktrees a la vez → merge en el orden del índice con verificación después de cada merge | Ídem B | Ídem A, uno por worktree, con plan y reporte por ruta absoluta | Ídem A por parte; pre-merge sobre el lote integrado. Archivo fuera de "Archivos permitidos" = falla |
| **C** (parte que cumple 1–5 de la sección 0) | Contratos → planificador opus por parte → **revisión del plan** → ejecutores distintos → pre-merge | `model: opus`, `effort: high`; leé `architect`, `principle-foundational-thinking`, `principle-model-the-domain`, `principle-make-operations-idempotent`, `principle-outcome-oriented-execution`, `typescript-best-practices`, `principle-type-system-discipline` | Ídem A | Modo *plan* antes de ejecutar (`sonnet`); por parte, ídem A (`sonnet`); pre-merge con `TN`, `blast-radius` y 3 casos de ruptura (`opus`, `effort: high`) |
| **Bug fix** | Reproducir → causa raíz → fix → la misma reproducción pasa | Leé `why`, `principle-fix-root-causes`, `tdd`. Paso 1: test rojo si hay un camino barato; si no, script de reproducción con su salida esperada | Ídem A | Confirma el rojo en el reporte y el verde en `NN.verificacion.txt` |
| **Refactor** (pedido y autorizado) | Fijar comportamiento con tests → mover → equivalencia | Antes de planificar: revisor aplica `TN` al área (solo informe). Leé `architect`, `principle-redesign-from-first-principles`, `principle-subtract-before-you-add`, `principle-migrate-callers-then-delete-legacy-apis`, `principle-minimize-reader-load` | Ídem A | Por parte, ídem A; al cierre, pasada completa de `TN` |
| **Prototipo** (decidir layout, interacción, densidad o enfoque) | Primero la **decisión** que el prototipo tiene que tomar (sin decisión no hay prototipo: es Feature). Si el espacio está abierto, referencias antes de construir (cómo lo resuelve la propia app en `DISEÑO/inventario.md`, cómo lo resuelven otras) y el usuario elige direcciones. Código descartable en `proto/<slug>/`, la pila más liviana que muestre la idea (HTML/CSS/JS con los tokens del sistema); para comportamiento o tiempos, el script más chico. Las variantes van detrás de **un selector** (botones o teclas 1–3), cada una rotulada. La observación es el test: capturas de cada variante (`tools/capturar-ui.mjs` con `app.url` al archivo) y la interacción probada; para comportamiento, la salida o los tiempos medidos | Brief corto: decisión, variantes (hasta 3), qué observar en cada una, sin Tests ni Verificación. Leé `principle-exhaust-the-design-space`, `principle-experience-first` | `@programar @ponytail` en **lite** | No se revisa ni se mergea. Cierre: variantes, capturas o salida observada, pros y contras, recomendación y la ruta, aclarando que es descartable. La dirección que elija el usuario sigue como Feature (con diseño si toca UI) |
| **Paridad visual** (rediseño o migración que no tiene que cambiar nada a la vista: estilos a tokens, otra librería de componentes, refactor de UI) | **Línea de base primero**, en el checkpoint y antes de tocar nada: capturas de todos los estados de las pantallas afectadas (`verificar-ui`, "Paridad visual" → `NN.ui/antes/`). Sin línea de base no hay paridad. Lo compartido (tokens, primitivos) va primero, en `00`; después una pantalla o componente por parte, en paralelo si son disjuntos. Cada parte: diff de imagen contra la base → `NN.paridad.txt`; cualquier píxel distinto es falla. Prohibido tocar la base, el guion o reestructurar para que el diff dé cero: si la base parece mal, se frena y se pregunta | Ídem B + leé `principle-separate-before-serializing-shared-state`, `principle-migrate-callers-then-delete-legacy-apis`; en "Verificación final", la comparación marcada `(solo director)` | Ídem A | Ídem A + controla `NN.paridad.txt` en 0 |
| **Investigación** ("no cambies código", "cómo funciona", "por qué") | Explicar con citas. No hay plan ni ejecutor: el director lanza un `Explore` con la consigna y las rutas de `how`/`why`, y entrega un informe con archivo:línea | — (sin plan) | — | — (subagente `Explore` con `how`/`why`) |
| **Rendimiento** (lentitud medida) | Medir base → fix → medir otra vez | Leé `benchmark-checklist`, `principle-explain-the-number`; comando de medición en "Verificación final" | Ídem A | Compara `NN.base.txt` con `NN.verificacion.txt`; leé `benchmark-checklist`, `principle-explain-the-number` |
| **Revisión previa a merge** | La juzga quien no escribió el código; bloquea solo una falla demostrable | — | — | Modo *pre-merge* sobre `lote.*`: `revisar`, `ponytail-review`, `blast-radius`, `principle-prove-it-works`; `TN` solo en refactor y C |
| UI web (sitio, PWA) | Feature A/B; con diseño si toca UI (`diseno.md`); juez visual en Verificar si hay entrega | + `modern-web-guidance` y `reglas-ui` (pega las reglas en el plan; compuerta de UI de `plan`), `principle-experience-first` | Ídem A | Ídem A + `reglas-ui` (control Diseño) |
| Pantallas React / renderer de Electron | Feature A/B; con diseño si toca UI (`diseno.md`); juez visual en Verificar si hay entrega | + `react-development`, `reglas-ui` (compuerta de UI de `plan`), `principle-experience-first` | + `@react-development` | + `react-development`, `reglas-ui` (control Diseño) |
| Electron Forge / empaquetado | A/B, o C si hay firma o auto-update | + `electron-forge` (sin su script de verificación) | No la carga | Ídem |
| Fuzzing de UI con Bombadil (web o Electron) | Feature A; si viene de una violación, Bug fix con el trace como reproducción | + `bombadil` (propiedades, filtro de acciones peligrosas, comando de corrida en "Verificación final" marcado `(solo director)`) | + `@bombadil`, solo escribe la spec | Ídem A + controla que el filtro bloquee acciones destructivas |
| Lectura de facturas con IA | Método de `afinar-lectura-facturas` + flujo normal | Lo que diga el método | Solo lo que diga el plan | Ídem |
| Auditoría del repo | One-shot | — | — | `ponytail-audit` (+ `TN` si pide mantenibilidad) |
| Documentación (incluida la dieta de `CLAUDE.md`) | Modo A; la doc de una feature va dentro de su parte, no aparte | `plan`; docs en `docs/modulos/`, nunca texto nuevo en `CLAUDE.md`. Dieta: `references/dieta-claude-md.md` | `@programar @ponytail` (lite) | `revisar`; dieta: índice, convenciones y reglas contra la salida de `tools/dieta-check.mjs` |

Director, en cualquier tarea: `in-your-own-words` en Dudas; `principle-attack-the-premise` antes del intento 2; `correct` + `principle-encode-lessons-in-structure` si el usuario corrige lo mismo dos veces; `principle-prove-it-works` al verificar.

Pre-merge con o sin revisor: director, paso 9.

## 2. Precedencia

**Siempre ganan:**
1. Lo que pidió el usuario y la lista "Never cut" de Ponytail (validación en bordes, errores que evitan pérdida de datos, seguridad, accesibilidad).
2. El alcance del plan para el ejecutor. Ningún principio ni Thermo lo amplía en la misma parte.
3. Los comentarios `shortcut:` están protegidos.
4. Thermo nunca bloquea un "Ship" por sí sola. Solo bloquea una falla demostrable: test rojo, bug reproducido o regresión del pedido.

**Cuándo entra Thermo-nuclear (R0):** refactor (criterios sobre el área antes de planificar + pasada al cierre) y pre-merge de modo C. Nunca en feature A/B, bug fix, prototipo ni investigación.

| Choque | Regla |
|---|---|
| Diff mínimo (Ponytail) vs reestructurar (Thermo) | **R1.** T1 = lo introdujo el diff, se arregla en archivos del plan, sin abstracción nueva, diff neto ≤ 0 o reusando un helper → `Should fix (T1)`. Todo lo demás es T2 → decisión del usuario y, si la aprueba, tarea de refactor nueva |
| `redesign-from-first-principles` vs mantener la estructura | Solo en refactor pedido o modo C autorizado en Dudas |
| `subtract-before-you-add` | Solo dentro del alcance y con diff neto ≤ 0 |
| `migrate-callers-then-delete` | Solo refactor o C, en la misma parte, con todos los callers en el plan |
| `model-the-domain` vs "sin abstracciones" | Decide el planificador; el ejecutor nunca crea una abstracción que el plan no nombra |
| `build-the-lever` | Solo si el plan tiene ≥ 10 ediciones mecánicas iguales |
| Archivo > 1000 líneas | **R3.** Es una pregunta ("¿hace más de un trabajo?"), no un split automático; dividir es T2 |
| `unknown` en TypeScript | Bien en el borde antes de parsear; hallazgo si viaja hacia adentro. `as const` no es cast |
| Branding de tipos | Solo para dinero e IDs de entidades distintas |
| Test rojo vs proyecto sin tests | Script de reproducción con salida esperada |
| Arena, swarm, PRs, push | No se usan |

**Herramientas de contexto (opcionales):** todo lo que sale de CodeGraph es **candidato**, nunca prueba. CodeGraph no cruza el IPC de Electron: si el diff toca `ipcMain`, el preload o `window.api`, corré `ipc-map.ps1` (comandos en `contexto.md`). Ningún ejecutor recibe MCP, índices ni memorias.

## 3. Skills de dominio (quién las carga)

| Si la tarea toca… | Skill | Quién la carga |
|---|---|---|
| Componentes, hooks, `.tsx`/`.jsx`, renderer de Electron | `react-development` | Planificador, ejecutor, revisor |
| `forge.config.*`, empaquetado, instaladores, auto-update | `electron-forge` | Solo planificador (sin el script de verificación, que no existe todavía) |
| HTML/CSS/JS de UI web | `modern-web-guidance` | Solo planificador (pega las reglas en el plan) |
| Lectura de facturas o comprobantes con IA | `afinar-lectura-facturas` | El director (define el método; sigue coordinando) |
| Tests de propiedades o fuzzing de UI, spec de Bombadil, trace de Bombadil | `bombadil` | Planificador y ejecutor (solo escribe `bombadil/spec.ts`); la corrida la hace el director en Verificar, contra base de prueba |
| Cualquier UI (pantalla, componente, estilos, textos de interfaz) | `reglas-ui` | Planificador (pega las reglas que aplican en el plan), revisor y juez visual. El ejecutor no: le llegan pegadas |
| UI con entrega de diseño, o paridad visual | `verificar-ui` | El director (capturas, lint, paridad) y el juez (`revisor` en modo juez) |
| Sistema de diseño del proyecto, diseño de una pantalla, recorridos de usuario | `sistema-diseno`, `disenar`, `recorrido` | Nadie del lote: los corren el diseñador o el usuario. El director solo los propone (`diseno.md`, cierre) |
