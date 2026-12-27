// Tests the "Ouvir" tab (one breath unit at a time) of the private assembly with the real tracks.
// Usage: node testar.cjs URL
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const url = new URL(process.argv[2]);
assert(url.protocol === 'file:' || url.hostname === '127.0.0.1');
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'));
const chapters = read('capitulos.json').map(c => ({n: c.capitulo, latim: read(`${c.pasta}/latim.json`), portugues: read(`${c.pasta}/portugues.json`), unidades: read(`${c.pasta}/unidades.json`)}));
const count = d => d.versiculos.reduce((n, v) => n + v.palavras.length, 0);
assert.deepEqual(chapters.map(c => count(c.latim)), [538, 426]);
// Units derived independently from the data files: verse, Latin and Portuguese word positions.
for (const c of chapters) {
  c.units = [];
  c.unidades.versiculos.forEach((u, n) => {
    const la = c.latim.versiculos[n], pt = c.portugues.versiculos[n];
    const b = [...u.inicios, la.palavras.length + 1];
    for (let k = 0; k + 1 < b.length; k++) {
      const li = []; for (let i = b[k] - 1; i < b[k + 1] - 1; i++) li.push(i);
      const pj = [...new Set(li.flatMap(i => pt.pares[i].map(j => j - 1)))].sort((x, y) => x - y);
      c.units.push({n, v: la.v, li, pj});
    }
  });
}
assert.deepEqual(chapters.map(c => c.units.length), [112, 83]);
// Every word in exactly one unit, in order.
for (const c of chapters) c.unidades.versiculos.forEach((_, n) => {
  assert.deepEqual(c.units.filter(u => u.n === n).flatMap(u => u.li), c.latim.versiculos[n].palavras.map((_, i) => i));
  assert.deepEqual(c.units.filter(u => u.n === n).flatMap(u => u.pj), c.portugues.versiculos[n].palavras.map((_, j) => j));
});

async function open(browser, width, height) {
  const page = await browser.newPage({viewport: {width, height}, hasTouch: width < 760,
    colorScheme: width === 375 ? 'dark' : 'light', reducedMotion: width === 375 ? 'reduce' : 'no-preference'});
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  await page.route('**/*', route => {
    const target = new URL(route.request().url());
    if (url.protocol === target.protocol && target.origin === url.origin) return route.continue();
    errors.push(target.href); return route.abort();
  });
  await page.addInitScript(() => {
    window.tracks = [];
    window.Audio = new Proxy(Audio, {construct(type, args) { const a = new type(...args); tracks.push(a); return a; }});
    Object.defineProperty(window, 'localStorage', {get() { throw new Error('blocked'); }});
  });
  await page.goto(url.href);
  await page.waitForSelector('#tab-listen');
  return {page, errors, tap: s => width < 760 ? page.tap(s) : page.click(s)};
}
const state = page => page.evaluate(() => ({
  agora: [...document.querySelectorAll('#ouvir .agora')].map(e => e.textContent),
  marca: [...document.querySelectorAll('#ouvir .marca')].map(e => e.textContent),
  lugar: document.querySelector('.ouvir-lugar').textContent,
  atual: [...document.querySelectorAll('.unidade.atual .la .w')].map(e => e.textContent),
  antes: [...document.querySelectorAll('.unidade.anterior .la .w')].map(e => e.textContent),
  depois: [...document.querySelectorAll('.unidade.seguinte .la .w')].map(e => e.textContent),
  botao: document.querySelector('#ouvir-tocar').textContent}));
const seek = (page, file, ms) => page.evaluate(([file, ms]) => new Promise(done => {
  const a = tracks.find(t => t.src.endsWith('/' + file));
  a.addEventListener('seeked', () => requestAnimationFrame(() => done()), {once: true}); a.currentTime = ms / 1000;
}), [file, ms]);
const idle = page => page.waitForFunction(() => tracks.every(t => t.paused) && !document.querySelector('#ouvir').hasAttribute('data-tocando'));
const words = (d, u, key) => (key === 'la' ? u.li : u.pj).map(i => d.versiculos[u.n].palavras[i]);

