#!/usr/bin/env node
// Control mecánico de planes de TotoDev (lo corre el director antes de ejecutar; no reemplaza la revisión).
// Uso: node plan-check.mjs <plan.md> [<plan.md>...]
// Por plan: modo declarado y si sus "Archivos permitidos" exigen modo C (migraciones, schema, SQL);
// tamaño contra el presupuesto del modo y código literal fuera de bloques "Código exacto (excepción: …)".
// Sale con 1 si algún plan declara A/B y toca archivos que exigen C, pasa 1,5 veces su presupuesto
// o tiene más del 25 % en código sin marcar, o si declara una entrega de diseño y le faltan las secciones de UI.
// Avisa (sin fallar) por encima del presupuesto o del 10 %.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { archivosPermitidos } from './solapamiento.mjs';

// Rutas que obligan a modo C sin discusión. Lo demás (plata, seguridad, arquitectura) lo decide el director con la tabla de ruteo.
export const RUTAS_C = [/(^|\/)migrations?\//i, /schema\.prisma$/i, /\.sql$/i];
// Pistas para avisar (no fallan): backend que podría tocar plata o seguridad.
export const PISTAS_C = /(cash|caja|sale|venta|payment|pago|balance|saldo|account|cuenta|reserve|reserva|invoice|factura|price|precio|money|cost|costo|licen|security|password|crypt|auth)/i;

export function modoDeclarado(texto) {
  const m = texto.match(/Modo:\s*\**\s*([ABC])\b/);
  return m ? m[1] : null;
}

export function revisarModo(texto) {
  const modo = modoDeclarado(texto);
  const rutas = archivosPermitidos(texto) || [];
  const exigeC = rutas.filter((r) => RUTAS_C.some((re) => re.test(r)));
  const pistas = rutas.filter((r) => /^(backend|electron|src\/main|server|api)\//.test(r) && PISTAS_C.test(r) && !exigeC.includes(r));
  return { modo, rutas: rutas.length, exigeC, pistas, error: !!(exigeC.length && modo && modo !== 'C') };
}

export const PRESUPUESTO = { A: 8192, B: 20480, C: 25600, indice: 20480 };

// Compuerta de UI: si el plan declara una entrega de diseño, tiene que traer la tabla de elementos y tokens y las reglas de UI.
export function revisarUI(texto) {
  const m = texto.match(/^\s*Entrega de diseño:\s*(.*)$/im);
  const entrega = m && !/^(—|-|–|ninguna|no)?\s*$/i.test(m[1].replace(/`/g, '').trim()) ? m[1].trim() : null;
  if (!entrega) return { entrega: null, falta: [] };
  const falta = [];
  if (!/^##\s+UI: elementos y tokens/im.test(texto)) falta.push('"## UI: elementos y tokens"');
  if (!/^##\s+Reglas de UI/im.test(texto)) falta.push('"## Reglas de UI"');
  return { entrega, falta };
}

// Bytes de código en bloques ``` y cuántos de esos bloques no tienen la marca de excepción en las 2 líneas previas.
export function codigoLiteral(texto) {
  const lineas = texto.split(/\r?\n/);
  let dentro = false, marcado = false, total = 0, sinMarca = 0, bloquesSinMarca = 0;
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i];
    if (/^\s*```/.test(l)) {
      if (!dentro) {
        const previas = lineas.slice(Math.max(0, i - 2), i).join(' ');
        marcado = /C[óo]digo exacto \(excepci[óo]n/i.test(previas);
        if (!marcado) bloquesSinMarca++;
      }
      dentro = !dentro;
      continue;
    }
    if (dentro) {
      const b = Buffer.byteLength(l) + 1;
      total += b;
      if (!marcado) sinMarca += b;
    }
  }
  return { total, sinMarca, bloquesSinMarca };
}

export function revisarTamano(texto, modo, esIdx) {
  const bytes = Buffer.byteLength(texto);
  const tope = esIdx ? PRESUPUESTO.indice : PRESUPUESTO[modo] ?? PRESUPUESTO.C;
  const c = codigoLiteral(texto);
  const pct = bytes ? Math.round((100 * c.sinMarca) / bytes) : 0;
  return { bytes, tope, pctSinMarca: pct, bloquesSinMarca: c.bloquesSinMarca,
    error: bytes > tope * 1.5 || pct > 25, aviso: bytes > tope || pct > 10 };
}

const esIndice = (nombre, texto) => /\(índice\)|\(indice\)/i.test(texto.split('\n')[0]) || /^(plan|indice)\.md$/i.test(nombre) && /## Partes/.test(texto);

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('plan-check.mjs')) {
  const archivos = process.argv.slice(2);
  if (!archivos.length) { console.error('Uso: node plan-check.mjs <plan.md> [...]'); process.exit(2); }
  let falla = false;
  for (const f of archivos) {
    const texto = readFileSync(f, 'utf8');
    const nombre = basename(f);
    const idx = esIndice(nombre, texto);
    const r = idx ? { modo: null, rutas: 0, exigeC: [], pistas: [], error: false } : revisarModo(texto);
    const t = revisarTamano(texto, r.modo, idx);
    const kb = (n) => (n / 1024).toFixed(1);
    const partes = [`${nombre}: ${idx ? 'índice' : `modo ${r.modo ?? '?'}`}`, `${kb(t.bytes)} KB de ${kb(t.tope)} KB`, `código sin marcar ${t.pctSinMarca} % (${t.bloquesSinMarca} bloques)`];
    if (!idx) partes.push(`${r.rutas} archivos permitidos`);
    if (t.error) { partes.push('ERROR: plan demasiado grande o con código: describir en vez de codificar, o dividir la parte'); falla = true; }
    else if (t.aviso) partes.push('AVISO: por encima del presupuesto o con más del 10 % de código');
    if (r.exigeC.length) partes.push(`exige C por: ${r.exigeC.join(', ')}`);
    if (r.pistas.length) partes.push(`revisar si es C (plata/seguridad en backend): ${r.pistas.slice(0, 5).join(', ')}`);
    if (r.error) { partes.push('ERROR: modo menor que C con migraciones/schema/SQL'); falla = true; }
    if (!idx && !r.modo) partes.push('AVISO: sin línea "Modo:"');
    const ui = idx ? { falta: [] } : revisarUI(texto);
    if (ui.falta.length) { partes.push(`ERROR: tiene entrega de diseño y le falta ${ui.falta.join(' y ')} (skill plan, compuerta de UI)`); falla = true; }
    console.log(partes.join(' · '));
  }
  process.exit(falla ? 1 : 0);
}
