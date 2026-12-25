// Tests the "Ouvir" tab of the private assembly with the real tracks.
// Usage: node testar.cjs URL
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const url = new URL(process.argv[2]);
assert(url.protocol === 'file:' || url.hostname === '127.0.0.1');
const latim = JSON.parse(fs.readFileSync(path.join(__dirname, 'latim.json'), 'utf8'));
const portugues = JSON.parse(fs.readFileSync(path.join(__dirname, 'portugues.json'), 'utf8'));
const count = d => d.versiculos.reduce((n, v) => n + v.palavras.length, 0);
assert.equal(count(latim), 538);
const ptWords = count(portugues);

async function open(browser, width, height) {
  const page = await browser.newPage({viewport: {width, height}, hasTouch: width < 760,
    colorScheme: width === 375 ? 'dark' : 'light', reducedMotion: width === 375 ? 'reduce' : 'no-preference'});
  page.setDefaultTimeout(8000);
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
const lit = page => page.evaluate(() => ({
  agora: [...document.querySelectorAll('#ouvir .agora')].map(e => e.textContent),
  marca: [...document.querySelectorAll('#ouvir .marca')].map(e => e.textContent),
  atual: [...document.querySelectorAll('#ouvir .verso.atual')].map(e => Number(e.dataset.v))}));
const seek = (page, key, ms) => page.evaluate(([file, ms]) => new Promise(done => {
  const a = tracks.find(t => t.src.endsWith('/' + file));
  a.addEventListener('seeked', () => requestAnimationFrame(() => done()), {once: true}); a.currentTime = ms / 1000;
}), [(key === 'la' ? latim : portugues).faixa.arquivo, ms]);

// Interlinear layout: in every unit both rows start at the same x, sit right on top of
// each other, units on a line never overlap, and verses run on in the same paragraph.
const layout = page => page.evaluate(() => {
  const bad = []; let rows = 0;
  const units = [...document.querySelectorAll('#ouvir .u')];
  units.forEach((u, n) => {
    const [a, b] = [...u.children].map(r => r.getBoundingClientRect()).sort((x, y) => x.top - y.top);
    if (Math.abs(a.left - b.left) > 1 || b.top - a.bottom > 4 || b.top < a.bottom - 4) bad.push(['par', n, a.left, b.left, a.bottom, b.top]);
    const prev = units[n - 1]?.getBoundingClientRect(), box = u.getBoundingClientRect();
    if (prev && Math.abs(prev.top - box.top) < 2) { if (box.left < prev.right - 0.5) bad.push(['sobreposição', n]); } else rows++;
    if (box.right > innerWidth || box.left < 0) bad.push(['fora da tela', n]);
  });
  // A verse may start on a new line only when its number and first unit did not fit.
  const right = document.querySelector('#ouvir .texto').getBoundingClientRect().right;
  let joined = 0;
  for (let v = 1; v < 31; v++) {
    const end = [...document.querySelectorAll(`#ouvir [data-v="${v}"] .u`)].at(-1).getBoundingClientRect();
    const num = document.querySelector(`#ouvir [data-v="${v + 1}"] .num`).getBoundingClientRect();
    const start = document.querySelector(`#ouvir [data-v="${v + 1}"] .u`).getBoundingClientRect();
    if (Math.abs(end.top - start.top) < 2) joined++;
    else if (end.right + (start.right - num.left) + 12 < right) bad.push(['quebra forçada antes de', v + 1, end.right, start.right - num.left, right]);
    if (Math.abs(num.top - start.top) > 8) bad.push(['número separado do versículo', v + 1]);
  }
  return {bad, units: units.length, rows, joined};
});

// Every word of both tracks, paused at its midpoint: the spoken word and exactly its correspondences.
async function everyWord(browser) {
  const {page, errors, tap} = await open(browser, 1280, 900);
  assert.equal(await page.locator('#escuta, .escuta-pt').count(), 0, 'Ler sem áudio');
  await page.focus('#tab-reader'); await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'tab-listen');
  await page.waitForSelector('#ouvir .verso');
  assert.equal(await page.locator('#ouvir .verso').count(), 31);
  assert.equal(await page.locator('#ouvir .la .w').count(), 538);
  assert.equal(await page.locator('#ouvir .pt .w').count(), ptWords);
  assert.deepEqual(await lit(page), {agora: [], marca: [], atual: []});
  const units = portugues.versiculos.reduce((n, v) => n + new Set(v.pares.map(String)).size, 0);
  for (const key of ['la', 'pt']) {
    if (key === 'pt') await tap('[data-lingua="pt"]');
    const l = await layout(page);
    assert.deepEqual(l.bad, [], `interlinear ${key}`);
    assert.equal(l.units, units); assert(l.joined > 0);
  }
  await tap('[data-lingua="la"]');
  for (const key of ['la', 'pt']) {
    if (key === 'pt') await tap('[data-lingua="pt"]');
    const big = await page.evaluate(k => {
      const size = s => parseFloat(getComputedStyle(document.querySelector(`#ouvir ${s}`)).fontSize);
      return k === 'la' ? size('.pt') > size('.la') * 1.3 : size('.la') > size('.pt') * 1.3;
    }, key);
    assert(big, `predominância ao ouvir ${key}`);
    const spoken = key === 'la' ? latim : portugues, other = key === 'la' ? portugues : latim;
    for (const [n, v] of spoken.versiculos.entries()) {
      for (const [i, [word, s, e]] of v.palavras.entries()) {
        await seek(page, key, (s + e) / 2);
        const pairs = portugues.versiculos[n].pares;
        const targets = key === 'la' ? pairs[i].map(j => other.versiculos[n].palavras[j - 1][0])
          : pairs.flatMap((list, k) => list.includes(i + 1) ? [other.versiculos[n].palavras[k][0]] : []);
        const got = await lit(page);
        assert.deepEqual(got.agora, [word], `${key} ${v.v}:${i + 1}`);
        assert.deepEqual(got.marca.sort(), targets.sort(), `${key} ${v.v}:${i + 1} ${word}`);
        assert.deepEqual(got.atual, [v.v]);
      }
    }
  }
  // Independent spot checks of the alignment (not derived from the data files).
  await tap('[data-lingua="la"]');
  const at = async (key, v, i) => {
    const w = (key === 'la' ? latim : portugues).versiculos[v - 1].palavras[i - 1];
    await seek(page, key, (w[1] + w[2]) / 2); return (await lit(page)).marca;
  };
  assert.deepEqual(await at('la', 1, 5), ['(o)', 'céu,']);
  assert.deepEqual(await at('la', 3, 6), ['fez-se']);
  assert.deepEqual(await at('la', 7, 11), ['daquelas,']);
  assert.deepEqual(await at('la', 26, 3), ['Façamos']);
  assert.deepEqual(await at('la', 31, 11), ['fez-se']);
  await tap('[data-lingua="pt"]');
  assert.deepEqual(await at('pt', 3, 8), ['facta', 'est']);
  assert.deepEqual(await at('pt', 9, 18), ['árida.']);
  assert.equal(await page.locator('#ouvir .pt .acrescimo').count(), (portugues.versiculos.flatMap(v => v.palavras).filter(([w]) => /[()]/.test(w)).length)); // every word of an addition carries a parenthesis
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`1280: ${538 + ptWords} palavras conferidas uma a uma, nos dois sentidos`);
}

