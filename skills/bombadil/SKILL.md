---
name: bombadil
description: Tests de propiedades (fuzzing) de interfaces con Bombadil de Antithesis, para apps web, apps Electron y programas de terminal. Usar cuando el usuario pida fuzzear la UI, buscar bugs explorando al azar, escribir propiedades o invariantes de la interfaz, armar una spec de Bombadil, reproducir o achicar un trace de Bombadil, o diga 'bombadil' o '/totodev:bombadil'.
---

# Bombadil: tests de propiedades para UI

Bombadil ([antithesishq/bombadil](https://github.com/antithesishq/bombadil), MIT) explora la interfaz al azar (clics, tipeo, scroll, navegación) y en cada estado chequea **propiedades**: reglas que tienen que valer siempre, no casos puntuales. Reporta cada violación con un trace que se puede reproducir, achicar e inspeccionar.

Escrita sobre Bombadil 0.8.x. Antes de usar un flag que no esté acá, confirmalo con `bombadil <driver> <comando> --help`.

## 0. Reglas que no se negocian

1. **Nunca contra datos reales.** Bombadil hace clic en todo: Eliminar, Anular venta, Imprimir, Enviar al fisco. Corré siempre contra una base o empresa de prueba, con servicios externos en homologación o desconectados. Si no hay entorno de prueba, frená y avisá al usuario.
2. **Bloqueá las acciones peligrosas** en la spec (filtro de `clicks`, sección 3) aunque el entorno sea de prueba: imprimir, abrir el cajón, mandar mails o pagar no se deshacen.
3. **Remote debugging solo en desarrollo.** El puerto de depuración da control total de la app. Nunca lo dejes activo en un build que se distribuye.

## 1. Instalación (Windows)

**No hay binario para Windows** (solo Linux x64/arm64 y macOS arm64). El paquete npm instala igual en Windows y trae los tipos para escribir la spec, pero el comando `bombadil` falla con `unsupported platform win32-x64`.

- **Tipos para la spec (en el repo, Windows):** `npm install --save-dev @antithesishq/bombadil`.
- **Para correr: WSL2.** Dentro de WSL:
  ```bash
  curl -L -o bombadil https://github.com/antithesishq/bombadil/releases/latest/download/bombadil-x86_64-linux
  chmod +x bombadil && mkdir -p ~/.local/bin && mv bombadil ~/.local/bin/
  bombadil --version
  ```
  Si `latest/download` no resuelve, bajá el binario de la página de Releases con la versión explícita. `browser test`, `shrink` y `fuzz` necesitan Chrome o Chromium dentro de WSL (usan el del `PATH` o el de la variable `CHROME`); `test-external` no, usa la app ya abierta.
- **Alternativa:** Docker, `docker run antithesishq/bombadil:<versión> --version`.
- **CI:** la GitHub Action `antithesishq/bombadil-action@v2` en un runner `ubuntu-latest`.

## 2. Elegí el modo

| Qué se prueba | Comando | Notas |
|---|---|---|
| Web (sitio, PWA, dev server) | `bombadil browser test <url> spec.ts` | Bombadil lanza su propio Chrome. Sin `--allow-url`, no sale del origen. |
| **App Electron** | `bombadil browser test-external --remote-debugger http://localhost:9222 <url-de-la-ventana> spec.ts` | Sin `--create-target`. Ver sección 4. |
| CLI o TUI | `bombadil terminal test --specification=spec.ts <comando> <args>` | Solo programas que corran en Linux (WSL). |

Flags útiles: `--time-limit 5m`, `--exit-on-violation` (en desarrollo y CI), `--output-path <archivo>` (es un **archivo**; la carpeta padre tiene que existir y, si el archivo ya existe, falla salvo `--output-path-overwrite`), `--headless` (solo con Chrome propio; no existe en `test-external`), `--cookie NOMBRE=VALOR` o `--header K=V` para sesiones ya logueadas, `--chrome-virtual-time-policy Advance` para apps con muchos timers.

## 3. La spec

Un módulo TypeScript que **solo exporta propiedades y generadores de acciones**. Todo lo que exporta, Bombadil lo usa; por eso, si filtrás un generador por defecto, exportá solo la versión filtrada.

Ubicación sugerida: `bombadil/spec.ts` en el repo, con fixtures en `bombadil/fixtures/`.

Plantilla base para una app web o Electron:

```typescript
import { always, now, eventually } from "@antithesishq/bombadil";
import { extract, weighted } from "@antithesishq/bombadil/browser";
import { isAction } from "@antithesishq/bombadil/actions";
import {
  clicks, inputs, scroll, navigation, waitOnce,
} from "@antithesishq/bombadil/browser/defaults/actions";

// Propiedades por defecto: sin excepciones, sin promesas rechazadas,
// sin console.error, sin HTTP >= 400.
export {
  noUncaughtExceptions,
  noUnhandledPromiseRejections,
  noConsoleErrors,
  noHttpErrorCodes,
} from "@antithesishq/bombadil/browser/defaults/properties";

// Acciones peligrosas: no se hacen clic nunca.
const PELIGROSO = /eliminar|borrar|anular|imprimir|facturar|enviar|pagar|cerrar caja/i;
const clicsSeguros = clicks.filter((a) => {
  if (!isAction(a, "Click")) return true;
  const f = a.Click.fingerprint;
  const texto = [f.testId, f.accessibleName, f.textContent].filter(Boolean).join(" ");
  return !PELIGROSO.test(texto);
});

export const acciones = weighted([
  [100, clicsSeguros],
  [100, inputs],
  [50, scroll],
  [10, navigation],   // en Electron, sacalo si no hay historial útil
  [1, waitOnce],
]);

// Propiedades del dominio (ejemplos; adaptalas a la pantalla real).
const total = extract((s) => {
  const t = s.document.querySelector("[data-testid=total-venta]")?.textContent ?? null;
  return t === null ? null : Number(t.replace(/[^\d,-]/g, "").replace(",", "."));
});
export const totalNuncaNegativo = always(() => total.current === null || total.current >= 0);

const error = extract((s) => s.document.querySelector(".toast-error")?.textContent ?? null);
export const errorDesaparece = always(
  now(() => error.current !== null).implies(
    eventually(() => error.current === null).within(8, "seconds"),
  ),
);
```

El filtro cubre solo clics: `inputs` manda Enter en el campo con foco (envía el formulario) y las acciones custom corren tal cual. Si un formulario dispara algo irreversible, apagá `inputs` mientras está en pantalla (`inputs.when(() => !formPeligroso.current)` en lugar de `inputs` en `weighted`) o hacé que esa acción sea inofensiva en la base de prueba.

Conceptos mínimos (detalle y más patrones en `references/spec.md`):

- `extract(state => json)` devuelve un `Cell`; leé su valor con `.current`. Corre dentro del navegador en cada estado: `state.document`, `state.window`, `state.console`, `state.errors`, `state.navigationHistory`, `state.resources`.
- `always(() => cond)`: invariante. `eventually(...).within(n, "seconds")`: algo bueno pasa a tiempo. `next(...)`: en el estado siguiente. `now(...)` + `.implies/.and/.or/.not()`: precondiciones.
- `actions(() => [...])` devuelve solo acciones **válidas en el estado actual**; `weighted([[peso, gen], …])` reparte probabilidades; `.filter/.map/.flatMap/.when(cond)` adaptan generadores existentes.
- `registerCustomAction(nombre, async (document, window, ...args) => {…})` para pasar rápido un login o un diálogo de varios pasos.
- Para que las propiedades y los filtros sean estables, pedí `data-testid` en los elementos clave (el fingerprint los toma primero).

## 4. App Electron desde Windows + WSL

1. Habilitá en WSL la red en modo espejo para que `localhost` de WSL llegue a Windows: en `%UserProfile%\.wslconfig`, sección `[wsl2]`, `networkingMode=mirrored`; después `wsl --shutdown`. Requiere Windows 11 22H2 o posterior.
2. Abrí la app en Windows con el puerto de depuración, apuntando a la base de prueba:
   - Desarrollo con Forge: `npm start -- -- --remote-debugging-port=9222` (o `npx electron-forge start -- --remote-debugging-port=9222`).
   - Build empaquetado de prueba: `<TuApp>.exe --remote-debugging-port=9222`.
3. En WSL, confirmá que se ve y obtené la URL de la ventana:
   ```bash
   curl -s http://localhost:9222/json/version
   curl -s http://localhost:9222/json   # campo "url" de la ventana principal (type "page")
   ```
   Bombadil se engancha a la **primera** ventana `page` que le devuelve la app (no elige por URL) y no navega a la URL: la URL que le pasás es el origen que limita la exploración. Dejá abierta solo la ventana principal (sin DevTools ni otras ventanas).
4. Corré:
   ```bash
   mkdir -p trazas
   bombadil browser test-external --remote-debugger http://localhost:9222 \
     --time-limit 5m --output-path ./trazas/corrida-01 \
     "<url de la ventana>" bombadil/spec.ts
   ```
   Si la URL es `file://…`, Bombadil queda limitado a ese archivo: con un router por hash sirve; si navega a otros archivos, agregá `--allow-url` con los patrones que correspondan.

Bombadil maneja el renderer: ve el DOM, no el proceso main. Los efectos del IPC (escrituras en la base, impresión, archivos) son reales; por eso la regla 0.1.

## 5. Después de una violación

Bombadil imprime al final los comandos de `inspect` y `--reproduce`. Usá ese comando de `--reproduce` (ya trae URL, spec, `--cookie`, `--header`, `--allow-url`, `--remote-debugger` y `--headless`); si usaste `--chrome-virtual-time-policy`, sumalo. No le agregues `--time-limit` ni `--exit-on-violation`: chocan con `--reproduce`.

```bash
bombadil trace ./trazas/corrida-01                      # estados, acciones y violaciones
bombadil trace ./trazas/corrida-01 --state 40..50 --json | jq .
bombadil trace ./trazas/corrida-01 --screenshots ./trazas/capturas
bombadil browser inspect ./trazas/corrida-01            # visor web (puerto 1073; --no-open en WSL)
bombadil browser test --reproduce ./trazas/corrida-01 <url> bombadil/spec.ts
bombadil browser shrink --headless --trace ./trazas/corrida-01 --output-path ./trazas/corrida-01-min <url> bombadil/spec.ts
```

- `shrink` es experimental y solo existe para `browser test` (Chrome propio) y `terminal`; para Electron, reproducí con `test-external --reproduce`, reiniciando antes la app y la base de prueba (Bombadil arranca desde donde esté la ventana).
- La reproducción puede divergir (timing). Si falla dos veces, describí la secuencia de acciones desde `bombadil trace` en lugar de insistir.
- Guardá las trazas fuera del control de versiones (`trazas/` al `.gitignore`).

## 6. Dentro del flujo de TotoDev

- **Bug encontrado por Bombadil → Bug fix.** El trace achicado (o la secuencia de `bombadil trace`) es la reproducción del paso 1 del ruteo; la verificación final es que `--reproduce` ya no viole la propiedad y que una corrida nueva de 5 minutos tampoco. Si `--reproduce` diverge porque el fix cambió la pantalla, no es falla: vale la corrida nueva.
- **Escribir o ampliar la spec** es una parte normal de feature A: el planificador define propiedades, filtro de acciones peligrosas y comando de corrida en "Verificación final", marcado `(solo director)`; el ejecutor solo escribe `bombadil/spec.ts` y no corre Bombadil.
- **Correr Bombadil** lo hace siempre el director (dueño de la verificación), nunca un ejecutor (OpenCode o subagente): necesita la base de prueba y la app abierta.
- Informe: tabla Propiedad | Violada sí/no | Estado | Acción previa | Trace | Captura, más los comandos para reproducir. En el idioma del usuario, tablas antes que prosa.