// Every unit of every chapter: its words, its neighbours, the position line, and — paused at
// the midpoint of each word, in both languages — the spoken word with exactly its counterparts.
async function everyUnit(browser) {
  const {page, errors, tap} = await open(browser, 1280, 900);
  assert.equal(await page.locator('#escuta, .escuta-pt').count(), 0, 'Ler sem áudio');
  await page.focus('#tab-reader'); await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'tab-listen');
  await page.waitForSelector('.unidade.atual');
  let total = 0;
  for (const c of chapters) {
    if (c.n !== 1) await tap(`[data-capitulo="${c.n}"]`);
    for (const [k, u] of c.units.entries()) {
      if (k > 0) { await tap('#ouvir-seguinte'); await tap('#ouvir-tocar'); } // advance (autoplays), then stop
      await idle(page);
      const s = await state(page);
      assert.equal(s.lugar, `${c.n},${u.v} · ${k + 1}/${c.units.length}`);
      assert.deepEqual(s.atual, words(c.latim, u, 'la').map(w => w[0]));
      assert.deepEqual(s.antes, k ? words(c.latim, c.units[k - 1], 'la').map(w => w[0]) : []);
      assert.deepEqual(s.depois, k + 1 < c.units.length ? words(c.latim, c.units[k + 1], 'la').map(w => w[0]) : []);
      for (const key of ['la', 'pt']) {
        const d = key === 'la' ? c.latim : c.portugues;
        for (const [i, [word, a, b]] of words(d, u, key).entries()) {
          await seek(page, d.faixa.arquivo, (a + b) / 2);
          const idx = (key === 'la' ? u.li : u.pj)[i], pairs = c.portugues.versiculos[u.n].pares;
          const targets = key === 'la' ? pairs[idx].map(j => c.portugues.versiculos[u.n].palavras[j - 1][0])
            : pairs.flatMap((list, li) => list.includes(idx + 1) ? [c.latim.versiculos[u.n].palavras[li][0]] : []);
          const got = await state(page);
          assert.deepEqual(got.agora, [word], `Gn ${c.n},${u.v} ${key} ${word}`);
          assert.deepEqual(got.marca.sort(), targets.sort(), `Gn ${c.n},${u.v} ${key} ${word}`);
          total++;
        }
      }
    }
    assert(await page.locator('#ouvir-seguinte').isDisabled(), 'última unidade');
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`1280: ${chapters.reduce((n, c) => n + c.units.length, 0)} unidades e ${total} palavras conferidas uma a uma, nos dois sentidos`);
}

// The whole current unit sits between the tabs and the floating bar.
const visible = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => {
  const cur = document.querySelector('.unidade.atual').getBoundingClientRect();
  const bar = document.querySelector('.ouvir-barra').getBoundingClientRect(), tabs = document.querySelector('#main-tabs').getBoundingClientRect();
  done(cur.top >= tabs.bottom - 1 && cur.bottom <= bar.top + 1 ? true : [cur.top, cur.bottom, tabs.bottom, bar.top]);
}))));