async function playing(browser, width, height) {
  const {page, errors, tap} = await open(browser, width, height);
  await tap('#tab-listen'); await page.waitForSelector('#ouvir .verso');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const l = await layout(page);
  assert.deepEqual(l.bad, [], `interlinear ${width}`);
  const bar = await page.locator('.ouvir-barra').boundingBox();
  assert(bar.x >= 0 && bar.x + bar.width <= width && bar.y + bar.height <= height);
  await tap('#ouvir-tocar');
  await page.waitForFunction(() => tracks[0].currentTime > 1.2);
  assert.deepEqual((await lit(page)).atual, [1]);
  assert(await page.evaluate(() => document.querySelector('#ouvir').hasAttribute('data-tocando')));
  // Switching language while playing continues from the same verse in the other voice.
  await tap('#ouvir [data-verso="9"]');
  await page.waitForFunction(() => tracks[0].currentTime > 58.2 && !tracks[0].paused);
  await tap('[data-lingua="pt"]');
  await page.waitForFunction(() => !tracks[1].paused && tracks[0].paused);
  await page.waitForFunction(() => document.querySelector('#ouvir .verso.atual')?.dataset.v === '9');
  const box = await page.locator('#ouvir .verso.atual').boundingBox();
  assert(box.y < height * .75, `versículo atual visível (${box.y})`);
  // Touching a large (Latin) word starts the Portuguese voice at its earliest counterpart.
  await page.locator('#ouvir [data-v="10"] .la .w').nth(8).click(); // Mária → Mares
  await page.waitForFunction(() => document.querySelector('#ouvir .pt .agora')?.textContent === 'Mares.');
  // Speed cycles 1 → 0,8 → 0,65 → 1 for both voices.
  await tap('#ouvir-ritmo');
  assert.deepEqual(await page.evaluate(() => [tracks[0].playbackRate, tracks[1].playbackRate]), [0.8, 0.8]);
  await tap('#ouvir-tocar'); await page.waitForFunction(() => tracks.every(t => t.paused));
  await page.waitForFunction(() => !document.querySelector('#ouvir').hasAttribute('data-tocando'));
  await tap('#ouvir-tocar'); await page.waitForFunction(() => !tracks[1].paused);
  await tap('#tab-reader'); await page.waitForFunction(() => tracks.every(t => t.paused));
  assert.equal(await page.locator('#reader-text .escuta-pt, #reader-text .agora').count(), 0);
  assert.match(await page.innerText('#read-count'), /^0 de 31/);
  await tap('#tab-listen');
  assert.equal(await page.locator('#ouvir .verso').count(), 31, 'sem reconstruir');
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`${width}×${height}: interlinear (${l.rows} linhas, ${l.joined} emendas), tocar, trocar de voz, tocar na tradução, ritmo, pausa e troca de aba: OK`);
}

(async () => {
  const browser = await chromium.launch();
  try {
    await Promise.all([everyWord(browser), playing(browser, 320, 550), playing(browser, 375, 812), playing(browser, 1280, 900)]);
    const plain = await browser.newPage({javaScriptEnabled: false}); await plain.goto(url.href);
    assert.equal(await plain.locator('.chapter-guide-static details').count(), 31);
    assert.equal(await plain.locator('a[href^="escuta/"][href$=".wav"]').count(), 2);
    console.log('Sem JS: leitor, 31 apoios e as duas faixas em links nativos.');
  } finally { await browser.close(); }
})();
