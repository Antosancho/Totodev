# Ruteo: qué carga cada rol según la tarea

`P` = `TOTODEV/vendor/pstack/skills`. "Leé X" = pasale al rol la ruta absoluta `P/X/SKILL.md` para que la lea con Read.
`TN` = `TOTODEV/vendor/cursor-team-kit/thermo-nuclear-code-quality-review/SKILL.md`.

## 1. Tabla de ruteo

| Si el pedido / la parte es… | Secuencia | Planificador | Ejecutor | Revisor |
|---|---|---|---|---|
| **Feature A**: un área, ≤ 3 archivos, sin datos persistidos ni plata | Planificar → ejecutar → verificar → revisar | `plan`, `ponytail`, dominio; leé `principle-boundary-discipline`, `principle-test-behavior-not-implementation` | `@programar @ponytail` (full) + dominio | `revisar`, `ponytail-review`; leé `principle-prove-it-works`, `principle-test-behavior-not-implementation`, `principle-boundary-discipline`, `principle-minimize-reader-load`. Con ≤ 2 archivos puede revisar el director |
| **Feature B**: partes separables | Índice + `00-contratos` si las partes comparten archivos + partes en secuencia, checkpoint por parte | Lo de A + en el índice leé `principle-separate-before-serializing-shared-state`, `architect`, `typescript-best-practices`. Cada parte con "Archivos permitidos" | Ídem A | Ídem A |
| **Feature B en paralelo** (solo si el usuario lo pide y se cumplen las 4 condiciones del director, sección 6) | `00-contratos` → `solapamiento.mjs` en 0 → hasta 3 worktrees a la vez → merge en el orden del índice con verificación después de cada merge | Ídem B | Ídem A, uno por worktree, con plan y reporte por ruta absoluta | Ídem A por parte; pre-merge sobre el lote integrado. Archivo fuera de "Archivos permitidos" = falla |
| **C**: datos persistidos, plata, migraciones, seguridad, arquitectura | Contratos → planificador opus por parte → **revisión del plan** → ejecutores distintos → pre-merge | `model: opus`, `effort: high`; leé `architect`, `principle-foundational-thinking`, `principle-model-the-domain`, `principle-make-operations-idempotent`, `principle-outcome-oriented-execution`, `typescript-best-practices`, `principle-type-system-discipline` | Ídem A | Modo *plan* antes de ejecutar; por parte, ídem A; pre-merge con `TN`, `blast-radius` y 3 casos de ruptura |
| **Bug fix** | Reproducir → causa raíz → fix → la misma reproducción pasa | Leé `why`, `principle-fix-root-causes`, `tdd`. Paso 1: test rojo si hay un camino barato; si no, script de reproducción con su salida esperada | Ídem A | Confirma el rojo en el reporte y el verde en `NN.verificacion.txt` |
| **Refactor** (pedido y autorizado) | Fijar comportamiento con tests → mover → equivalencia | Antes de planificar: revisor aplica `TN` al área (solo informe). Leé `architect`, `principle-redesign-from-first-principles`, `principle-subtract-before-you-add`, `principle-migrate-callers-then-delete-legacy-apis`, `principle-minimize-reader-load` | Ídem A | Por parte, ídem A; al cierre, pasada completa de `TN` |
| **Prototipo** (decidir layout, interacción o enfoque) | Código descartable en `proto/<slug>/`; la observación es el test | Brief corto (variantes, qué observar), sin Tests ni Verificación. Leé `principle-exhaust-the-design-space` (máx. 2 variantes), `principle-experience-first` | `@programar @ponytail` en **lite** | No se revisa ni se mergea; cierre con capturas o descripción + decisión del usuario |
| **Investigación** ("no cambies código", "cómo funciona", "por qué") | Explicar con citas | — (sin plan) | — | — (subagente `Explore` con `how`/`why`) |
| **Rendimiento** (lentitud medida) | Medir base → fix → medir otra vez | Leé `benchmark-checklist`, `principle-explain-the-number`; comando de medición en "Verificación final" | Ídem A | Compara `NN.base.txt` con `NN.verificacion.txt`; leé `benchmark-checklist`, `principle-explain-the-number` |
| **Revisión previa a merge** | La juzga quien no escribió el código; bloquea solo una falla demostrable | — | — | Modo *pre-merge* sobre `lote.*`: `revisar`, `ponytail-review`, `blast-radius`, `principle-prove-it-works`; `TN` solo en refactor y C |
| UI web (sitio, PWA) | Feature A/B | + `modern-web-guidance` (pega reglas en el plan), `principle-experience-first` | Ídem A | Ídem A |
| Pantallas React / renderer de Electron | Feature A/B | + `react-development`, `principle-experience-first` | + `@react-development` | + `react-development` |
| Electron Forge / empaquetado | A/B, o C si hay firma o auto-update | + `electron-forge` (sin su script de verificación) | No la carga | Ídem |
| Fuzzing de UI con Bombadil (web o Electron) | Feature A; si viene de una violación, Bug fix con el trace como reproducción | + `bombadil` (propiedades, filtro de acciones peligrosas, comando de corrida en "Verificación final" marcado `(solo director)`) | + `@bombadil`, solo escribe la spec | Ídem A + controla que el filtro bloquee acciones destructivas |
| Lectura de facturas con IA | Método de `afinar-lectura-facturas` + flujo normal | Lo que diga el método | Solo lo que diga el plan | Ídem |
| Auditoría del repo | One-shot | — | — | `ponytail-audit` (+ `TN` si pide mantenibilidad) |

Director, en cualquier tarea: `in-your-own-words` en Dudas; `principle-attack-the-premise` antes del intento 2; `correct` + `principle-encode-lessons-in-structure` si el usuario corrige lo mismo dos veces; `principle-prove-it-works` al verificar.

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

**Herramientas de contexto (opcionales):** todo lo que sale de CodeGraph es **candidato**, nunca prueba. CodeGraph no cruza el IPC de Electron: si el diff toca `ipcMain`, el preload o `window.api`, corré `ipc-map.ps1`. Ningún ejecutor recibe MCP, índices ni memorias.
