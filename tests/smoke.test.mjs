import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('arquivos principais existem', () => {
  for (const p of ['index.html', 'css/style.css', 'js/app.js', 'assets/logo.svg']) {
    assert.ok(fs.existsSync(new URL('../' + p, import.meta.url)), p);
  }
});

test('index referencia css, js, logo e CSP', () => {
  const html = read('index.html');
  assert.match(html, /css\/style\.css/);
  assert.match(html, /js\/app\.js/);
  assert.match(html, /assets\/logo\.svg/);
  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /<title>Matiz/);
});

test('sem chamadas de rede no codigo da ferramenta', () => {
  const js = read('js/app.js');
  for (const bad of ['fetch(', 'XMLHttpRequest', 'WebSocket', 'sendBeacon']) {
    assert.ok(!js.includes(bad), bad);
  }
});

test('funcoes de cor e contraste presentes', () => {
  const js = read('js/app.js');
  assert.match(js, /contrast|contraste/i);
  assert.match(js, /palette|paleta/i);
});
