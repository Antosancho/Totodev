#!/usr/bin/env node
// Uso:
//   node solapamiento.mjs [carpeta .plans]
//     Cruza la sección "## Archivos permitidos" de cada .plans/NN-<slug>.md (salvo 00-*, los contratos,
//     que corren antes y solos). Sale con 0 si todas las partes son disjuntas (pueden ir en paralelo)
//     y con 1 si alguna comparte archivos o no tiene la lista (van en secuencia).
//   node solapamiento.mjs --alcance <NN.alcance.txt> <NN-<slug>.md>
//     Lista los archivos del alcance (salida de git diff --name-status) que no están en la parte.
//     Sale con 0 si no hay ninguno y con 1 si hay.
// Las rutas se comparan sin distinguir mayúsculas, con "/" en vez de "\" y sin "./" inicial
// (Windows no distingue mayúsculas). Una ruta que termina en "/" cubre toda esa carpeta.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

export function normalizar(ruta) {
  return ruta.trim().replace(/^`|`$/g, '').replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase();
}

export function archivosPermitidos(texto) {
  const lineas = texto.split(/\r?\n/);
  const inicio = lineas.findIndex(l => /^##\s+archivos permitidos\s*$/i.test(l.trim()));
  if (inicio === -1) return null;
  const rutas = [];
  for (const l of lineas.slice(inicio + 1)) {
    if (/^#{1,6}\s/.test(l)) break;
    const m = l.match(/^\s*[-*]\s+(.+?)\s*$/);
    if (!m) continue;
    // La ruta es lo que va entre backticks o, si no hay, la primera palabra: "- `ruta` — nota", "- ruta: nota".
    const entre = m[1].match(/`([^`]+)`/);
    const ruta = (entre ? entre[1] : m[1].split(/\s+/)[0]).replace(/\*/g, '').replace(/[:,;]$/, '').trim();
    if (ruta) rutas.push(normalizar(ruta));
  }
  return rutas;
}

function seTocan(a, b) {
  if (a === b) return true;
  return (a.endsWith('/') && b.startsWith(a)) || (b.endsWith('/') && a.startsWith(b));
}

export function cruzar(partes) {
  const sinLista = partes.filter(p => !p.rutas || p.rutas.length === 0).map(p => p.nombre);
  const choques = [];
  for (let i = 0; i < partes.length; i++) {
    for (let j = i + 1; j < partes.length; j++) {
      const a = partes[i], b = partes[j];
      if (!a.rutas || !b.rutas) continue;
      const comunes = a.rutas.filter(x => b.rutas.some(y => seTocan(x, y)));
      if (comunes.length) choques.push({ partes: [a.nombre, b.nombre], archivos: comunes });
    }
  }
  return { paralelo: sinLista.length === 0 && choques.length === 0 && partes.length > 1, sinLista, choques };
}

export function fueraDeAlcance(nameStatus, rutas) {
  const tocados = nameStatus.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    .flatMap(l => l.split('\t').slice(1)); // R100\tviejo\tnuevo → los dos
  return tocados.filter(t => !rutas.some(r => seTocan(normalizar(t), r)));
}

function leerPartes(carpeta) {
  return readdirSync(carpeta)
    .filter(f => /^\d{2}-.+\.md$/.test(f) && !/\.reporte\.md$/.test(f) && !/^00-/.test(f))
    .sort()
    .map(f => ({ nombre: f, rutas: archivosPermitidos(readFileSync(join(carpeta, f), 'utf8')) }));
}

function main(args) {
  if (args[0] === '--alcance') {
    const [, alcance, parte] = args;
    if (!alcance || !parte || !existsSync(alcance) || !existsSync(parte)) {
      console.error('Uso: node solapamiento.mjs --alcance <NN.alcance.txt> <NN-slug.md>'); return 2;
    }
    const rutas = archivosPermitidos(readFileSync(parte, 'utf8'));
    if (!rutas) { console.log(`${basename(parte)} no tiene "## Archivos permitidos".`); return 1; }
    const fuera = fueraDeAlcance(readFileSync(alcance, 'utf8'), rutas);
    console.log(fuera.length ? `Fuera de "Archivos permitidos":\n${fuera.map(f => `- ${f}`).join('\n')}` : 'Todo dentro de "Archivos permitidos".');
    return fuera.length ? 1 : 0;
  }
  const carpeta = args[0] ?? '.plans';
  if (!existsSync(carpeta)) { console.error(`No existe ${carpeta}`); return 2; }
  const partes = leerPartes(carpeta);
  const r = cruzar(partes);
  console.log(`Partes revisadas (sin 00-contratos): ${partes.map(p => p.nombre).join(', ') || 'ninguna'}`);
  for (const n of r.sinLista) console.log(`- ${n}: sin "## Archivos permitidos" → secuencia`);
  for (const c of r.choques) console.log(`- ${c.partes.join(' y ')} comparten ${c.archivos.join(', ')} → secuencia`);
  if (partes.length < 2) console.log('Menos de dos partes: no hay nada que paralelizar.');
  console.log(r.paralelo ? 'PARALELO POSIBLE: las partes no comparten archivos.' : 'SECUENCIA.');
  return r.paralelo ? 0 : 1;
}

if (process.argv[1] && basename(process.argv[1]) === 'solapamiento.mjs') process.exitCode = main(process.argv.slice(2));
