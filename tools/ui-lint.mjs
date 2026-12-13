#!/usr/bin/env node
// Lint de UI de TotoDev, sin IA y sin dependencias: marca en los archivos de UI tocados lo que reglas-ui prohíbe
// y se puede ver en el texto. Son candidatos: el revisor confirma cada marca en el diff.
// Uso:
//   node ui-lint.mjs [--tokens <archivo de tokens>] [--alcance <NN.alcance.txt>] [archivos...]
//     --tokens: el archivo de tokens del proyecto (ahí los colores están permitidos; se marcan solo #000/#fff puros).
//     --alcance: salida de git diff --name-status; toma los archivos agregados o modificados con extensión de UI.
// Salida: una línea por marca "ruta:línea: [regla] mensaje (reglas-ui ID)" y un resumen. Sale con 0 sin marcas,
// con 1 si hay marcas y con 2 si se usó mal. No es una verificación (G5 no aplica): es entrada para el revisor.
import { readFileSync, existsSync } from 'node:fs';
import { extname } from 'node:path';

const CSS = new Set(['.css', '.scss', '.sass', '.less']);
const MARCADO = new Set(['.tsx', '.jsx', '.html', '.vue', '.svelte', '.astro']);
const SCRIPT = new Set(['.ts', '.js', '.mjs']);
export const EXTENSIONES = new Set([...CSS, ...MARCADO, ...SCRIPT]);

const norm = r => r.replace(/\\/g, '/').toLowerCase();

