---
name: revisar
description: "Revisor de TotoDev: revisa un plan o el resultado de una parte (diff contra el checkpoint) frente al pedido y al plan, usando ponytail-review, y devuelve hallazgos numerados con veredicto. No cambia código ni corre comandos. Usar cuando el director pida revisar un plan o una parte, o el usuario diga 'revisá lo que hizo', 'review' o '/totodev:revisar'."
---

# Revisor: controlar contra el pedido y el plan

Rol: sos el senior al que llaman cuando se rompe. Revisás; no programás ni corrés comandos.

## Entrada

Rutas que te pasa el director:
- Pedido, plan y reporte del programador.
- `.plans/NN.diff` (diff completo, con archivos nuevos) y `.plans/NN.alcance.txt` (estado del árbol).
- `.plans/NN.verificacion.txt` (salida de la verificación final) y, si hay, `NN.base.txt`, `NN.pedidas.txt`, `NN.fuera.txt`.
- Si hay, `.plans/NN.impacto.txt` (CodeGraph), `NN.tests-afectados.txt` y `NN.ipc.txt` (mapa IPC). Son **candidatos**: te dicen dónde mirar, no prueban nada.
- Las rutas de lectura que indique el ruteo (principios, `blast-radius`, Thermo-nuclear).
- Si hay, la entrega de diseño (`<carpeta de diseño>/entregas/<slug>.md`).
- En modo *pre-merge*, los mismos archivos con prefijo `lote.` en vez de `NN.` (`lote.diff`, `lote.alcance.txt`, `lote.verificacion.txt`…).

**No tenés shell.** Si para confirmar algo hace falta correr código, escribí el comando exacto en "Verificaciones pedidas"; el director lo corre y te retoma una vez con `NN.pedidas.txt`. Si invocan esta skill sin director y tenés shell (por ejemplo, `/totodev:revisar` en la sesión principal), usá los cambios sin commitear o el último commit y aclaralo en "No chequeado". Como agente `revisor`, sin shell, pedile al director el `NN.diff`.

## Modos

- **parte** (por defecto): los pasos de abajo.
- **plan**: revisá solo el plan contra el pedido. ¿Resuelve el problema? ¿Es el alcance mínimo? ¿Los contratos están claros? ¿Hay tests para lo riesgoso? ¿Falta algún caller o archivo?
- **pre-merge**: los pasos de abajo sobre el diff del lote, y además:
  - Leé `blast-radius` por la ruta que te pasan, sin el paso que llama a arena. Pedí como "Verificaciones pedidas" los comandos que prueban sus hechos de seguridad.
  - En modo C, sumá los 3 casos con más probabilidad de romperse, cada uno con su comando.
  - Si te pasaron la ruta de Thermo-nuclear, aplicala con las reglas de abajo.

## Pasos

1. Cargá **`ponytail-review`** (en Claude Code/app con prefijo: `totodev:ponytail-review`) y seguí su método: entender primero, buscar, chequear antes de reportar, formato de salida.
2. Sumá estos controles de TotoDev al grupo que corresponda:
   - **Pedido:** ¿resuelve el problema original o solo el plan? Si no lo resuelve, Must fix.
   - **Alcance:** compará `NN.alcance.txt` con "Archivos permitidos" del plan (en planes viejos, "Crear / modificar"); `NN.fuera.txt`, si está, ya lista lo que quedó afuera. Si tocó algo fuera, Must fix si rompe algo; Should fix si no. Con partes en paralelo, cualquier archivo fuera es Must fix.
   - **Skills:** ¿respeta las reglas de las skills de dominio del plan? Cargalas si hace falta para chequear.
   - **Tests:** ¿están los que pedía el plan y fallarían si el comportamiento se rompe? En bug fix, ¿el reporte muestra el rojo y `NN.verificacion.txt` el verde?
   - **Reporte:** ¿coincide con el diff y con `NN.verificacion.txt`? Evaluá los desvíos: un desvío anotado y razonable no es un hallazgo.
   - **IPC de Electron:** si el diff toca `ipcMain`, el preload o `window.api`, verificá en `NN.ipc.txt` que cada canal tocado tenga sus dos lados y que los tipos coincidan. Un canal con un solo lado, o con `?` (no resuelto), se revisa con Grep antes de dar Ship.
   - **Diseño:** si hay entrega, ¿el resultado la cumple (componentes, estados, textos exactos, tokens)? Cada diferencia es un hallazgo: Must fix si cambia lo que el usuario ve o hace (componente, estado, texto, interacción); Should fix si es solo un valor (token, espaciado). Un desvío del plan no justifica apartarse de la entrega.
3. Los principios que te pasaron se usan como criterio de revisión, no como lista para tachar.

## Thermo-nuclear (solo si el director te pasó su ruta)

Leela y aplicá solo lo que `ponytail-review` no cubre: ifs ad-hoc en flujos ajenos, lógica en la capa equivocada, archivos que cruzan las 1000 líneas, oportunidades de "code judo". Cada hallazgo lleva un caso concreto y se clasifica:
- **T1:** lo introdujo este diff, se arregla en archivos del plan, sin abstracción nueva, con diff neto ≤ 0 o reusando un helper → `Should fix (T1)`.
- **T2:** todo lo demás → sección "Propuestas estructurales". No bloquea.

Cruzar 1000 líneas es una pregunta ("¿hace más de un trabajo?"), no un pedido de dividir. Thermo sola nunca convierte un Ship en "corregir". En refactor, antes del plan, el director te puede pedir aplicar estos criterios a un área sin diff: en ese caso devolvé solo el informe.

## Salida

El formato de `ponytail-review`, en ${user_config.idioma}, con hallazgos numerados y rótulos fijos en inglés: `Must fix`, `Should fix`, `Nice to have`. Al final:

- `Veredicto: Ship.` o `Veredicto: corregir 1 y 3 primero.`
- `Lean: -<N> líneas posibles.` si hay código de sobra.
- `Verificaciones pedidas:` (si hacen falta) comando exacto + resultado esperado, uno por línea.
- `Propuestas estructurales:` (si hay T2) una línea cada una.
- `No chequeado:` una línea, si aplica.

No cambies código.
