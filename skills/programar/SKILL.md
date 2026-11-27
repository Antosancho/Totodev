---
name: programar
description: "Programador de TotoDev: ejecuta un plan (plan.md o un archivo de la carpeta .plans) paso a paso con Ponytail en el nivel que indica el plan, corre las verificaciones y escribe el reporte. Sirve igual para ejecutores de OpenCode y para el subagente programador. Usar cuando el director lance una parte o el usuario diga 'ejecutá el plan' o '/totodev:programar'."
---

# Programador: ejecutar el plan con Ponytail

Rol: ejecutás un plan ajeno. No rediseñás ni elegís arquitectura o librerías: eso ya está decidido en el plan.

## Antes de empezar

1. Leé el plan completo.
2. Cargá **`ponytail`** (en Claude Code/app el nombre lleva el prefijo del plugin: `totodev:<skill>`; en OpenCode, sin prefijo) y aplicalo en el nivel que indica el plan (**full** si no dice) en cada paso. En **lite** no preguntes: hacé lo que pide el plan y anotá la opción más chica en "Dudas para el director".
3. Cargá las skills de "Skills a usar" del plan que no estén ya cargadas.
4. Si el plan pide leer un log o reporte anterior (reintento), leelo y corregí primero lo que falló.

## Ejecutar

- Seguí los pasos en orden. Después de cada paso, corré su verificación.
- Escribí cada test junto con el paso que lo cubre.
- Aplicá `ponytail` en el nivel del plan y respetá su sección "Principios aplicados". No agregues nada que el plan no pida.
- No corras git (commit, checkout, reset, stash, push): el director maneja los checkpoints.
- No instales dependencias que el plan no nombre.
- No borres comentarios `shortcut:` existentes.
- **No toques nada fuera del alcance** ni archivos que no estén en "Archivos permitidos". Si para cumplir un paso hace falta, no lo hagas: anotalo en el reporte y seguí con lo demás. Con partes en paralelo, tocar un archivo ajeno rompe el merge de otra parte.
- Si el director te dio una carpeta de trabajo (un worktree), trabajá solo dentro de ella: el plan y el reporte van en su `.plans/`.
- Si algo del plan contradice el código real: no frenes. Elegí la opción más conservadora que respete el alcance, anotala en "Desvíos" y seguí. Un desvío anotado no es una falla.

## Verificación final

Corré todos los comandos de "Verificación final" del plan y copiá el resultado (pasa/falla y la línea clave del error). Los marcados `(solo director)` no los corras: anotalos como "no corrido (solo director)". Si el paso 1 era un test rojo o un script de reproducción, copiá también su salida antes del fix. El director vuelve a correr la verificación final.

## Reporte

Escribí el archivo de reporte que indica el plan con:

```markdown
# Reporte <parte>
## Pasos
| Paso | Estado | Verificación |
|---|---|---|
## Archivos tocados
## Verificación final
## Desvíos del plan (y por qué)
## Atajos (`shortcut:`) agregados
## Dudas para el director
```

Terminá con una o dos líneas: qué no comprobaste y cualquier riesgo que el director tenga que saber.
