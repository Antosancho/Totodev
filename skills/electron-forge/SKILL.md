---
name: electron-forge
description: Implementar, migrar, configurar y depurar Electron Forge (v8, con notas v7) en apps Electron + React + TypeScript. Usar siempre que la tarea toque forge.config.*, @electron-forge/*, el plugin de Vite o Webpack de Forge, empaquetado (package/make/release), makers (Squirrel, DMG, ZIP, deb, rpm, MSIX, WiX), publishers (GitHub, S3), firma de código y notarización, fuses, auto-update, o cuando una app Electron no arranca/empaqueta bien (pantalla en blanco, preload que no carga, módulos faltantes en producción).
---

# Electron Forge — skill de implementación

> **Estado en TotoDev v0.3:** los archivos `references/*.md`, `scripts/verify-forge-setup.mjs` y `assets/templates/` que se mencionan abajo **todavía no existen**. Usá solo este archivo y la documentación oficial (https://www.electronforge.io). Los pasos que exigen ese script se reemplazan por `npm run package` (o `make`) y revisar que la app arranque. Esta skill la carga solo el planificador, no los ejecutores.

Forge es el pipeline oficial para **empaquetar, generar instaladores y publicar** apps Electron. No es un framework de runtime: tu app sigue siendo Electron puro (main + preload + renderer). Forge orquesta `@electron/packager`, `@electron/rebuild`, bundlers (Vite/Webpack) y makers/publishers.

## 0. Antes de tocar nada: detectá la versión

```bash
node -v                                   # v8 exige >= 22.13 (docs recomiendan 22.17+)
npm ls @electron-forge/cli electron vite  # versiones instaladas
ls forge.config.* 2>/dev/null; node -e "console.log(require('./package.json').main)"
```

- **v8 (actual, sep-2026)** → seguí esta skill tal cual.
- **v7.x** → leé `references/v7-vs-v8.md` antes de escribir config o comandos. El sitio electronforge.io todavía documenta v7; **no copies sus ejemplos a ciegas en un proyecto v8**.
- Todos los paquetes `@electron-forge/*` deben tener **la misma versión exacta**. Mezclar versiones es la causa #1 de errores raros.
- Trampas v8 que la doc todavía muestra mal: `PublisherGithub` → **`PublisherGitHub`**; `keyResolver` de S3 recibe **un objeto**; `plugin-electronegativity` **ya no existe**; `--template=vite-typescript` → `--template=vite --typescript`; `electron-forge import` → `npx create-electron-app@latest import`.

Corré `node scripts/verify-forge-setup.mjs <dir-del-proyecto>` para un diagnóstico estático automático (ver §7).

## 1. Modelo mental

```
src/main.ts ──(Vite build lib, CJS)──► .vite/build/main.cjs      ◄─ package.json "main"
src/preload.ts ─(Vite build, CJS)────► .vite/build/preload.cjs   ◄─ webPreferences.preload
index.html + src/renderer/main.tsx ─(Vite)► .vite/renderer/<name>/ ◄─ loadFile en prod / dev server en dev

electron-forge start   → dev server renderer + build main/preload + lanza Electron
electron-forge package → build prod + @electron/packager → out/<app>-<plat>-<arch>/
electron-forge make    → package + makers                → out/make/  (+ out/make-results/)
electron-forge release → package + make + publishers     → GitHub/S3/...
```

Los pasos son **en cascada**: `release` corre `package` y `make`. Por defecto sólo se construye para el SO/arch del host; cross-compilar tiene muchas trampas → usar CI con runners por SO.

## 2. Flujo de decisión

| Situación | Camino |
|---|---|
| App nueva | `npx create-electron-app@latest mi-app --template=vite --typescript` y luego agregar React (`references/react-vite.md`) |
| App existente Electron + React + TS (caso típico de esta skill) | **`references/migrate-existing-app.md`** — migración manual guiada al plugin de Vite. Es el camino recomendado: el `import` automático no configura bundler |
| App existente que ya usa Webpack y no se quiere cambiar | `references/webpack-plugin.md` |
| Sólo falta empaquetar/instalar/publicar | `references/config-reference.md` + `references/makers-publishers.md` |
| Firma, notarización, fuses, seguridad | `references/signing-security.md` |
| CI/CD y releases | `references/ci-release.md` |
| Algo no funciona | `references/troubleshooting.md` |

**Vite vs Webpack**: preferí **Vite** para React+TS (plantilla por defecto, HMR rápido, config mínima). Webpack sólo si el proyecto ya depende de loaders/plugins de Webpack.

## 3. Reglas de oro (no negociables)

1. **`package.json#main` apunta al output del bundler**, nunca al `.ts`: Vite → `.vite/build/main.cjs`; Webpack → `.webpack/main/index.cjs` (v8). El plugin de Vite tira error si `main` no contiene `.vite/`.
2. **Preload con extensión `.cjs`** en v8: `path.join(__dirname, 'preload.cjs')`. Si queda `preload.js`, la ventana carga pero `window.api` es `undefined`.
3. **Nunca hardcodear URLs/rutas del renderer.** Usar las globals mágicas: Vite → `MAIN_WINDOW_VITE_DEV_SERVER_URL` / `MAIN_WINDOW_VITE_NAME`; Webpack → `MAIN_WINDOW_WEBPACK_ENTRY` / `MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY`. El prefijo sale del `name` del renderer en MAYÚSCULAS con `-`→`_`.
4. **El plugin de Vite empaqueta SOLO la carpeta `.vite/`** (setea `packagerConfig.ignore` internamente; no lo pises). Consecuencia: `node_modules` **no va al paquete**. Todo lo que el main/preload importa debe quedar **bundleado**. Los módulos nativos o marcados `external` necesitan tratamiento especial (`references/vite-plugin.md` §Dependencias).
5. **`electron` va en `devDependencies`** (Forge lo exige para resolver la versión). Con Vite todo se bundlea: `dependencies` queda reservado para *runtime externals* (nativos); React y demás libs bundleadas pueden ir en `devDependencies`. Si hay externals, **deben** ir ahí, porque el pruner de Packager copia todas las `dependencies` al paquete.
6. **`node_modules` real en disco**: Yarn ≥2 → `nodeLinker: node-modules`; pnpm → `node-linker=hoisted` en `.npmrc`. PnP/symlinks rompen el empaquetado.
7. **Seguridad por defecto**: `contextIsolation: true`, `sandbox: true` (default), `nodeIntegration: false`. El renderer habla con main **sólo** vía `contextBridge` + IPC tipado. Nunca exponer `ipcRenderer` crudo. Ver `assets/templates/src/preload.ts`.
8. **Routing**: en producción el renderer se carga por `file://` → usar `HashRouter`/`MemoryRouter` (o `createHashRouter`), **no** `BrowserRouter`.
9. **Assets del renderer con rutas relativas**: Forge fija `base: './'` en Vite. No sobrescribir con `'/'`. En JSX: `` `${import.meta.env.BASE_URL}logo.png` `` o `import logo from './logo.png'`; nunca `/logo.png`.
10. **Squirrel.Windows**: `if (started) app.quit()` con `electron-squirrel-startup` lo **primero** del main (antes de `whenReady`).
11. **Secretos sólo por variables de entorno** (`process.env.*` en `forge.config.mts`): certificados, Apple ID, `GITHUB_TOKEN`. Nunca en el repo.
12. **Fuses** activados en el template (RunAsNode off, OnlyLoadAppFromAsar on, etc.) requieren `asar: true`. No los desactives sin motivo.

## 4. Archivos canónicos (v8 + Vite + React + TS)

Plantillas listas para copiar en `assets/templates/`:

| Archivo | Para qué |
|---|---|
| `forge.config.mts` | Config completa: Vite, makers por SO, fuses, firma condicional por env, `RUNTIME_EXTERNALS` para nativos, publisher opcional |
| `vite.main.config.mts`, `vite.preload.config.mts`, `vite.renderer.config.mts` | Configs Vite (renderer con `@vitejs/plugin-react`) |
| `src/main.ts` | Ventana segura, globals mágicas, squirrel, handlers IPC con validación de sender, navegación restringida |
| `src/preload.ts` | `contextBridge` con API mínima y tipada |
| `src/shared/ipc.ts` | Contrato de canales IPC compartido (single source of truth) |
| `src/renderer/main.tsx`, `index.html` | Entrada React 18/19 con CSP |
| `src/declarations.d.ts`, `src/renderer/global.d.ts` | Tipos de globals Forge + `window.api` |
| `tsconfig.json` | `module: preserve`, `moduleResolution: bundler`, `jsx: react-jsx` |
| `package.json.fragment.json` | `main`, scripts y devDependencies a fusionar |

Al copiar: reemplazar `{{APP_NAME}}` y `{{APP_ID}}` (reverse-DNS, ej. `com.empresa.app`). `author` y `description` del package.json son obligatorios para Squirrel.

Estas plantillas se validaron de punta a punta (oct-2026, Forge 8.0.1 + Electron 45 + Vite 8 + React 19 + TS 6): `tsc`, `start` con HMR, `package`, ejecución del binario empaquetado (UI, `window.api`, rechazo de IPC inválido, sandbox sin `require`/`process`, CSP de prod), `make` (deb), fuses aplicados y módulo nativo (`better-sqlite3`) cargando desde el paquete.

## 5. Scripts npm estándar (v8)

```json
"scripts": {
  "start": "electron-forge start",
  "package": "electron-forge package",
  "make": "electron-forge make",
  "release": "electron-forge release",
  "typecheck": "tsc --noEmit"
}
```

- Pasar flags: `npm run make -- --arch=arm64,x64` · `npm run make -- --targets=@electron-forge/maker-zip`
- Hacer make sin re-empaquetar: `--from-package`. Publicar lo ya construido: `release --from-make`.
- En `start`: TUI con pestañas, `r` reinicia la app (o `rs`+Enter si no es TTY / `CI=1`). Debug del main: `npm start -- --inspect-electron` y abrir `chrome://inspect`.
- **El plugin de Vite NO hace type-check**: correr `tsc --noEmit` en CI/pre-commit.

## 6. Procedimiento de trabajo para la AI

1. **Relevar** (sin modificar): versión de Node/Forge/Electron, gestor de paquetes, estructura `src/`, cómo se crea hoy la `BrowserWindow`, si hay preload, cómo se carga el renderer, bundler actual, dependencias nativas (`*.node`, `better-sqlite3`, `serialport`, `sharp`...), router de React.
2. **Planificar** y explicar al usuario los cambios de archivos antes de aplicarlos si la migración toca más de 3 archivos existentes.
3. **Instalar** dependencias con la misma versión de Forge para todos los `@electron-forge/*`.
4. **Escribir** config a partir de `assets/templates/`, adaptando rutas reales del proyecto (no inventar rutas).
5. **Verificar** en este orden, sin saltear: `node scripts/verify-forge-setup.mjs .` → `npx tsc --noEmit` → `npm start` (la ventana carga, `window.api` existe, HMR funciona) → `npm run package` → **abrir el binario empaquetado** de `out/` (muchos errores sólo aparecen ahí) → `npm run make`.
6. **Reportar** qué se cambió, qué quedó pendiente (firma, publisher, íconos) y qué variables de entorno hay que definir.

## 7. Verificador automático

`scripts/verify-forge-setup.mjs` revisa estáticamente un proyecto y reporta errores/advertencias: versión de Node, alineación de versiones `@electron-forge/*`, `electron` en devDependencies, existencia de `forge.config.*`, `main` coherente con el plugin, preload `.cjs`, uso de globals mágicas vs URLs hardcodeadas, `BrowserRouter`, `nodeIntegration: true`, `contextIsolation: false`, linker de Yarn/pnpm, `electron-squirrel-startup` cuando hay maker-squirrel, `.gitignore` de `out/` y `.vite/`. Sin dependencias; Node ≥18.

```bash
node <ruta-skill>/scripts/verify-forge-setup.mjs /ruta/al/proyecto
```

Código de salida 1 si hay errores. Tratá cada `ERROR` antes de dar la tarea por terminada.

## 8. Referencias

- `references/migrate-existing-app.md` — migración paso a paso de una app Electron+React+TS existente
- `references/vite-plugin.md` — plugin de Vite a fondo (múltiples ventanas, dependencias/nativos, HMR, hotRestart, concurrencia)
- `references/react-vite.md` — React en el renderer: plugin, router, assets, CSP, estado
- `references/webpack-plugin.md` — alternativa Webpack
- `references/config-reference.md` — `ForgeConfig` completo, `packagerConfig`, hooks, buildIdentifier, plugins
- `references/makers-publishers.md` — makers por SO (requisitos de host), publishers, auto-update
- `references/signing-security.md` — firma macOS/Windows, notarización, fuses, checklist de seguridad Electron
- `references/ci-release.md` — GitHub Actions multi-SO + release desde artefactos
- `references/troubleshooting.md` — síntoma → causa → solución
- `references/v7-vs-v8.md` — diferencias y migración de v7 a v8

Fuentes: repo `electron/forge` (docs/ y código de v8.0.1, oct-2026), electronforge.io (v7) y electronjs.org/docs (seguridad, IPC).
