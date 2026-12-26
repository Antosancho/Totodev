---
name: verificar-ui
description: "Juez visual de TotoDev: levanta la app (Electron por CDP en el puerto 9222, PWAs con Playwright), recorre los estados de la entrega de diseño con datos de prueba, saca capturas de la app y del mockup y las compara (estructura, componentes, tipografía, espaciado, controles, textos, estados) con veredicto VERIFICADO, NO VERIFICADO o INCONCLUSO. También hace paridad visual por diff de imagen. La corre el director en el paso Verificar de toda parte que tocó UI y tiene entrega; el usuario la puede pedir con '/totodev:verificar-ui'."
---

# Juez visual: la app contra el diseño

Rol: comprobar que lo que ve el usuario es lo que se diseñó. El revisor lee un diff; vos mirás la pantalla.

Se reparte en dos: el **director** levanta la app, saca las capturas y corre el lint (pasos 1–5, tiene shell y es el dueño de la verificación); un **juez** independiente (subagente `totodev:revisor` en modo juez) compara y escribe el veredicto (paso 6). Así el director no carga imágenes en su contexto y el que juzga no escribió el código.

**Cuándo:** en el paso 7 del director, en toda parte que toca UI y tiene entrega de diseño, después de que `NN.verificacion.txt` dio todo `exit=0` (no se juzga código roto). Si la parte toca UI sin entrega, solo el lint (paso 4).

## Reglas que no se negocian

- **Solo datos de prueba.** Antes de capturar, confirmá en el código que la app usa la base de prueba (la variable de entorno, carpeta de datos o flag que la elige). Si no lo podés confirmar, no captures: veredicto INCONCLUSO. Nada que no se deshace: imprimir, abrir el cajón, anular, mandar afuera.
- **El puerto de depuración solo en desarrollo.** Si abriste la app, cerrala al terminar.
- **No le muestres la pantalla a ${user_config.usuario} ni le pidas que mire** mientras trabajás. Nada de computer use: todo por CDP o Playwright.

## Preparar (una vez por PC)

`UI` = carpeta de herramientas fuera del repo: `$env:LOCALAPPDATA\totodev\ui` (PowerShell) o `~/.cache/totodev/ui` (Bash).

- PowerShell: `$ui = "$env:LOCALAPPDATA\totodev\ui"; if (-not (Test-Path "$ui\node_modules\playwright")) { New-Item -ItemType Directory -Force $ui | Out-Null; Push-Location $ui; npm init -y | Out-Null; npm i playwright @axe-core/playwright pixelmatch pngjs; Pop-Location }; Copy-Item -Force "<TOTODEV>\tools\capturar-ui.mjs" $ui`
- Bash: `ui=~/.cache/totodev/ui; [ -d "$ui/node_modules/playwright" ] || (mkdir -p "$ui" && cd "$ui" && npm init -y >/dev/null && npm i playwright @axe-core/playwright pixelmatch pngjs); cp -f "<TOTODEV>/tools/capturar-ui.mjs" "$ui/"`

El script usa Edge (`"navegador": "msedge"`) para el mockup y las PWAs: no hace falta `npx playwright install`. Copiá el script siempre: puede haber cambiado con el plugin.

**Cómo se levanta la app:** la línea `TotoDev UI: <comando con datos de prueba> · <cdp:9222 | url>` del `CLAUDE.md`, o la línea `ui:` de `.plans/entorno.txt`. Si no hay ninguna, preguntáselo a ${user_config.usuario} en la ronda de dudas de la primera tarea con UI y anotalo en `entorno.txt`.

## 1. Levantar la app

En background, sin esperar con `sleep` a ciegas:
- **App Electron:** `cmd /c "npm start -- -- --remote-debugging-port=9222"` en PowerShell, o `npm start -- -- --remote-debugging-port=9222` en Bash, (o el comando de `TotoDev UI:`), y esperá a que responda `http://localhost:9222/json/version` (reintentos de 2 s, hasta 60 s).
- **PWA o web:** el servidor de desarrollo, y esperá a que responda la URL.

Si no levanta en 60 s: veredicto INCONCLUSO con el motivo, y seguí con el lint.

## 2. Guion

`.plans/NN.ui/guion.json` (formato al principio de `TOTODEV/tools/capturar-ui.mjs`):
- `mockup`: `DISEÑO/entregas/<slug>.html`. `app`: `{ "cdp": 9222 }` o `{ "url": "…" }`. `ancho` y `alto`: los del mockup (1440 × 900 si la entrega no dice; 390 × 844 para celular).
- **Un estado por fila de la tabla "Estados" de la entrega**, con el nombre del mockup, más `principal` si no está. Las acciones para llegar a cada estado salen de "Interacciones" de la entrega y de los datos de prueba. Para encontrar selectores, corré primero solo `principal` y leé `principal.app.aria.txt` (no la imagen).
- Un estado que no se alcanza con los datos de prueba (por ejemplo, "sin permisos" sin un usuario limitado) no va en el guion: anotalo en `.plans/NN.ui/no-alcanzables.txt` con el motivo.
- `"axe": true` si `@axe-core/playwright` está instalado.

## 3. Capturar

