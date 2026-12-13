#!/usr/bin/env node
// Capturas para el juez visual (skill verificar-ui). Necesita playwright; @axe-core/playwright, pixelmatch y pngjs
// son opcionales. Se corre copiado a la carpeta donde están instalados (verificar-ui, "Preparar").
//
//   node capturar-ui.mjs <guion.json>
//     Por cada estado del guion: captura del mockup (<mockup>#estado=<nombre>) → <salida>/<nombre>.diseno.png,
//     y de la app después de sus acciones → <nombre>.app.png, <nombre>.app.aria.txt (árbol + foco) y,
//     con "axe": true, <nombre>.axe.txt. Errores de consola de la app → consola.txt.
//     Sale con 0 si se capturó la app en todos los estados y con 1 si alguno falló.
//   node capturar-ui.mjs --comparar <carpeta antes> <carpeta después> <carpeta salida>
//     Paridad visual: compara las .png con el mismo nombre; escribe <nombre>.diff.png y una línea por archivo.
//     Sale con 0 solo si todas dan 0 píxeles distintos.
//
// Guion (rutas relativas a la carpeta desde donde se corre, la raíz del repo):
// { "salida": ".plans/03.ui", "mockup": "design/entregas/cobro.html",
//   "app": { "cdp": 9222 }  |  { "url": "http://localhost:5173/caja" },
//   "navegador": "msedge" | "chrome" | "<ruta al ejecutable>", "ancho": 1440, "alto": 900, "axe": false,
//   "estados": [ { "nombre": "principal", "recargar": false, "ir": "<url>",
//                  "acciones": [ { "hacer": "tecla", "valor": "F2" }, { "hacer": "tipear", "valor": "yerba" } ] } ] }
// Acciones: clic, escribir, tipear (demora), tecla, esperar (ms), ir (url).
// Para ubicar: rol + nombre, etiqueta, placeholder, texto o selector.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, appendFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
if (args[0] === '--comparar') process.exit(await comparar(...args.slice(1)));
if (!args[0]) { console.error('Uso: node capturar-ui.mjs <guion.json> | --comparar <antes> <después> <salida>'); process.exit(2); }
process.exit(await capturar(JSON.parse(readFileSync(args[0], 'utf8'))));

function opcionesNavegador(n = 'msedge') {
  if (n === 'msedge' || n === 'chrome') return { channel: n };
  return { executablePath: n };
}

function ubicar(page, a) {
  if (a.rol) return page.getByRole(a.rol, { name: a.nombre });
  if (a.etiqueta) return page.getByLabel(a.etiqueta);
  if (a.placeholder) return page.getByPlaceholder(a.placeholder);
  if (a.texto) return page.getByText(a.texto, { exact: true });
  if (a.selector) return page.locator(a.selector);
  return null;
}

async function hacer(page, a) {
  const loc = ubicar(page, a);
  switch (a.hacer) {
    case 'clic': return loc.click({ timeout: a.timeout ?? 5000 });
    case 'escribir': return loc.fill(String(a.valor));
    case 'tipear': return page.keyboard.type(String(a.valor), { delay: a.demora ?? 0 });
    case 'tecla': return page.keyboard.press(a.valor);
    case 'esperar': return page.waitForTimeout(a.ms ?? 500);
    case 'ir': return page.goto(a.valor);
    default: throw new Error(`acción desconocida: ${a.hacer}`);
  }
}

