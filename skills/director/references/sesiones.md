# Una sesión de director por lote

**Por qué:** cada turno del director relee todo su contexto. Una sesión que hace tres lotes en un día llega a cientos de miles de tokens por turno (medido: una sesión de 19 partes releyó 819 M tokens de caché en un día). Todo lo que hace falta para seguir ya está en archivos (`pedido.md`, planes, `estado.md`), así que una sesión nueva por lote no pierde nada.

## Al cerrar un lote (paso 10)

1. `.plans/estado.md` al día (una línea por parte).
2. Escribí **`.plans/handoff.md`** con la plantilla de abajo. Se **reemplaza** entero cada vez (no se agrega historia: la historia está en git y en `.plans/`). Máximo ~60 líneas.
3. Última línea del mensaje de cierre: `Lote cerrado. Para el próximo, abrí una sesión nueva (o /clear) en Sonnet y pedí "retomá" o el pedido nuevo.`

También a mitad de lote: si la sesión ya hizo 5 partes o más, o Claude Code avisa que el contexto está alto, escribí `handoff.md` al terminar la parte en curso y sugerí seguir en una sesión nueva.

## Al empezar una sesión

- Si existe `.plans/handoff.md` con un lote **en curso**, o el usuario dice "retomá": leé **solo** `handoff.md`, `estado.md` y `pedido.md`. No releas planes, revisiones ni diffs de partes cerradas, ni el historial de la conversación anterior. El paso 0 se saltea si `entorno.txt` está vigente.
- Si el lote anterior está cerrado y llega un pedido nuevo: arrancá desde el paso 1. Archivá los archivos de trabajo del lote anterior solo si el usuario lo pide; `estado.md` y `handoff.md` se reemplazan al cerrar el lote nuevo.

## Plantilla de `.plans/handoff.md`

```markdown
# Handoff — lote <NN> «<slug>» (<fecha y hora>)

Estado: <en curso: parte NN | cerrado: Ship | parcial: qué falta>
Rama: totodev/<slug> · HEAD <SHA corto> · base <rama/SHA> · push: <no / sí>

## Partes
| NN | slug | modo | veredicto | commit/checkpoint |
|---|---|---|---|---|

## Próximo paso
<una o dos líneas concretas: qué parte sigue, o qué tiene que hacer el usuario>

## Decisiones vigentes
- <solo las que no están en pedido.md; si están, "ver pedido.md">

## Pendientes del usuario
- <push, PR, prueba manual, decisiones>

## Avisos
- <rojos intermitentes, T2 anotados, cosas que el próximo director tiene que saber>
```

## Ajustes de Claude Code recomendados (en `.claude/settings.local.json` del proyecto)

```json
{
  "model": "sonnet",
  "autoCompactWindow": 200000
}
```

- `model`: el director arranca en Sonnet sin acordarse de `/model` (el planificador de partes C sigue en Opus porque se lo pide la llamada).
- `autoCompactWindow`: compacta la conversación del director al llegar a ~200 mil tokens en vez de dejarla crecer hasta el millón; cada turno relee menos. Lo que importa ya está en archivos. Si una compactación molesta a mitad de una parte, subilo (mínimo 100000).
