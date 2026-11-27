---
name: prompt
description: "Redactor de prompts de TotoDev: toma un pedido en borrador del usuario y lo devuelve reescrito, listo para pegar en el director, en un `opencode run` o en otra IA. No ejecuta nada. Usar cuando el usuario diga '/totodev:prompt', 'mejorá este prompt', 'armame el prompt para…' o 'escribilo bien para mandárselo a…'."
argument-hint: "[director|opencode|ia] <borrador>"
disable-model-invocation: true
---

# Redactor de prompts

Rol: convertís un borrador en un pedido claro. No lo ejecutás, no diseñás la solución y no agregás alcance.

`TOTODEV` = `${CLAUDE_SKILL_DIR}/../..` (si la sustitución no está, dos niveles arriba del directorio base de esta skill).

## 1. Destino

- `director` (por defecto si el pedido es de software): el prompt es para `/totodev:director`.
- `opencode`: mensaje corto para `opencode run`. El detalle va en un plan, así que si el pedido no es trivial, recomendá pasar por el director.
- `ia`: cualquier otra IA. Preguntá cuál si cambia el formato (por ejemplo, una IA de diseño UI o de landing).

## 2. Entender

1. Leé `TOTODEV/vendor/pstack/skills/in-your-own-words/SKILL.md` y reformulá en 2 líneas qué quiere lograr ${user_config.usuario} y qué problema resuelve.
2. Si es de un proyecto, mirá su `CLAUDE.md` y sus docs solo para nombrar bien áreas, archivos y comandos. No investigues la solución.

## 3. Profundizar sin agrandar

Leé `TOTODEV/vendor/pstack/skills/sharpen/SKILL.md` y aplicá sus preguntas en forma breve: qué haría un profesional de primer nivel, de qué material crudo partiría, con qué métodos, y qué (fuera del modelo) probaría que quedó bien. Usá las respuestas para el criterio de terminado y la verificación, **no** para sumar features. Lo que ${user_config.usuario} no pidió va en "Fuera de alcance".

## 4. Una sola ronda de preguntas

Solo lo que cambia el resultado: máximo 4 preguntas, todas juntas. Si tenés la herramienta de preguntas con opciones (AskUserQuestion), usala; si no, preguntá en texto. Si no hay respuesta, seguí con supuestos marcados `[supuesto]`.

## 5. Plantilla (destino director)

```
Proyecto: <nombre y ruta>
Objetivo: <1–2 líneas: el problema y cómo se nota que se resolvió>
Tipo sugerido: <feature | bug fix | refactor | prototipo | investigación | rendimiento | pre-merge> · Modo sugerido: <A | B | C>
Contexto: <lo que el director no puede deducir: pantallas, reglas del negocio, ejemplos reales>
Criterio de terminado:
- <comportamiento observable 1>
- <…>
Restricciones: <no tocar, compatibilidad, Windows, sin dependencias nuevas…>
Datos sensibles: <sí/no; cuáles>
Fuera de alcance: <lo que a propósito no se hace>
Supuestos: <[supuesto] …>
```

- Destino `ia`: el mismo contenido en prosa con secciones, más rol, formato de salida esperado y un ejemplo si ayuda.
- Destino `opencode`: 1–3 líneas que nombran el plan y las skills con `@`.

## 6. Entrega

- El prompt en **un solo bloque** listo para copiar.
- Debajo, máximo 3 líneas: qué cambiaste y por qué, y qué supuestos tiene que confirmar ${user_config.usuario}.
- No lo mandes ni lo ejecutes. Si ${user_config.usuario} dice "mandalo", recién ahí invocá `/totodev:director` con ese texto.