async function foco(page) {
  return page.evaluate(() => {
    const e = document.activeElement;
    if (!e || e === document.body) return 'ninguno (body)';
    const nombre = e.getAttribute('aria-label') || e.labels?.[0]?.innerText || e.getAttribute('placeholder') || e.innerText?.slice(0, 40) || '';
    return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''} "${nombre.trim()}"`;
  });
}

async function capturar(g) {
  const { chromium } = await import('playwright');
  const salida = resolve(g.salida);
  mkdirSync(salida, { recursive: true });
  const ancho = g.ancho ?? 1440, alto = g.alto ?? 900;
  const lanzar = () => chromium.launch(opcionesNavegador(g.navegador));
  let fallas = 0;

  // Diseño: el mockup de la entrega, un estado por #estado=<nombre>.
  if (g.mockup) {
    const b = await lanzar();
    const p = await b.newPage({ viewport: { width: ancho, height: alto } });
    const base = pathToFileURL(resolve(g.mockup)).href;
    for (const e of g.estados) {
      try {
        await p.goto(`${base}#estado=${encodeURIComponent(e.nombre)}`);
        await p.reload(); // un cambio de hash solo no siempre re-renderiza
        await p.waitForTimeout(300);
        await p.screenshot({ path: join(salida, `${e.nombre}.diseno.png`) });
        console.log(`diseño ${e.nombre}: ok`);
      } catch (err) { console.log(`diseño ${e.nombre}: ERROR ${err.message.split('\n')[0]}`); }
    }
    await b.close();
  }

  // App: Electron por CDP (ventana ya abierta) o URL con navegador propio.
  let b, page;
  if (g.app?.cdp) {
    b = await chromium.connectOverCDP(`http://localhost:${g.app.cdp}`);
    page = b.contexts().flatMap(c => c.pages()).find(p => !p.url().startsWith('devtools://'));
    if (!page) { console.log(`app: ERROR no hay ventana en el puerto ${g.app.cdp}`); return 1; }
    await page.setViewportSize({ width: ancho, height: alto }); // se deshace solo al desconectarse
  } else if (g.app?.url) {
    b = await lanzar();
    page = await (await b.newContext({ viewport: { width: ancho, height: alto } })).newPage(); // axe pide newContext
  } else { console.log('app: ERROR el guion no tiene "app" con "cdp" o "url"'); return 1; }

  page.on('console', m => { if (m.type() === 'error') appendFileSync(join(salida, 'consola.txt'), m.text() + '\n'); });
  if (g.app.url) await page.goto(g.app.url);
  let AxeBuilder = null;
  if (g.axe) {
    try { ({ default: AxeBuilder } = await import('@axe-core/playwright')); }
    catch { console.log('axe: no instalado, se saltea'); }
  }

  for (const e of g.estados) {
    try {
      if (e.ir) await page.goto(e.ir);
      else if (e.recargar) await page.reload();
      for (const a of e.acciones ?? []) await hacer(page, a);
      await page.waitForTimeout(300);
      await page.screenshot({ path: join(salida, `${e.nombre}.app.png`) });
      writeFileSync(join(salida, `${e.nombre}.app.aria.txt`), `foco: ${await foco(page)}\n\n${await page.locator('body').ariaSnapshot()}\n`);
      if (AxeBuilder) {
        const r = await new AxeBuilder({ page }).analyze();
        writeFileSync(join(salida, `${e.nombre}.axe.txt`),
          r.violations.map(v => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`).join('\n') || 'sin violaciones\n');
      }
      console.log(`app ${e.nombre}: ok`);
    } catch (err) { fallas++; console.log(`app ${e.nombre}: ERROR ${err.message.split('\n')[0]}`); }
  }

  if (!g.app.cdp) await b.close(); // con CDP no se cierra la app: la cierra quien la abrió
  return fallas ? 1 : 0;
}

async function comparar(antes, despues, salida) {
  if (!antes || !despues || !salida) { console.error('Uso: --comparar <antes> <después> <salida>'); return 2; }
  const { PNG } = await import('pngjs');
  const { default: pixelmatch } = await import('pixelmatch');
  mkdirSync(salida, { recursive: true });
  let distintos = 0;
  for (const f of readdirSync(antes).filter(f => f.endsWith('.png') && !f.endsWith('.diff.png'))) {
    if (!existsSync(join(despues, f))) { console.log(`${f}: falta en ${despues}`); distintos++; continue; }
    const a = PNG.sync.read(readFileSync(join(antes, f)));
    const d = PNG.sync.read(readFileSync(join(despues, f)));
    if (a.width !== d.width || a.height !== d.height) {
      console.log(`${f}: tamaño distinto (${a.width}x${a.height} vs ${d.width}x${d.height})`); distintos++; continue;
    }
    const diff = new PNG({ width: a.width, height: a.height });
    const px = pixelmatch(a.data, d.data, diff.data, a.width, a.height, { threshold: 0.1 });
    if (px) writeFileSync(join(salida, f.replace(/\.png$/, '.diff.png')), PNG.sync.write(diff));
    console.log(`${f}: px=${px} (${(100 * px / (a.width * a.height)).toFixed(3)} %)`);
    if (px) distintos++;
  }
  return distintos ? 1 : 0;
}
