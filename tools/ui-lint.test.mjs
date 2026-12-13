// node --test tools/ui-lint.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lint, archivosDeAlcance } from './ui-lint.mjs';

const reglas = (ruta, texto, op) => lint(ruta, texto, op).map(m => `${m.linea}:${m.regla}`);

test('colores sueltos y puros en CSS; var() y comentarios no cuentan', () => {
  const css = '.a { color: #1a73e8; }\n.b { background: #fff; }\n.c { color: var(--td-texto); }\n/* #123456 */\n.d { color: rgb(10, 20, 30); }\n';
  assert.deepEqual(reglas('x.css', css), ['1:color-suelto', '2:color-puro', '5:color-suelto']);
});

test('en el archivo de tokens solo se marcan los puros', () => {
  assert.deepEqual(reglas('tokens.css', ':root { --td-a: #1a73e8; --td-b: #000; }\n', { esTokens: true }), ['1:color-puro']);
});

test('clases de color de Tailwind y negro/blanco de Tailwind', () => {
  assert.deepEqual(reglas('a.tsx', '<div className="bg-blue-500 text-white">x</div>\n'), ['1:color-puro', '1:color-suelto']);
});

test('href="#add" y entidades &#123; no son colores', () => {
  assert.deepEqual(reglas('a.html', '<a href="#add">x</a> &#123;\n'), []);
});

test('outline none con y sin reemplazo', () => {
  assert.deepEqual(reglas('a.css', '.a:focus { outline: none; }\n.b:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--td-foco); }\n'), ['1:sin-foco']);
  assert.deepEqual(reglas('a.tsx', '<b className="outline-none" />\n<b className="outline-none focus-visible:ring-2" />\n'), ['1:sin-foco']);
});

test('transition all, sin propiedad y animando layout', () => {
  const css = '.a { transition: all .2s; }\n.b { transition: 200ms; }\n.c { transition: width 150ms ease-out; }\n.d { transition: opacity 150ms; }\n@keyframes x { from { height: 0 } to { height: 10px } }\n';
  assert.deepEqual(reglas('a.css', css), ['1:transition-all', '2:transition-all', '3:anima-layout', '5:anima-layout']);
  assert.deepEqual(reglas('a.tsx', '<i className="transition-all" />\n'), ['1:transition-all']);
});

test('emojis, salvo © y ™', () => {
  assert.deepEqual(reglas('a.tsx', '<button>🗑️ Borrar</button>\n<p>© 2026 Acme™</p>\n'), ['1:emoji']);
});

test('inputs sin etiqueta', () => {
  const tsx = [
    '<input placeholder="Código" />',
    '<input aria-label="Buscar" />',
    '<label htmlFor="cuit">CUIT</label><input id="cuit" />',
    '<label>Nombre <input /></label>',
    '<input type="hidden" />',
    '<Input {...field} />',
    '<select></select>',
  ].join('\n') + '\n';
  assert.deepEqual(reglas('a.tsx', tsx), ['1:sin-label', '7:sin-label']);
});

test('importes con y sin tabular-nums', () => {
  const tsx = '<td>{formatArs(total)}</td>\n<td className="td-num">\n  {formatArs(total)}\n</td>\n';
  assert.deepEqual(reglas('a.tsx', tsx), ['1:importe-sin-tabular']);
});

test('archivos del alcance: solo UI, sin borrados, con renombres', () => {
  const alc = 'M\tsrc/a.tsx\nD\tsrc/b.css\nA\tsrc/c.ts\nR100\tsrc/viejo.css\tsrc/nuevo.css\nM\tREADME.md\nM\tnode_modules/x/y.js\n';
  assert.deepEqual(archivosDeAlcance(alc), ['src/a.tsx', 'src/c.ts', 'src/nuevo.css']);
});