// Comentarios fuera, conservando los saltos de línea para que los números de línea no cambien.
export function sinComentarios(texto) {
  return texto
    .replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '))
    .replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`])\/\/[^\n]*/g, (m, p) => p + ' '.repeat(m.length - p.length));
}

const linea = (texto, i) => texto.slice(0, i).split('\n').length;

const HEX = /(?<![&\w]|href=["'])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi;
const FUNC_COLOR = /\b(?:rgba?|hsla?|oklch|oklab)\(\s*[\d.]/gi;
const TW_COLOR = /\b(?:bg|text|border|ring|fill|stroke|from|to|via|outline|divide|placeholder|accent|caret|decoration|shadow)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\b(?:bg|text|border|ring|fill|stroke)-(?:black|white)\b/g;
const PURO = /(?<![&\w])#(?:000|fff|000000|ffffff)\b|:\s*(?:black|white)\s*[;}!]|\b(?:bg|text|border)-(?:black|white)\b/gi;
const IMPORTE = /\b(?:format(?:Ars|Money|Currency|Importe|Precio|Pesos)|formatearImporte|formatoMoneda|toCurrency)\s*\(|style:\s*['"]currency['"]|\.toFixed\(2\)/;
const TABULAR = /tabular-nums|tabularNums|td-num|font-variant-numeric/;
const EMOJI = /(?![©®™ℹ↔-↙])\p{Extended_Pictographic}/gu;

export function lint(ruta, texto, { esTokens = false } = {}) {
  const ext = extname(ruta).toLowerCase();
  const t = sinComentarios(texto);
  const lineas = t.split('\n');
  const marcas = [];
  const marcar = (l, regla, msg, id) => marcas.push({ ruta, linea: l, regla, msg, id });
  const en = (re, fn) => { re.lastIndex = 0; let m; while ((m = re.exec(t))) fn(m, linea(t, m.index)); };

  // V1: #000/#fff puros (también en el archivo de tokens) y colores sueltos (fuera de él).
  const puras = new Set(); // posiciones ya marcadas como puras: no se marcan dos veces
  en(PURO, (m, l) => { puras.add(m.index); marcar(l, 'color-puro', `negro o blanco puro "${m[0].replace(/[:;}!\s]/g, '')}"`, 'V1'); });
  if (!esTokens) {
    en(HEX, (m, l) => { if (!puras.has(m.index)) marcar(l, 'color-suelto', `color ${m[0]} fuera de los tokens`, 'V1'); });
    en(FUNC_COLOR, (m, l) => { if (!/var\(/.test(lineas[l - 1])) marcar(l, 'color-suelto', `color ${m[0]}…) fuera de los tokens`, 'V1'); });
    if (!CSS.has(ext)) en(TW_COLOR, (m, l) => { if (!puras.has(m.index)) marcar(l, 'color-suelto', `clase de color de Tailwind "${m[0]}" fuera de los tokens`, 'V1'); });
  }

  // T1: outline: none sin reemplazo en el mismo bloque o la misma clase.
  if (CSS.has(ext) || ext === '.html' || ext === '.vue' || ext === '.svelte') {
    en(/outline\s*:\s*(?:none|0)\b/g, (m, l) => {
      const ini = t.lastIndexOf('{', m.index), fin = t.indexOf('}', m.index);
      const bloque = t.slice(ini, fin === -1 ? undefined : fin);
      if (!/box-shadow|border(-color)?\s*:|outline-(?:color|style|width)/.test(bloque)) marcar(l, 'sin-foco', '"outline: none" sin otro indicador de foco en el bloque', 'T1');
    });
  }
  if (!CSS.has(ext)) {
    en(/\boutline-none\b/g, (m, l) => {
      if (!/focus(?:-visible)?:(?:ring|outline|border|shadow)/.test(lineas[l - 1])) marcar(l, 'sin-foco', '"outline-none" sin focus-visible:ring u otro indicador en la misma clase', 'T1');
    });
  }

  // M2: transition: all (o sin propiedad) y animar el layout.
  en(/transition\s*:\s*(?:all\b|[\d.]+m?s\b)|transition-property\s*:\s*all\b|\btransition-all\b/g, (m, l) => marcar(l, 'transition-all', `"${m[0]}" anima todo`, 'M2'));
  en(/transition(?:-property)?\s*:[^;}\n]*\b(width|height|top|left|right|bottom|margin|padding)\b|\btransition-\[(?:width|height|top|left)\]/g, (m, l) => marcar(l, 'anima-layout', `anima ${m[1] ?? m[0]}: usar transform u opacity`, 'M2'));
  en(/@keyframes[^{]*\{([\s\S]*?\}\s*)\}/g, (m, l) => {
    const p = m[1].match(/(?:^|[{;\s])(width|height|top|left|right|bottom)\s*:/);
    if (p) marcar(l, 'anima-layout', `@keyframes anima ${p[1]}: usar transform u opacity`, 'M2');
  });

  // V4: emojis (en UI suelen ser íconos).
  if (!CSS.has(ext)) en(EMOJI, (m, l) => marcar(l, 'emoji', `emoji "${m[0]}": ¿se usa como ícono?`, 'V4'));

  // F1: <input>, <select>, <textarea> sin etiqueta.
  if (MARCADO.has(ext)) {
    const fors = new Set([...t.matchAll(/(?:htmlFor|for)\s*=\s*["'{]\s*["']?([\w-]+)/g)].map(m => m[1]));
    en(/<(input|select|textarea|Input|Textarea)\b([^>]*)>/g, (m, l) => {
      const attrs = m[2];
      if (/type\s*=\s*["'](?:hidden|submit|button|reset|image)["']/.test(attrs)) return;
      if (/aria-label(?:ledby)?\s*=|\{\s*\.\.\./.test(attrs)) return;
      const id = attrs.match(/\bid\s*=\s*["'{]\s*["']?([\w-]+)/);
      if (id && fors.has(id[1])) return;
      const antes = t.slice(0, m.index);
      if ((antes.match(/<label\b/gi) || []).length > (antes.match(/<\/label>/gi) || []).length) return;
      marcar(l, 'sin-label', `<${m[1]}> sin <label> asociado ni aria-label`, 'F1');
    });
  }

  // N1: importes sin tabular-nums (mira la línea y las 3 anteriores).
  if (MARCADO.has(ext)) {
    lineas.forEach((ln, i) => {
      if (!IMPORTE.test(ln)) return;
      const ventana = lineas.slice(Math.max(0, i - 3), i + 1).join('\n');
      if (!TABULAR.test(ventana)) marcar(i + 1, 'importe-sin-tabular', 'importe sin tabular-nums cerca', 'N1');
    });
  }
  return marcas.sort((a, b) => a.linea - b.linea);
}

export function archivosDeAlcance(texto) {
  return texto.split(/\r?\n/).map(l => l.split('\t')).filter(c => c.length >= 2 && !/^D/.test(c[0]))
    .map(c => c[c.length - 1].trim()).filter(r => EXTENSIONES.has(extname(r).toLowerCase()) && !/(^|\/)(node_modules|\.plans|dist|build)\//.test(norm(r)));
}

if (process.argv[1]?.endsWith('ui-lint.mjs')) {
  const a = process.argv.slice(2);
  let tokens = null; const archivos = [];
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--tokens') tokens = a[++i];
    else if (a[i] === '--alcance') archivos.push(...archivosDeAlcance(readFileSync(a[++i], 'utf8')));
    else archivos.push(a[i]);
  }
  if (!archivos.length) { console.error('Uso: node ui-lint.mjs [--tokens <archivo>] [--alcance <NN.alcance.txt>] [archivos...]'); process.exit(2); }
  const cuenta = {};
  let total = 0;
  for (const f of [...new Set(archivos)]) {
    if (!existsSync(f)) continue;
    for (const m of lint(f, readFileSync(f, 'utf8'), { esTokens: !!tokens && norm(f) === norm(tokens) })) {
      console.log(`${f}:${m.linea}: [${m.regla}] ${m.msg} (reglas-ui ${m.id})`);
      cuenta[m.regla] = (cuenta[m.regla] ?? 0) + 1; total++;
    }
  }
  console.log(total ? `${total} marcas: ${Object.entries(cuenta).map(([k, v]) => `${k} ${v}`).join(', ')}` : 'sin marcas');
  process.exit(total ? 1 : 0);
}