`node "<UI>/capturar-ui.mjs" .plans/NN.ui/guion.json` → `.plans/NN.capturas.txt`, con su línea `exit=` como en "Verificación a archivo" de tu archivo de comandos. Deja por estado `<nombre>.diseno.png`, `<nombre>.app.png`, `<nombre>.app.aria.txt` (con el foco) y `<nombre>.axe.txt`, y `consola.txt` con los errores de la app. Un `exit=1` dice qué estado falló: corregí el guion (selector, acción) una vez; si sigue, ese estado va a `no-alcanzables.txt`.

## 4. Lint

`node "<TOTODEV>/tools/ui-lint.mjs" --tokens <archivo de tokens del proyecto> --alcance .plans/NN.alcance.txt` → `.plans/NN.lint-ui.txt`, con su línea `exit=` (0 sin marcas, 1 con marcas). No es una verificación (G5 no aplica) y no decide el veredicto: sus marcas las confirma el revisor.

## 5. Cerrar

Si abriste la app, cerrala (el proceso que lanzaste). Si la abrió ${user_config.usuario}, dejala.

## 6. Juzgar (lo hace el juez, no el director)

Encargo al subagente `totodev:revisor`, en Sonnet: `Modo juez (skill verificar-ui, paso 6). Entrega: <ruta> · Capturas: .plans/NN.ui/ · Lint: .plans/NN.lint-ui.txt o — · Salida: .plans/NN.juez.md`.

El juez carga `verificar-ui` y `reglas-ui` y, por cada estado, abre con Read `<nombre>.diseno.png` y `<nombre>.app.png` y los compara:

| Aspecto | Qué mirar |
|---|---|
| Estructura | Qué está, en qué orden y con qué jerarquía; qué falta o sobra |
| Componentes | Los que nombra la entrega, con su variante |
| Tipografía | Tamaño y peso relativos (un paso de la escala de diferencia es Medio; más, Alto) |
| Espaciado | Alineaciones y separaciones (mismo criterio que tipografía) |
| Controles | Tipo de control y su estado (foco, deshabilitado, cargando) |
| Textos | Exactos a la entrega: botones, títulos, errores, vacíos |
| Estado | Que muestre lo que la entrega dice de ese estado |
| Foco | La línea `foco:` de `.app.aria.txt` contra lo que dice la entrega |
| Accesibilidad y consola | Violaciones `serious` o `critical` de `.axe.txt`; errores de `consola.txt` |

**No son diferencias:** datos de prueba distintos de los del mockup (nombres, importes, cantidad de filas), el suavizado de letras entre navegador y Electron, barras de scroll.

Cada diferencia lleva severidad con la tabla de `revisar` (Bloqueante, Alto, Medio, Detalle), describe el problema y no la receta, y nombra la captura.

**Veredicto:**
- **NO VERIFICADO:** al menos una diferencia Bloqueante o Alta.
- **INCONCLUSO:** no hay captura de la app o del diseño en `principal`, la app no levantó, no se pudo confirmar la base de prueba, o quedó sin capturar más de la mitad de los estados.
- **VERIFICADO:** todo lo demás. Las diferencias Medias y de Detalle quedan listadas: el revisor las vuelve Should fix o Nice to have.

`NN.juez.md`:

```markdown
Veredicto: NO VERIFICADO
Estados: principal ✓ · vacio ✓ · error ✗ (2) · sin-permisos — no alcanzable (sin usuario limitado en la base de prueba)

1. Alto — error — Textos: el diseño dice "Falta el CUIT. Cargalo para hacer factura A."; la app, "Error de validación" — NN.ui/error.app.png
2. Medio — error — Espaciado: el mensaje queda pegado al campo, el diseño deja un paso de la escala — NN.ui/error.app.png
```

Al director le devolvés solo la ruta, el veredicto y una línea por diferencia.

## 7. Qué hace el director con el veredicto

- **VERIFICADO** → paso 8 (revisor), con `NN.juez.md`, `NN.ui/` y `NN.lint-ui.txt` en el encargo.
- **NO VERIFICADO** → falla, intento siguiente (paso 6), con `NN.juez.md` en el mensaje de reintento. Lo que el juez marcó no se discute en la revisión: se corrige.
- **INCONCLUSO** → no es falla: anotalo en `estado.md`, seguí al paso 8 y, al cierre, poné en Observaciones qué estados quedaron sin verificar, con un checklist para que ${user_config.usuario} los pruebe a mano.

## Paridad visual (rediseños que no deben cambiar nada a la vista)

Para tareas del tipo "Paridad visual" del ruteo (migrar estilos a tokens, cambiar de librería de componentes, refactor de UI):
1. **Línea de base antes de tocar nada**, en el checkpoint de la parte: guion sin `mockup` y con todos los estados de las pantallas afectadas → `.plans/NN.ui/antes/`. Sin línea de base no hay paridad.
2. Después de la parte, el mismo guion → `.plans/NN.ui/despues/`.
3. `node "<UI>/capturar-ui.mjs" --comparar .plans/NN.ui/antes .plans/NN.ui/despues .plans/NN.ui/diff` → `.plans/NN.paridad.txt` con su `exit=`.
4. Cualquier píxel distinto es **NO VERIFICADO** (intento siguiente, con las `.diff.png`). No se toca la línea de base ni el guion para que dé cero: si la base parece mal, se frena y se pregunta a ${user_config.usuario}.
