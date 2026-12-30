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

import vm from 'node:vm';

/* extrai as funcoes puras de cor e geracao do app.js para testar de verdade,
   sem precisar de DOM */
const appJs = read('js/app.js');
const segment = appJs.slice(appJs.indexOf('function clamp'), appJs.indexOf('function applyGenerated'));
const api = vm.runInNewContext(
  segment + '\n;({ generate, state, HARMONIES, bestInk, contrast, hexToHsl })',
  {}
);
const hexOf = (r, g, b) =>
  '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();

test('texto sobre qualquer cor da paleta passa no AA', () => {
  for (let r = 0; r <= 255; r += 15) {
    for (let g = 0; g <= 255; g += 15) {
      for (let b = 0; b <= 255; b += 15) {
        const hex = hexOf(r, g, b);
        assert.ok(api.contrast(hex, api.bestInk(hex)) >= 4.5, hex);
      }
    }
  }
});

test('cor base acromatica gera paleta neutra, sem duplicatas', () => {
  for (const base of ['#FFFFFF', '#000000', '#808080', '#F5F5F5', '#2B2B2B']) {
    for (const harm of api.HARMONIES) {
      api.state.base = base;
      api.state.harmony = harm.id;
      const palette = api.generate();
      assert.equal(new Set(palette).size, 5, base + ' ' + harm.id + ' ' + palette);
      for (const hex of palette) {
        assert.ok(api.hexToHsl(hex).s <= 14, base + ' ' + harm.id + ' ' + hex + ' avermelhou');
      }
    }
  }
});

test('base cromatica extrema tambem nao gera duplicatas', () => {
  for (const base of ['#FFF1E6', '#0A0503', '#FFE600', '#001133', '#B33A2B']) {
    for (const harm of api.HARMONIES) {
      api.state.base = base;
      api.state.harmony = harm.id;
      const palette = api.generate();
      assert.equal(new Set(palette).size, 5, base + ' ' + harm.id + ' ' + palette);
    }
  }
});

test('confirmar exclusao legivel e ancoras fora do cabecalho fixo', () => {
  const css = read('css/style.css');
  assert.match(css, /\.btn\.danger\.confirm \{[^}]*color: var\(--bg\)/);
  assert.match(css, /scroll-padding-top:/);
  assert.doesNotMatch(css, /\.swatch \.name \{[^}]*opacity/);
  assert.doesNotMatch(css, /\.swatch \.ratios \{[^}]*opacity/);
});

test('resultados dinamicos anunciados e rolagem respeita reduced-motion', () => {
  const html = read('index.html');
  assert.match(html, /id="sr-announcer" aria-live="polite"/);
  assert.match(html, /class="ratio-big" aria-live="polite"/);
  assert.match(html, /id="matrix-summary"[^>]*aria-live="polite"/);
  assert.match(appJs, /function scrollBehavior\(\)/);
  assert.match(appJs, /prefers-reduced-motion: reduce/);
  assert.ok(!appJs.includes('behavior: "smooth"'));
  /* toast e so visual: quem anuncia e o sr-announcer, uma vez. Acoes que
     anunciam a paleta inteira chamam o toast mudo, sem leitura duplicada */
  assert.match(html, /id="toast" aria-hidden="true"/);
  assert.ok(!html.includes('id="toast" role="status"'));
  assert.match(appJs, /function toast\(msg, silent\)/);
  assert.match(appJs, /if \(!silent\) announce\(msg\);/);
  assert.match(appJs, /clearTimeout\(announceTimer\);/);
  for (const trecho of ['aberta.", true)', 'carregada.", true)', 'aplicada.", true)', 'de volta.", true)']) {
    assert.ok(appJs.includes(trecho), trecho);
  }
});

test('foco de teclado sobrevive aos re-renders', () => {
  assert.match(appJs, /function captureFocusKey\(\)/);
  assert.match(appJs, /function restoreFocusKey\(key\)/);
  for (const key of ['-travar', 'harmonia-', 'exportar-']) {
    assert.ok(appJs.includes(key), key);
  }
  /* desfazer o ultimo passo desabilita o botao focado: o foco vai para o
     vizinho visivel em vez de cair no body */
  const undo = appJs.slice(appJs.indexOf('$("btn-undo").addEventListener'), appJs.indexOf('document.addEventListener("keydown"', appJs.indexOf('$("btn-undo").addEventListener')));
  assert.match(undo, /undoHadFocus/);
  assert.match(undo, /\$\("btn-png"\)\.focus/);
  /* salvar fecha o painel focado e re-renderiza: foco no cartao salvo */
  assert.match(appJs, /function focusSaved\(id\)/);
  assert.match(appJs, /focusSaved\(data\.id\);/);
  assert.match(appJs, /focusSaved\(existing\.id\);/);
});

test('desfazer cobre edicao de cor e cor base', () => {
  const applyEdit = appJs.slice(appJs.indexOf('function applyEdit'), appJs.indexOf('function openEditor'));
  assert.match(applyEdit, /pushHistory\(\)/);
  const baseStart = appJs.indexOf('$("base-color").addEventListener("input"');
  const basePicker = appJs.slice(baseStart, baseStart + 600);
  assert.match(basePicker, /pushHistory\(\)/);
});

test('README conta a verdade sobre o armazenamento local', () => {
  const readme = read('README.md');
  assert.match(readme, /localStorage/);
  assert.ok(!readme.includes('cookies ou armazenamento local'));
  /* a secao de testes do README reflete a suite atual */
  assert.match(readme, /São 12 testes/);
});