async function playing(browser, width, height) {
  const {page, errors, tap} = await open(browser, width, height);
  await tap('#tab-listen'); await page.waitForSelector('.unidade.atual');
  const c = chapters[0];
  const span = (u, key) => { const w = words(key === 'la' ? c.latim : c.portugues, u, key); return [w[0][1], w.at(-1)[2]]; };
  // Layout: three blocks, neighbours faint, the current unit fully visible above the bar.
  const look = await page.evaluate(() => {
    const r = s => document.querySelector(s).getBoundingClientRect(), bar = r('.ouvir-barra'), cur = r('.unidade.atual');
    const rows = [...document.querySelectorAll('.unidade.atual .u')].map(u => [...u.children].map(x => x.getBoundingClientRect()).sort((x, y) => x.top - y.top));
    return {overflow: document.documentElement.scrollWidth > innerWidth, curTop: cur.top, curBottom: cur.bottom, barTop: bar.top,
      barInside: bar.left >= 0 && bar.right <= innerWidth && bar.bottom <= innerHeight,
      faint: [...document.querySelectorAll('.unidade.contexto')].map(e => Number(getComputedStyle(e).opacity)),
      aligned: rows.every(([a, b]) => Math.abs(a.left - b.left) < 1.5 && Math.abs(b.top - a.bottom) < 5)};
  });
  assert(!look.overflow && look.barInside && look.aligned, JSON.stringify(look));
  assert(look.curTop > 0 && look.curBottom < look.barTop, `unidade visível acima da barra ${JSON.stringify(look)}`);
  assert(look.faint.every(o => o < 0.5), 'vizinhas apagadas');
  // ▶ plays the unit and stops at its end, waiting.
  await tap('#ouvir-tocar');
  await page.waitForFunction(() => !tracks[0].paused);
  await page.waitForFunction(() => document.querySelector('#ouvir-tocar').textContent === '↻', null, {timeout: 15000});
  let t = await page.evaluate(() => tracks[0].currentTime * 1000);
  const [, e1] = span(c.units[0], 'la');
  assert(t >= e1 && t <= span(c.units[1], 'la')[0] + 40, `parou no fim da unidade 1 (${t}, ${e1})`);
  await page.waitForTimeout(400); assert(await page.evaluate(() => tracks[0].paused), 'espera');
  // › advances and plays the next unit, which stops at its end too.
  await tap('#ouvir-seguinte');
  await page.waitForFunction(() => !tracks[0].paused);
  assert.equal((await state(page)).lugar, '1,2 · 2/112');
  assert.equal(await visible(page), true, 'unidade inteira visível');
  await page.waitForFunction(() => document.querySelector('#ouvir-tocar').textContent === '↻', null, {timeout: 15000});
  t = await page.evaluate(() => tracks[0].currentTime * 1000);
  assert(t >= span(c.units[1], 'la')[1] && t < span(c.units[2], 'la')[0], `parou no fim da unidade 2 (${t})`);
  // Pause and resume within a unit.
  await tap('#ouvir-tocar'); await page.waitForFunction(() => !tracks[0].paused);
  await tap('#ouvir-tocar'); await idle(page);
  const paused = await page.evaluate(() => tracks[0].currentTime);
  await tap('#ouvir-tocar'); await page.waitForFunction(p => !tracks[0].paused && tracks[0].currentTime >= p, paused);
  // ‹ goes back and plays; touching the faint next unit goes there.
  await tap('#ouvir-anterior'); await page.waitForFunction(() => !tracks[0].paused);
  assert.equal((await state(page)).lugar, '1,1 · 1/112');
  await page.click('.unidade.seguinte'); await page.waitForFunction(() => document.querySelector('.ouvir-lugar').textContent === '1,2 · 2/112');
  // Keyboard → and a swipe to the left both advance.
  await tap('#ouvir-tocar'); await idle(page);
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('.ouvir-lugar').textContent === '1,2 · 3/112');
  await page.evaluate(() => {
    const el = document.querySelector('#ouvir'), r = el.getBoundingClientRect(), y = r.top + r.height / 2;
    el.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerType: 'touch', clientX: r.left + r.width * 0.8, clientY: y}));
    el.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerType: 'touch', clientX: r.left + r.width * 0.2, clientY: y + 5}));
  });
  await page.waitForFunction(() => document.querySelector('.ouvir-lugar').textContent === '1,2 · 4/112');
  assert.equal(await visible(page), true, 'unidade inteira visível');
  // Touching a word of the current unit plays from that word to the unit's end.
  await tap('#ouvir-tocar'); await idle(page);
  const u = c.units[3], third = words(c.latim, u, 'la')[2];
  await page.locator('.unidade.atual .la .w').nth(2).click();
  await page.waitForFunction(() => !tracks[0].paused);
  t = await page.evaluate(() => tracks[0].currentTime * 1000);
  assert(t >= third[1] - 20 && t < third[2], `começou na palavra tocada (${t})`);
  // Portuguese: the large text becomes Latin, the Portuguese voice plays the same unit and stops.
  await tap('[data-lingua="pt"]');
  await page.waitForFunction(() => !tracks[1].paused && tracks[0].paused);
  await page.waitForFunction(() => document.querySelector('#ouvir-tocar').textContent === '↻', null, {timeout: 15000});
  t = await page.evaluate(() => tracks[1].currentTime * 1000);
  assert(t >= span(u, 'pt')[1] && t < span(c.units[4], 'pt')[0], `português parou no fim (${t})`);
  const big = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.atual .la')).fontSize) > 1.3 * parseFloat(getComputedStyle(document.querySelector('.atual .pt')).fontSize));
  assert(big, 'latim em destaque ao ouvir português');
  // Eco: Portuguese → Latin → Portuguese for the chosen language, layout unchanged, then waits.
  await tap('#ouvir-eco');
  await page.evaluate(() => { window.falas = []; new MutationObserver(() => { const f = document.querySelector('#ouvir').dataset.falando; if (falas.at(-1) !== f) falas.push(f); }).observe(document.querySelector('#ouvir'), {attributes: true, attributeFilter: ['data-falando']}); });
  await tap('#ouvir-tocar');
  await page.waitForFunction(() => falas.length >= 3 && document.querySelector('#ouvir-tocar').textContent === '↻' && tracks.every(t => t.paused), null, {timeout: 40000});
  assert.deepEqual(await page.evaluate(() => [falas.slice(0, 3), document.querySelector('#ouvir').dataset.ouvindo]), [['pt', 'la', 'pt'], 'pt']);
  await tap('#ouvir-eco'); await tap('[data-lingua="la"]');
  // Speed applies to both voices.
  await tap('#ouvir-ritmo');
  assert.deepEqual(await page.evaluate(() => [tracks[0].playbackRate, tracks[1].playbackRate]), [0.8, 0.8]);
  // Chapter 2: first unit, audio stopped, language and speed kept.
  await tap('#ouvir-tocar'); await page.waitForFunction(() => !tracks[0].paused);
  await tap('[data-capitulo="2"]');
  await page.waitForFunction(() => document.querySelector('.ouvir-lugar').textContent === '2,1 · 1/83');
  await idle(page);
  // The longest unit (2,4: 9 words) still fits between tabs and bar after moving to it.
  await page.evaluate(() => document.activeElement.blur());
  for (let k = 0; k < 11; k++) await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('.ouvir-lugar').textContent === '2,4 · 12/83');
  assert.equal(await visible(page), true, 'unidade longa inteira visível');
  await tap('#ouvir-tocar'); await idle(page);
  await tap('[data-capitulo="1"]'); await tap('[data-capitulo="2"]');
  await page.waitForFunction(() => document.querySelector('.ouvir-lugar').textContent === '2,1 · 1/83');
  await tap('#ouvir-tocar'); await page.waitForFunction(() => tracks.length === 4 && !tracks[2].paused && tracks[2].playbackRate === 0.8);
  await tap('#tab-reader'); await page.waitForFunction(() => tracks.every(t => t.paused));
  assert.match(await page.innerText('#read-count'), /^0 de 31/);
  await tap('#tab-listen');
  assert.equal((await state(page)).lugar, '2,1 · 1/83', 'volta onde estava');
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`${width}×${height}: layout, parar no fim, ‹ ›, vizinha, teclado, deslizar, palavra, português, eco, ritmo, capítulo e aba: OK`);
}

(async () => {
  const browser = await chromium.launch();
  try {
    await Promise.all([everyUnit(browser), playing(browser, 320, 568), playing(browser, 375, 812), playing(browser, 1280, 900)]);
    const plain = await browser.newPage({javaScriptEnabled: false}); await plain.goto(url.href);
    assert.equal(await plain.locator('.chapter-guide-static details').count(), 31);
    assert.equal(await plain.locator('a[href^="escuta/"][href$=".wav"]').count(), 2 * chapters.length);
    console.log('Sem JS: leitor, 31 apoios e as faixas de cada capítulo em links nativos.');
  } finally { await browser.close(); }
})();
