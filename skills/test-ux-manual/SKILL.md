---
name: "test-ux-manual"
description: "Usar cuando el usuario pida testear a mano, como usuario o tester UX, un sistema propio (app de escritorio o web) usando su computadora, y reportar hallazgos."
---

# Test UX manual sobre la computadora de ${user_config.usuario}

Objetivo: usar el sistema como lo haría un usuario real (sin atajos de código), detectar errores funcionales y fricciones de usabilidad, y entregar un informe accionable.

Para recorrer las tareas clave de punta a punta con friction log y semáforo, usá `recorrido`. Para comparar la app con una entrega de diseño, `verificar-ui`.

## 1. Preparación (antes de tocar nada)
- Confirmar qué sistema se testea y cómo se abre (ejecutable instalado, `npm start` ya corriendo, URL local o pública).
- Elegir la herramienta:
  - App de escritorio (ej. Electron) → computer use. Cargar el skill `computer-use` y seguir su flujo de acceso.
  - Sistema web → navegador integrado (cargar el skill `built-in-browser`).
- Acordar en una tabla corta: flujos a probar, perfil de usuario simulado (ej. cajero sin experiencia) y datos de prueba.
- Usar SIEMPRE una base o empresa de prueba. Nunca borrar ni modificar datos reales, ni hacer pagos o movimientos de dinero reales.

## 2. Ejecución
Por cada flujo:
1. Captura inicial del estado.
2. Ejecutar paso a paso como usuario: clics, tipeo, teclado (Tab/Enter), sin conocer el código.
3. Captura después de cada acción relevante.
4. Anotar en el momento: qué se esperaba, qué pasó, cuántos clics/pasos llevó, dudas que tendría un usuario nuevo.
5. Probar también casos borde: campos vacíos, valores negativos, decimales con coma vs punto, textos largos, doble clic en Guardar, cancelar a mitad de camino, stock en cero, ventana chica.

Qué observar:
- Errores funcionales (crash, pantalla en blanco, cálculo mal, dato no guardado).
- Feedback: ¿hay confirmación, mensajes de error claros, estados de carga?
- Consistencia: botones, nombres, ubicación de acciones, formatos de moneda y fecha (es-AR).
- Eficiencia: pasos innecesarios, falta de atajos de teclado, foco inicial mal ubicado.
- Accesibilidad básica: contraste, tamaño de texto y de objetivos de clic, navegación por teclado.

## 3. Severidad
| Nivel | Criterio |
|---|---|
| Crítico | Bloquea la tarea o pierde/corrompe datos |
| Alto | La tarea se completa con mucho esfuerzo o con riesgo de error |
| Medio | Fricción notable, confusión |
| Bajo | Detalle cosmético o de pulido |

## 4. Informe
Entregar como documento (artifact Docs) con:
- Resumen ejecutivo: 3–5 líneas, cantidad de hallazgos por severidad.
- Tabla de hallazgos: ID | Flujo | Paso | Esperado | Observado | Severidad | Recomendación.
- Métricas por flujo: completado sí/no, pasos, tiempo aproximado.
- Top 3 mejoras de mayor impacto.

Estilo: ${user_config.idioma}, conciso, tablas antes que prosa.