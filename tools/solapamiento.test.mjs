// node --test tools/solapamiento.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { archivosPermitidos, cruzar, fueraDeAlcance } from './solapamiento.mjs';

const script = join(dirname(fileURLToPath(import.meta.url)), 'solapamiento.mjs');
const parte = rutas => `# Parte\n\n## Archivos permitidos\n${rutas.map(r => `- ${r}`).join('\n')}\n\n## Pasos\n- algo\n`;
function plans(archivos) {
  const d = mkdtempSync(join(tmpdir(), 'plans-'));
  for (const [nombre, texto] of Object.entries(archivos)) writeFileSync(join(d, nombre), texto);
  return d;
}
const correr = (...a) => spawnSync(process.execPath, [script, ...a], { encoding: 'utf8' });

test('lee la lista con backticks, notas y CRLF', () => {
  const t = '## Archivos permitidos\r\n- `src/a.js` — nuevo\r\n- test/a.test.js (nuevo)\r\n\r\n## Pasos\r\n- `src/b.js`\r\n';
  assert.deepEqual(archivosPermitidos(t), ['src/a.js', 'test/a.test.js']);
});

test('la ruta es solo la primera palabra aunque siga una nota', () => {
  const t = '## Archivos permitidos\n- src/a.js - nuevo\n- src/b.js: nota\n- **src/c.js**\n';
  assert.deepEqual(archivosPermitidos(t), ['src/a.js', 'src/b.js', 'src/c.js']);
});

test('sin sección devuelve null', () => assert.equal(archivosPermitidos('# x\n## Alcance\n- a\n'), null));

test('partes disjuntas: paralelo, y 00-contratos no cuenta', () => {
  const d = plans({
    '00-contratos.md': parte(['src/index.js', 'README.md']),
    '01-a.md': parte(['src/a.js', 'test/a.test.js']),
    '02-b.md': parte(['src/b.js', 'test/b.test.js']),
    '01-a.reporte.md': 'reporte',
  });
  const r = correr(d);
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /PARALELO POSIBLE/);
});

test('archivo compartido: secuencia y nombra el archivo', () => {
  const d = plans({ '01-a.md': parte(['src/index.js', 'src/a.js']), '02-b.md': parte(['src/b.js', 'src/index.js']) });
  const r = correr(d);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /01-a\.md y 02-b\.md comparten src\/index\.js/);
});

test('parte sin lista: secuencia', () => {
  const d = plans({ '01-a.md': parte(['src/a.js']), '02-b.md': '# b\n## Alcance\n- src/b.js\n' });
  const r = correr(d);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /02-b\.md: sin "## Archivos permitidos"/);
});

test('Windows: \\ y mayúsculas cuentan como el mismo archivo', () => {
  const r = cruzar([{ nombre: '01', rutas: archivosPermitidos(parte(['Src\\Index.js'])) },
                    { nombre: '02', rutas: archivosPermitidos(parte(['./src/index.js'])) }]);
  assert.equal(r.paralelo, false);
  assert.equal(r.choques.length, 1);
});

test('carpeta con / final cubre sus archivos', () => {
  const r = cruzar([{ nombre: '01', rutas: ['src/pantallas/clientes/'] }, { nombre: '02', rutas: ['src/pantallas/clientes/lista.tsx'] }]);
  assert.equal(r.paralelo, false);
});

test('una sola parte no es paralelo', () => {
  assert.equal(cruzar([{ nombre: '01', rutas: ['a.js'] }]).paralelo, false);
});

test('--alcance: detecta archivos fuera de la lista, incluido un renombre', () => {
  const d = plans({ '01-a.md': parte(['src/a.js', 'test/a.test.js']), 'alcance.txt': 'M\tsrc/a.js\nA\ttest/a.test.js\nM\tsrc/index.js\nR100\tsrc/viejo.js\tsrc/nuevo.js\n' });
  const r = correr('--alcance', join(d, 'alcance.txt'), join(d, '01-a.md'));
  assert.equal(r.status, 1);
  assert.match(r.stdout, /src\/index\.js/);
  assert.match(r.stdout, /src\/viejo\.js/);
  assert.deepEqual(fueraDeAlcance('M\tsrc/a.js\n', ['src/a.js']), []);
});

test('carpeta inexistente: código 2', () => assert.equal(correr('/no/existe').status, 2));
