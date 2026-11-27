# Referencia de la spec de Bombadil (0.8.x)

Resumen del manual oficial (https://antithesishq.github.io/bombadil/). Ante una duda de tipos, la fuente es `node_modules/@antithesishq/bombadil` del repo.

## Imports

| Qué | De dónde |
|---|---|
| `always`, `eventually`, `next`, `now`, `not`, `Formula`, `ActionGenerator` | `@antithesishq/bombadil` |
| `extract`, `actions`, `weighted`, `registerCustomAction`, `getFingerprint`, tipos `State`, `Point`, `ActionTemplate` | `@antithesishq/bombadil/browser` |
| `isAction`, `branch`, `leaf`, `CharSet`, tipo `Range` | `@antithesishq/bombadil/actions` |
| Defaults de browser (todo) | `export * from "@antithesishq/bombadil/browser/defaults"` |
| Propiedades por defecto | `…/browser/defaults/properties`: `noHttpErrorCodes`, `noUncaughtExceptions`, `noUnhandledPromiseRejections`, `noConsoleErrors` |
| Acciones por defecto | `…/browser/defaults/actions`: `clicks`, `inputs`, `scroll`, `back`, `forward`, `reload`, `navigation`, `waitOnce` |
| Fugas de recursos | `…/browser/extras/resources`: `noResourceLeak` (tipos: ver "Fugas") |
| Terminal | `@antithesishq/bombadil/terminal` y `…/terminal/defaults` (`exitSuccess`, `noReplacementChars`, `typeBasicInput`) |

El runtime es limitado: paquetes que importan módulos de Node no funcionan. Se pueden importar datos: `import d from "./fixtures/d.json"`, `… with { type: "text" }`, `… with { type: "binary" }`.

## Acciones de browser

`"Back"`, `"Forward"`, `"Reload"`, `"Wait"`, `{ Click: { fingerprint, point } }`, `{ DoubleClick: { fingerprint, point } }`, `{ TypeText: { text: <StringGenerator> } }`, `{ PressKey: { code } }` (8 Backspace, 9 Tab, 13 Enter, 27 Esc), `{ ScrollUp|ScrollDown: { origin, distance } }`, `{ SetFileInputFiles: { selector, files } }`, `{ MouseDrag: { from, to, steps, delayMillis } }`, `{ SetViewport: { width, height } }`, y acciones custom.

`StringGenerator`: `"Email"`, `{ Text: [min, max] }`, `{ Regexp: "..." }` (sintaxis de regex de Rust), `{ CharSet: [...] }`.

Montos en formato es-AR: `{ TypeText: { text: { Regexp: "-?[0-9]{1,7}(,[0-9]{1,2})?" } } }`.

`Fingerprint` (para filtrar clics): `testId` (de `data-testid`, `data-test-id`, `data-cy`, `data-test`), `id`, `role`, `accessibleName`, `tag`, `href`, `nameAttr`, `placeholder`, `inputType`, `textContent`, `structuralPath`.

## Patrones de propiedades

**Invariante**
```typescript
const n = extract((s) => s.document.querySelectorAll(".notification").length);
export const maxCincoAvisos = always(() => n.current <= 5);
```

**Valor congelado al inicio (ventana)**: la thunk externa captura, la interna compara.
```typescript
export const cantidadConstante = now(() => {
  const inicial = n.current;
  return always(() => n.current === inicial);
});
```

**Garantía con plazo**
```typescript
export const errorDesaparece = always(
  now(() => error.current !== null).implies(
    eventually(() => error.current === null).within(5, "seconds"),
  ),
);
```

**Garantía con contexto**: lo ingresado aparece después en la confirmación.
```typescript
export const confirmaCliente = always(() => {
  const nombre = campoNombre.current?.trim() ?? "";
  return now(() => nombre !== "")
    .and(next(() => guardando.current))
    .implies(eventually(() => aviso.current?.includes(nombre) ?? false).within(5, "seconds"));
});
```

**Máquina de estados**: el valor solo se queda igual, sube 1 o baja 1.
```typescript
const igual = now(() => { const c = v.current; return next(() => v.current === c); });
const sube  = now(() => { const c = v.current; return next(() => v.current === c + 1); });
const baja  = now(() => { const c = v.current; return next(() => v.current === c - 1); });
export const contadorValido = always(igual.or(sube).or(baja));
```
Incluí siempre el caso "igual": hay transiciones donde no cambia nada.

**Fugas**
```typescript
import { noResourceLeak } from "@antithesishq/bombadil/browser/extras/resources";
export const sinFugaDom = noResourceLeak({ metric: "dom_nodes", growthLimit: 500, windowMillis: 1_000 });
```
Métricas: `js_heap_used`, `js_heap_total`, `dom_nodes`, `js_event_listeners`, `layout_objects`. El heap es ruidoso por el GC: preferí `dom_nodes` o `js_event_listeners`.

El paquete npm 0.8.0 no publica `./browser/extras/resources` en su `exports`: Bombadil lo resuelve al correr, pero `tsc` y el editor dan TS2307. Si chequeás tipos, sumá al `tsconfig.json` (ruta relativa a ese archivo):
```json
"paths": { "@antithesishq/bombadil/browser/extras/resources": ["./node_modules/@antithesishq/bombadil/dist/browser/extras/resources.d.ts"] }
```

## Patrones de acciones

**Generador propio, solo si es válido ahora**
```typescript
export const escanear = actions(() =>
  campoCodigo.current ? [{ TypeText: { text: { Regexp: "779[0-9]{10}" } } }, { PressKey: { code: 13 } }] : [],
);
```

**Habilitar según estado**
```typescript
export const clicsSinModal = clicks.when(() => !modalAbierto.current);
```

**Acción custom** (login, diálogos de varios pasos)
```typescript
const login = registerCustomAction("login", async (document, _window, usuario: string) => {
  const u = document.querySelector<HTMLInputElement>("[data-testid=usuario]");
  const b = document.querySelector<HTMLButtonElement>("[data-testid=ingresar]");
  if (!u || !b) throw new Error("Formulario de login no encontrado");
  u.focus(); u.value = usuario; u.dispatchEvent(new Event("input", { bubbles: true }));
  b.click();
});
export const acciones = actions(() => (enLogin.current ? [login("prueba")] : []));
```
No existe en el driver de terminal.

## Terminal

```typescript
import { extract } from "@antithesishq/bombadil/terminal";
export * from "@antithesishq/bombadil/terminal/defaults";
const ultimaFila = extract((s) => s.grid.rowText(s.grid.size.rows - 1));
```
Estado: `state.grid.rowText(i)`, `state.grid.size.rows`, cursor y `state.exitStatus` (`code`, `signal`). Acción: `{ TypeText: { Regexp: "help\n" } }`.

## Fuzz (experimental)

`bombadil browser fuzz` corre muchas pruebas cortas: `--parallelism N`, `--time-limit-fuzz 5m`, `--time-limit-run 30s`, `--swarm` (activa subconjuntos de acciones por corrida). `--output-path run.bin` escribe `run-0.bin`, `run-1.bin`, …
