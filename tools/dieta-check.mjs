#!/usr/bin/env node
// Control de la "dieta de CLAUDE.md": que ninguna línea del CLAUDE.md viejo se pierda sin querer.
// Cada línea no vacía del viejo tiene que aparecer (igual, sin espacios de los bordes) en alguno de los archivos
// nuevos (CLAUDE.md, docs/**/*.md, .claude/rules/**/*.md), estar en una sección histórica borrada a propósito,
// o estar en un rango declarado como reescrito (se lista para revisarlo a ojo).
// Uso: node dieta-check.mjs <CLAUDE.md viejo> <raíz del proyecto nuevo> [--reescrito 1-23,1129-1141] [--historico <regex>]
// Sale con 1 si falta alguna línea o si el CLAUDE.md nuevo pasa de 200 líneas o 20 KB (con sus @imports).
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

const args = process.argv.slice(2);
const pos = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1] || '').startsWith('--'));
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
if (pos.length < 2) {
  console.error('Uso: node dieta-check.mjs <CLAUDE.md viejo> <raíz nueva> [--reescrito a-b,c-d] [--historico <regex>]');
  process.exit(2);
}
const [viejo, raiz] = pos;
const histRe = new RegExp(opt('--historico') || 'HIST[ÓO]RIC', 'i');
const reescritos = (opt('--reescrito') || '').split(',').filter(Boolean).map((r) => r.split('-').map(Number));

const norm = (l) => l.replace(/\r$/, '').trim();
const trivial = (l) => !l || /^(-{3,}|`{3}.*|\|[\s|:-]+\|)$/.test(l);
const old = readFileSync(viejo, 'utf8').split('\n').map(norm);

// rangos históricos: desde un título que matchea hasta el próximo título de nivel igual o mayor, o uno "(vigente)"
const nivel = (l) => (/^(#{1,6}) /.exec(l) || [])[1]?.length || 0;
const hist = new Set();
for (let i = 0; i < old.length; i++) {
  const n = nivel(old[i]);
  if (!n || !histRe.test(old[i])) continue;
  let j = i + 1;
  while (j < old.length) {
    const m = nivel(old[j]);
    if (m && (m <= n || /\(vigente\)/i.test(old[j]))) break;
    j++;
  }
  for (let k = i; k < j; k++) hist.add(k);
}

function mdFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? mdFiles(p) : p.endsWith('.md') ? [p] : [];
  });
}
const nuevos = [join(raiz, 'CLAUDE.md'), ...mdFiles(join(raiz, 'docs')), ...mdFiles(join(raiz, '.claude', 'rules'))].filter(existsSync);
const presentes = new Set(nuevos.flatMap((f) => readFileSync(f, 'utf8').split('\n').map(norm)));

const faltan = [], reesc = [];
let total = 0, ok = 0, borradas = 0;
old.forEach((l, i) => {
  if (trivial(l)) return;
  total++;
  if (presentes.has(l)) ok++;
  else if (hist.has(i)) borradas++;
  else if (reescritos.some(([a, b]) => i + 1 >= a && i + 1 <= b)) reesc.push(i + 1);
  else faltan.push(i + 1);
});

// tamaño del CLAUDE.md nuevo con sus @imports (lo que se carga de verdad)
const claude = join(raiz, 'CLAUDE.md');
const texto = existsSync(claude) ? readFileSync(claude, 'utf8') : '';
let bytes = Buffer.byteLength(texto);
for (const m of texto.matchAll(/^@(\S+)\s*$/gm)) {
  const p = resolve(dirname(claude), m[1]);
  if (existsSync(p)) bytes += statSync(p).size;
}
const lineas = texto.split('\n').length;

console.log(`viejo: ${statSync(viejo).size} bytes, ${old.length} líneas, ${total} con contenido`);
console.log(`nuevo CLAUDE.md: ${lineas} líneas, ${bytes} bytes con @imports · archivos revisados: ${nuevos.length}`);
console.log(`movidas literal: ${ok} · borradas por históricas: ${borradas} · reescritas (revisar a ojo): ${reesc.length} · FALTAN: ${faltan.length}`);
if (reesc.length) console.log(`reescritas, líneas del viejo: ${reesc.join(', ')}`);
for (const n of faltan.slice(0, 40)) console.log(`FALTA línea ${n}: ${old[n - 1].slice(0, 120)}`);
const malTam = lineas > 200 || bytes > 20480;
if (malTam) console.log('El CLAUDE.md nuevo pasa de 200 líneas o 20 KB: achicalo.');
process.exit(faltan.length || malTam ? 1 : 0);
