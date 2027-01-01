// Tests the "Ouvir" tab (one breath unit at a time) of the private assembly with the real tracks.
// Usage: node testar.cjs URL
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const url = new URL(process.argv[2]);
assert(url.protocol === 'file:' || url.hostname === '127.0.0.1');
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'));
const chapters = read('capitulos.json').map(c => ({n: c.capitulo, dir: c.pasta, latim: read(`${c.pasta}/latim.json`), portugues: read(`${c.pasta}/portugues.json`), unidades: read(`${c.pasta}/unidades.json`)}));
const count = d => d.versiculos.reduce((n, v) => n + v.palavras.length, 0);
assert.deepEqual(chapters.map(c => c.n), [1, 2, 3]);
assert.deepEqual(chapters.map(c => count(c.latim)), [538, 426, 457]);
assert.deepEqual(chapters.map(c => count(c.portugues)), [668, 550, 572]);
// Units derived independently from the data files: verse, Latin and Portuguese word positions.
for (const c of chapters) {
  c.units = [];
  const iso = read(`${c.dir}/isotopica.json`).versiculos;
  c.unidades.versiculos.forEach((u, n) => {
    const la = c.latim.versiculos[n], pt = c.portugues.versiculos[n];
    // Compare the recorded pairs to the translation, not just to the embedded pair table.
    assert.equal(iso[n].v, la.v);
    let next = 1;
    const pairs = iso[n].segmentos.flatMap(([indexes, text]) => {
      const positions = text.split(/\s+/).map(() => next++);
      return [indexes].flat().map(i => [i, positions]);
    });
    assert.deepEqual(pairs, pt.pares.map((positions, i) => [i + 1, positions]), `Gn ${c.n},${la.v}`);
    const b = [...u.inicios, la.palavras.length + 1];
    for (let k = 0; k + 1 < b.length; k++) {
      const li = []; for (let i = b[k] - 1; i < b[k + 1] - 1; i++) li.push(i);
      const pj = [...new Set(li.flatMap(i => pt.pares[i].map(j => j - 1)))].sort((x, y) => x - y);
      c.units.push({n, v: la.v, li, pj});
    }
  });
}
assert.deepEqual(chapters.map(c => c.units.length), [112, 83, 102]);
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

// Every displayed step (a unit, or a part of one on narrow screens), walked with › and stopped.
// Returns, per chapter, the Latin and Portuguese words of each step and its position line.
async function walk(page, tap, n, each) {
  if (n !== 1) await tap(`[data-capitulo="${n}"]`);
  const steps = [];
  for (let k = 0; ; k++) {
    if (k > 0) { await tap('#ouvir-seguinte'); await tap('#ouvir-tocar'); } // advance (autoplays), then stop
    await idle(page);
    const s = await page.evaluate(() => {
      const cur = document.querySelector('.unidade.atual');
      const tops = [...cur.querySelectorAll('.u')].map(u => Math.round(u.getBoundingClientRect().top));
      return {la: [...cur.querySelectorAll('.la .w')].map(e => e.textContent), pt: [...cur.querySelectorAll('.pt .w')].map(e => e.textContent),
        lugar: document.querySelector('.ouvir-lugar').textContent, fit: Number(cur.style.getPropertyValue('--fit') || 1),
        segs: tops.length, oneLine: new Set(tops).size === 1, overflow: cur.scrollWidth > cur.clientWidth + 1,
        navFits: [...document.querySelectorAll('.ouvir-capitulos, .ouvir-capitulos > button, .ouvir-lugar')]
          .every(e => e.scrollWidth <= e.clientWidth + 1),
        ctxOneLine: [...document.querySelectorAll('.unidade.contexto')].every(c => new Set([...c.querySelectorAll('.u')].map(u => Math.round(u.getBoundingClientRect().top))).size <= 1),
        last: document.querySelector('#ouvir-seguinte').disabled};
    });
    steps.push(s);
    if (each) await each(s, k);
    if (s.last) break;
  }
  return steps;
}
// Steps reproduce each chapter's words in order; parts of one unit are consecutive and numbered.
function checkSteps(c, steps, label, key = 'la') {
  const la = c.latim.versiculos.flatMap(v => v.palavras.map(w => w[0])), pt = c.portugues.versiculos.flatMap(v => v.palavras.map(w => w[0]));
  assert.deepEqual(steps.flatMap(s => s.la), la, `${label}: latim completo e em ordem`);
  assert.deepEqual(steps.flatMap(s => s.pt), pt, `${label}: português completo e em ordem`);
  for (const s of steps) {
    assert(s.oneLine && !s.overflow, `${label}: uma linha só em ${s.lugar}`);
    assert(s.ctxOneLine, `${label}: vizinhas em uma linha em ${s.lugar}`);
    assert(s.navFits, `${label}: cabeçalho em ${s.lugar}`);
    assert(s.fit >= 0.72 - 1e-6 || s.segs === 1, `${label}: fonte reduzida demais em ${s.lugar} (${s.fit})`);
  }
  const units = steps.map(s => s.lugar.match(/· (\d+)\/(\d+)(?: · (\d+)\/(\d+))?$/));
  assert(units.every(Boolean));
  assert.deepEqual([...new Set(units.map(m => Number(m[1])))], c.units.map((_, i) => i + 1), `${label}: todas as unidades, em ordem`);
  units.forEach((m, i) => { if (m[3]) assert.equal(Number(units[i - Number(m[3]) + 1][1]), Number(m[1]), `${label}: partes seguidas`); });
  // Cuts between parts of one unit: how many fall where the speaking voice pauses (>= 150 ms).
  const d = key === 'la' ? c.latim : c.portugues, times = d.versiculos.flatMap(v => v.palavras);
  let at = 0, cuts = 0, paused = 0;
  steps.forEach((s, i) => {
    at += s[key].length;
    if (units[i + 1]?.[3] && Number(units[i + 1][3]) > 1) { cuts++; if (times[at][1] - times[at - 1][2] >= 150) paused++; }
  });
  return {extra: steps.length - c.units.length, cuts, paused};
}

// One line on every screen, in both languages: walk all steps of all chapters.
async function oneLine(browser, width, height) {
  const {page, errors, tap} = await open(browser, width, height);
  await tap('#tab-listen'); await page.waitForSelector('.unidade.atual');
  const extra = [];
  for (const key of ['la', 'pt']) {
    await tap(`[data-lingua="${key}"]`);
    for (const c of chapters) {
      if (c.n === 1 && key === 'pt') await tap('[data-capitulo="1"]');
      const steps = await walk(page, tap, c.n === 1 && key === 'la' ? 1 : c.n);
      extra.push(checkSteps(c, steps, `${width} ${key} Gn ${c.n}`, key));
      await page.waitForSelector('.saindo', {state:'detached'});
      assert(await page.evaluate(() => {
        const rolls = [...document.querySelectorAll('.volta')].map(el => el.getBoundingClientRect().height);
        return rolls[0] > rolls[1] && document.querySelectorAll('#ouvir > *').length === 3;
      }), 'no fim do capítulo o papel se acumula no rolo superior');
    }
  }
  assert.deepEqual(errors, []);
  await page.close();
  const sum = f => extra.reduce((n, x) => n + x[f], 0);
  const parts = start => extra.slice(start, start + chapters.length).map(x => x.extra).join('+');
  console.log(`${width}×${height}: todas as telas em uma linha, nas duas línguas (partes extras: latim ${parts(0)}, português ${parts(chapters.length)}; cortes em pausa: ${sum('paused')}/${sum('cuts')})`);
}

// Every word, paused at its midpoint, in both languages: the spoken word and exactly its counterparts.
async function everyWord(browser) {
  const {page, errors, tap} = await open(browser, 1280, 900);
  assert.equal(await page.locator('#escuta, .escuta-pt').count(), 0, 'Ler sem áudio');
  await page.focus('#tab-reader'); await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'tab-listen');
  await page.waitForSelector('.unidade.atual');
  let total = 0;
  for (const c of chapters) {
    // Word positions in chapter order: [verse index, word index].
    const where = key => (key === 'la' ? c.latim : c.portugues).versiculos.flatMap((v, n) => v.palavras.map((w, i) => [n, i, w]));
    const seq = {la: where('la'), pt: where('pt')}, next = {la: 0, pt: 0};
    const steps = await walk(page, tap, c.n, async s => {
      for (const key of ['la', 'pt']) {
        const d = key === 'la' ? c.latim : c.portugues;
        for (const word of s[key]) {
          const [n, i, [w, a, b]] = seq[key][next[key]++];
          assert.equal(word, w);
          await seek(page, d.faixa.arquivo, (a + b) / 2);
          const pairs = c.portugues.versiculos[n].pares;
          const targets = key === 'la' ? pairs[i].map(j => c.portugues.versiculos[n].palavras[j - 1][0])
            : pairs.flatMap((list, li) => list.includes(i + 1) ? [c.latim.versiculos[n].palavras[li][0]] : []);
          const got = await state(page);
          assert.deepEqual(got.agora, [w], `Gn ${c.n},${n + 1} ${key} ${w}`);
          assert.deepEqual(got.marca.sort(), targets.sort(), `Gn ${c.n},${n + 1} ${key} ${w}`);
          total++;
        }
      }
    });
    checkSteps(c, steps, `1280 Gn ${c.n}`);
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`1280: ${total} palavras conferidas uma a uma, nos dois sentidos`);
}

// Derive every compartment independently from the TSV sources, not from the assembly.
function inventory() {
  const lines = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8').trimEnd().split(/\r?\n/);
  return lines('editorial/livros.tsv').map(line => {
    const [id, title] = line.split('\t'), rolls = [];
    for (const row of lines(`corpus/vulgate/${id}.txt`)) {
      const [c, v, text] = row.split('\t');
      if (rolls.at(-1)?.chapter !== +c) rolls.push({chapter:+c, first:+v, verses:0, words:0});
      rolls.at(-1).verses++; rolls.at(-1).words += text.trim().split(/\s+/).length;
    }
    return {id, title, rolls};
  });
}
async function library(browser, width, height) {
  const {page, tap, errors} = await open(browser, width, height);
  await tap('#tab-listen'); await tap('#ouvir-estante');
  const books = inventory(), rolls = books.flatMap(b => b.rolls);
  assert.deepEqual(await page.evaluate(() => JSON.parse(document.getElementById('estante-livros').textContent)), books);
  assert.deepEqual([books.length, rolls.length, rolls.reduce((n, r) => n + r.words, 0)], [73, 1334, 612431]);
  assert.deepEqual(await page.locator('.caixa').evaluateAll(items => items.map(item =>
    [item.dataset.livro, item.querySelector('.secao').getAttribute('aria-label'), Number(item.querySelector('small').textContent),
      [...item.querySelectorAll('.nicho')].map(r => Number(r.dataset.rolo))])),
    books.map(b => [b.id, `${b.title}, ${b.rolls.length} capítulo${b.rolls.length === 1 ? '' : 's'}`,
      b.rolls.length, b.rolls.map(r => r.chapter)]));
  assert.deepEqual(await page.locator('.caixaria').evaluateAll(groups => groups.map(g => g.querySelectorAll('.secao').length)), [46, 27]);
  const volume = id => `.secao[data-livro="${id}"]`;
  const overview = '#estante-livros-todos', drawer = '#estante-rolos';
  const landed = () => page.waitForFunction(() => !document.getElementById('estante-movel').getAnimations().length);
  const closed = async () => { await page.waitForSelector(drawer, {state:'hidden'}); await landed(); };
  const openVolume = async id => {
    await tap(volume(id)); await page.waitForSelector(drawer); await landed();
    assert.equal(await page.textContent('#estante-livro'), books.find(b => b.id === id).title);
  };
  assert(await page.isHidden(drawer));
  const packing = await page.locator(overview).evaluate(wall => {
    const full = line => {
      const row = line.getBoundingClientRect();
      let edge = row.left;
      for (const el of line.children) {
        const r = el.getBoundingClientRect();
        if (Math.abs(edge - r.left) > 1 || r.width < 4 || r.height < 8) return false;
        edge = r.right;
      }
      return Math.abs(edge - row.right) <= 1;
    };
    const area = id => {
      const box = wall.querySelector(`.caixa[data-livro="${id}"]`);
      return box.clientWidth * box.clientHeight;
    };
    const tiled = [...wall.querySelectorAll('.caixaria')].every(group => {
      const bounds = group.getBoundingClientRect(), rects = [...group.children].map(el => el.getBoundingClientRect());
      return rects.every((r, i) => r.left >= bounds.left - 1 && r.top >= bounds.top - 1 && r.right <= bounds.right + 1 &&
        r.bottom <= bounds.bottom + 1 && rects.slice(i+1).every(s => Math.min(r.right,s.right) - Math.max(r.left,s.left) < 1 ||
          Math.min(r.bottom,s.bottom) - Math.max(r.top,s.top) < 1)) &&
        Math.abs(rects.reduce((sum,r) => sum + r.width*r.height, 0) / (bounds.width*bounds.height) - 1) < .001;
    });
    return {filled:tiled && [...wall.querySelectorAll('.rolos > div')].every(full),
      overflow:wall.scrollWidth > wall.clientWidth, height:wall.scrollHeight - wall.clientHeight,
      ratio:area('Psalmi') / area('Genesis'), single:area('Judæ') / area('Genesis')};
  });
  assert(packing.filled && !packing.overflow && packing.ratio > 2 && packing.ratio < 4 && packing.single < .25, JSON.stringify(packing));
  if (width >= 1280) {
    assert.equal(packing.height, 0, 'os 1.334 rolos na mesma tela');
    assert(await page.isHidden('#estante-distancia'));
  } else {
    await tap('#estante-distancia');
    assert(await page.locator(overview).evaluate(wall => {
      const frame = wall.getBoundingClientRect(), rolls = [...wall.querySelectorAll('.nicho')];
      return rolls.length === 1334 && rolls.every(el => {
        const r = el.getBoundingClientRect();
        return r.width > 2 && r.height > 2 && r.top >= frame.top && r.bottom <= frame.bottom &&
          r.left >= frame.left && r.right <= frame.right;
      });
    }), 'com a lupa, cada um dos 1.334 nichos fica dentro da tela');
    await tap(volume('Psalmi'));
    assert(await page.isHidden('#estante-distancia'));
    assert.equal(await page.locator('#nichos .nicho').count(), 150);
    await page.keyboard.press('Escape'); await closed();
    await tap('#estante-distancia');
    assert.equal(await page.locator(overview).evaluate(w => w.scrollHeight - w.clientHeight), packing.height);
    await page.keyboard.press('Home');
  }
  await page.keyboard.press('ArrowDown');
  assert.notEqual(await page.evaluate(() => document.activeElement.dataset.livro), 'Genesis');
  await page.keyboard.press('End');
  const last = await page.evaluate(() => document.activeElement.dataset.livro);
  assert.equal(last, books.at(-1).id);
  const top = await page.locator(overview).evaluate(e => e.scrollTop);
  await page.keyboard.press('Enter');
  await page.waitForSelector('#nichos .nicho');
  await page.keyboard.press('Escape'); await closed();
  assert.equal(await page.evaluate(() => document.activeElement.dataset.livro), last);
  assert.equal(await page.locator(overview).evaluate(e => e.scrollTop), top, 'retorno à mesma prateleira');
  // Keep the same rolls, positions and neighbours through an interrupted zoom.
  await page.keyboard.press('Home');
  await page.locator(volume('Regum 1')).scrollIntoViewIfNeeded();
  const zoom = await page.evaluate(() => {
    const world = document.getElementById('estante-movel');
    const origin = document.querySelector('.secao[data-livro="Regum 1"]');
    const rolls = [...world.querySelectorAll('.nicho')];
    const sample = () => rolls.map(el => el.getBoundingClientRect());
    const same = (a,b) => a.every((r,i) => Math.abs(r.x-b[i].x) < 1 && Math.abs(r.y-b[i].y) < 1 && Math.abs(r.width-b[i].width) < 1);
    const freeze = t => {
      const [a] = world.getAnimations(); a.pause(); a.currentTime = a.effect.getTiming().duration*t;
      return sample();
    };
    const before = sample(); origin.click();
    const start = freeze(0), mid = freeze(.36), k = mid[0].width / before[0].width;
    const uniform = mid.every((r,i) => Math.abs((r.x-mid[0].x) - k*(before[i].x-before[0].x)) < 1 &&
      Math.abs((r.y-mid[0].y) - k*(before[i].y-before[0].y)) < 1 && Math.abs(r.height - k*before[i].height) < 1);
    document.getElementById('estante-voltar').click();
    const back = freeze(0);
    return [same(before,start), k > 1, uniform, same(mid,back), rolls.every(r => r.isConnected)];
  });
  assert.deepEqual(zoom, [true,true,true,true,true], 'uma única transformação para os 1.334 rolos');
  await page.evaluate(() => document.getElementById('estante-movel').getAnimations()[0].finish());
  await closed();
  await page.emulateMedia({reducedMotion:'reduce'});
  const issues = await page.evaluate(recorded => {
    const all = JSON.parse(document.getElementById('estante-livros').textContent), issues = [];
    const volumes = document.querySelectorAll('.secao');
    for (const [n, b] of all.entries()) {
      const button = volumes[n];
      if (button.scrollWidth > button.clientWidth + 1 || button.clientWidth < 44 || button.clientHeight < 44) issues.push(`seção: ${b.id}`);
      button.click();
      if (document.querySelector('#estante-livro').textContent !== b.title || document.querySelector('#estante-movel').getAnimations().length) issues.push(`zoom: ${b.id}`);
      const cells = [...document.querySelectorAll('#nichos button')];
      if (cells.length !== b.rolls.length || document.querySelector('#estante-capitulo').length !== cells.length) issues.push(b.id);
      const dialog = document.getElementById('estante');
      if (dialog.scrollWidth > dialog.clientWidth || dialog.scrollHeight > dialog.clientHeight + 1) issues.push(`overflow: ${b.id}`);
      const grid = document.getElementById('nichos');
      if (grid.parentElement !== button.parentElement || grid.inert || (cells.length >= 7 && grid.childElementCount < 2)) issues.push(`caixa: ${b.id}`);
      if (b.id === 'Regum 1' || b.id === 'Regum 2') {
        const frame = document.getElementById('estante-livros-todos').getBoundingClientRect();
        const visible = [...document.querySelectorAll('.caixa:not(.aberta) .nicho')].some(el => {
          const r = el.getBoundingClientRect();
          return Math.min(frame.right,r.right)-Math.max(frame.left,r.left)>6 && Math.min(frame.bottom,r.bottom)-Math.max(frame.top,r.top)>6;
        });
        if (!visible || grid.childElementCount < 3) issues.push(`vizinhos: ${b.id}`);
      }
      cells.forEach((el, i) => {
        const r = b.rolls[i], d = parseFloat(el.style.flexGrow) - 50;
        const rect = el.getBoundingClientRect(), label = el.querySelector('.etiqueta'), plate = label.getBoundingClientRect();
        if (Math.abs(d*d - 540 - 5.8*r.words) > .15 || plate.width > rect.width + 1 || plate.height > rect.height + 1 ||
            label.textContent !== String(r.chapter) || Boolean(el.querySelector('i')) !== (b.id === 'Genesis' && recorded.includes(r.chapter))) issues.push(`${b.id} ${r.chapter}`);
      });
      document.getElementById('estante-voltar').click();
    }
    return issues;
  }, chapters.map(c => c.n));
  assert.deepEqual(issues, []);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await openVolume('Psalmi');
  await page.selectOption('#estante-capitulo', '118');
  assert.match(await page.textContent('#estante-detalhe'), /176 versículos · 1\.801 palavras/);
  assert(await page.isHidden('#estante-ouvir'));
  const selected = '#nichos [aria-pressed=true]';
  await page.focus(selected); await page.keyboard.press('ArrowRight');
  assert.equal(await page.inputValue('#estante-capitulo'), '119');
  await page.keyboard.press('ArrowDown'); assert(Number(await page.inputValue('#estante-capitulo')) > 119);
  await page.keyboard.press('End'); assert.equal(await page.inputValue('#estante-capitulo'), '150');
  await page.keyboard.press('Escape'); await closed();
  assert.equal(await page.evaluate(() => document.activeElement.dataset.livro), 'Psalmi');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'ouvir-estante');
  assert.match((await state(page)).lugar, /^1,1 · 1\/112/);
  await tap('#ouvir-estante'); assert(await page.isHidden(drawer));
  await openVolume('Psalmi');
  assert.equal(await page.inputValue('#estante-capitulo'), '150', 'lembra a escolha na sessão');
  await tap('#estante-voltar'); await closed();
  await openVolume('Machabæorum 1');
  await page.selectOption('#estante-capitulo', '5'); await tap('#estante-ler');
  await page.waitForFunction(() => document.getElementById('chapter-title').textContent === '1 Macabeus · 5');
  await page.waitForSelector('#view-reader:not([hidden])');
  await tap('#tab-listen'); await tap('#ouvir-estante');
  await openVolume('Genesis');
  await page.selectOption('#estante-capitulo', '4');
  assert(await page.isHidden('#estante-ouvir'));
  for (const c of chapters.slice(1)) {
    await tap(`#nichos [data-rolo="${c.n}"]`); await tap('#estante-ouvir');
    await page.waitForFunction(file => tracks.some(t => !t.paused && t.src.endsWith('/' + file)), c.latim.faixa.arquivo);
    assert((await state(page)).lugar.startsWith(`${c.n},1 · 1/${c.units.length}`));
    await tap('#ouvir-estante'); await idle(page);
    assert(await page.isHidden(drawer)); await openVolume('Genesis');
    assert.equal(await page.inputValue('#estante-capitulo'), String(c.n));
  }
  await tap('#estante-fechar'); assert(await page.isHidden('#estante'));
  assert.deepEqual(errors, []); await page.close();
  console.log(`${width}×${height}: estante, 73 livros e 1.334 nichos, medidas, teclado, Ler e Ouvir: OK`);
}

// Inspect a turn at a fixed animation time, independent of the machine's frame rate.
async function winding(browser) {
  const {page, tap, errors} = await open(browser, 1280, 900);
  await tap('#tab-listen'); await page.waitForSelector('.unidade.atual');
  const heights = () => page.evaluate(() => [...document.querySelectorAll('.volta')].map(e => e.getBoundingClientRect().height));
  const initial = await heights();
  assert(initial[0] < initial[1]);
  for (const direction of [1, -1]) {
    const motion = await page.evaluate(d => {
      const root = document.querySelector('.pergaminho');
      const offset = selector => new DOMMatrixReadOnly(getComputedStyle(root.querySelector(selector)).transform).m42;
      document.querySelector(d > 0 ? '#ouvir-seguinte' : '#ouvir-anterior').click();
      for (const a of root.getAnimations({subtree:true})) { a.pause(); a.currentTime = a.effect.getTiming().duration * .3; }
      return ['.atual', '.pautas i', '.folha .fibra', '.superior .fibra', '.inferior .fibra'].map(offset);
    }, direction);
    const [ink, lines, sheet, upper, lower] = motion;
    assert(ink * direction > 0 && upper * direction < 0 && lower * direction < 0, 'sentido de enrolamento');
    assert(Math.abs(sheet - ink) < 1 && Math.abs(lines - ink) < 1, 'a escrita e as vinhetas acompanham o papel');
    await page.evaluate(() => document.querySelector('.pergaminho').getAnimations({subtree:true}).forEach(a => a.finish()));
    await page.waitForSelector('.saindo', {state:'detached'});
    const h = await heights();
    if (direction > 0) assert(h[0] > initial[0] && h[1] < initial[1]);
    else assert.deepEqual(h, initial);
  }
  await page.evaluate(() => {
    for (const id of ['seguinte','seguinte','anterior','seguinte']) document.getElementById('ouvir-' + id).click();
  });
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForSelector('.saindo', {state:'detached'});
  assert.match((await state(page)).lugar, /· 3\/112$/);
  assert.deepEqual(await page.evaluate(() => {
    document.querySelector('#ouvir-anterior').click();
    return [document.querySelector('#ouvir').children.length, document.querySelector('.pergaminho').getAnimations({subtree:true}).length];
  }), [3, 0], 'três posições sem animação com movimento reduzido');
  assert.deepEqual(errors, []);
  await page.close();
  console.log('Pergaminho: avanço, volta, espessuras, escrita solidária ao papel, inversão rápida e movimento reduzido: OK');
}

// The whole current unit sits between the tabs and the floating bar.
const visible = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => {
  const cur = document.querySelector('.unidade.atual').getBoundingClientRect();
  const bar = document.querySelector('.ouvir-barra').getBoundingClientRect(), tabs = document.querySelector('#main-tabs').getBoundingClientRect();
  done(cur.top >= tabs.bottom - 1 && cur.bottom <= bar.top + 1 ? true : [cur.top, cur.bottom, tabs.bottom, bar.top]);
}))));

// Other translations, read here straight from versoes.json and versoes/*.txt: independent of Montar.hs.
const versionMeta = read('versoes.json');
function parseVersion(file) {
  const out = {};
  for (const line of fs.readFileSync(path.join(__dirname, file), 'utf8').split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [ref, txt] = line.split('\t'), [c, v] = ref.split(':').map(Number);
    let last = 0;
    (out[c] ??= [])[v - 1] = txt.split(' | ').map(p => {
      const m = p.match(/^\{([\d,]+)\} (.*)$/s), labels = m ? m[1].split(',').map(Number) : [last + 1];
      last = Math.max(...labels);
      return [labels, m ? m[2] : p];
    });
  }
  return out;
}
const publicVersions = Object.fromEntries(versionMeta.filter(v => v.arquivo).map(v => [v.id, parseVersion(v.arquivo)]));
// What the leaf should show for a unit: its pieces, with “ … ” where the translation splits it.
const excerpt = (pieces, k) => {
  const mine = pieces.map((p, i) => [i, p[1]]).filter(([i]) => pieces[i][0].includes(k));
  return mine.map(([i, t], j) => (j ? (i > mine[j - 1][0] + 1 ? ' … ' : ' ') : '') + t).join('');
};
for (const c of chapters) {
  c.units.forEach((u, i) => { u.k = c.units.slice(0, i).filter(x => x.v === u.v).length + 1; });
  for (const [id, data] of Object.entries(publicVersions)) c.unidades.versiculos.forEach((x, n) => {
    const pieces = data[c.n]?.[n];
    assert(pieces, `${id}: falta Gn ${c.n},${x.v}`);
    assert.deepEqual([...new Set(pieces.flatMap(p => p[0]))].sort((a, b) => a - b), x.inicios.map((_, k) => k + 1), `${id}: unidades de Gn ${c.n},${x.v}`);
  });
}

async function versions(browser, width, height) {
  const {page, errors, tap} = await open(browser, width, height);
  await tap('#tab-listen'); await page.waitForSelector('.unidade.atual');
  const shown = await page.evaluate(() => JSON.parse(document.getElementById('escuta-versoes').textContent).map(v => v.id));
  const expected = versionMeta.map(v => v.id).filter(id => id !== 'matos-soares' || shown.includes(id));
  assert.deepEqual(shown, expected, 'versões na ordem de versoes.json');
  assert.equal(shown[0], 'isotopica');
  assert.equal(await page.textContent('#ouvir-versoes'), `Outras traduções (${shown.length - 1})`);
  const state = () => page.evaluate(() => {
    const p = document.getElementById('versoes'), r = p.getBoundingClientRect(), line = document.querySelector('.unidade.atual');
    const host = document.getElementById('ouvir').getBoundingClientRect(), top = host.top + line.offsetTop;
    return {hidden: p.hidden, mode: p.dataset.modo, side: p.dataset.lado, title: p.querySelector('h2').textContent,
      latim: p.querySelector('.versoes-latim').textContent, expanded: document.getElementById('ouvir-versoes').getAttribute('aria-expanded'),
      items: [...p.querySelectorAll('.versoes-lista li')].map(li => [li.dataset.versao, li.querySelector('.texto').textContent.replace(/\s+/g, ' ').trim(), li.querySelector('.texto').lang]),
      marked: [...p.querySelectorAll('.versoes-lista mark')].length,
      rect: [r.top, r.bottom, r.left, r.right], line: [top, top + line.offsetHeight],
      bar: document.querySelector('.ouvir-barra').getBoundingClientRect().top, width: innerWidth,
      focus: document.activeElement.id || document.activeElement.className};
  });
  const fits = s => s.rect[2] >= 0 && s.rect[3] <= s.width && s.rect[1] <= s.bar + 1 &&
    (s.side === 'sobre' || s.rect[1] <= s.line[0] + 1 || s.rect[0] >= s.line[1] - 1);
  // Keyboard: the button opens the leaf; Esc closes it and returns the focus.
  await page.focus('#ouvir-versoes'); await page.keyboard.press('Enter');
  let s = await state();
  assert(!s.hidden && s.mode === 'pinned' && s.expanded === 'true' && fits(s), JSON.stringify(s));
  await page.keyboard.press('Escape'); s = await state();
  assert(s.hidden && s.expanded === 'false' && s.focus === 'ouvir-versoes', JSON.stringify(s));
  await tap('#ouvir-versoes');
  // Every unit of every chapter, in order: each version shows exactly its aligned pieces.
  let units = 0, split = 0;
  for (const c of chapters) {
    const seen = new Set();
    await walk(page, tap, c.n, async step => {
      const m = step.lugar.match(/· (\d+)\/\d+/), u = c.units[Number(m[1]) - 1];
      if (seen.has(u)) return; seen.add(u);
      const st = await state();
      assert(!st.hidden && fits(st), `Gn ${c.n},${u.v}: folha fora do lugar ${JSON.stringify(st)}`);
      assert.equal(st.latim, u.li.map(i => c.latim.versiculos[u.n].palavras[i][0]).join(' '));
      const same = c.units.filter(x => x.v === u.v).length;
      assert.equal(st.title, `Gênesis ${c.n},${u.v}${same > 1 ? ` · frase ${u.k} de ${same}` : ''}`);
      const want = shown.map(id => {
        if (id === 'isotopica') return [id, u.pj.map(j => c.portugues.versiculos[u.n].palavras[j][0]).join(' '), 'pt-BR'];
        const meta = versionMeta.find(v => v.id === id);
        return [id, publicVersions[id] ? excerpt(publicVersions[id][c.n][u.n], u.k) : null, meta.lingua];
      });
      want.forEach((w, i) => { if (w[1] === null) { assert(st.items[i][1].length > 0); w[1] = st.items[i][1]; } });
      assert.deepEqual(st.items, want.map(w => [w[0], w[1].replace(/\s+/g, ' ').trim(), w[2]]), `Gn ${c.n},${u.v} frase ${u.k}`);
      split += st.items.filter(x => x[1].includes(' … ')).length;
      units++;
    });
    await page.waitForSelector('.saindo', {state: 'detached'});
  }
  assert.equal(units, chapters.reduce((n, c) => n + c.units.length, 0));
  // Reordered translation: Gn 3,8, fourth unit (abscondit se Adam et uxor ejus) in Figueiredo.
  await tap('[data-capitulo="1"]'); await tap('[data-capitulo="3"]');
  const at = chapters[2].units.findIndex(u => u.v === 8 && u.k === 4);
  while (!(await page.textContent('.ouvir-lugar')).includes(`· ${at + 1}/`)) { await tap('#ouvir-seguinte'); await tap('#ouvir-tocar'); }
  s = await state();
  assert.equal(s.items.find(x => x[0] === 'figueiredo')[1], 'E Adão, e sua mulher, … escondêrão-se');
  // The whole verse: the same pieces, marked in context.
  await tap('.versoes-todo'); s = await state();
  assert(s.marked >= shown.length && s.items.find(x => x[0] === 'figueiredo')[1].startsWith('E Adão, e sua mulher, como tivessem ouvido'), JSON.stringify(s.items));
  await tap('.versoes-todo');
  await tap('.versoes-fechar'); s = await state();
  assert(s.hidden && s.focus === 'ouvir-versoes');
  // A mouse resting on the line previews; leaving closes; a word still plays.
  if (width >= 760 && height >= 600) {
    // Measure the line at rest, not in the middle of a turn.
    await page.waitForFunction(() => !document.getElementById('ouvir').getAnimations({subtree: true}).length);
    const box = await page.locator('.unidade.atual').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForSelector('#versoes:not([hidden])');
    s = await state(); assert(s.mode === 'preview' && fits(s), JSON.stringify(s));
    await page.click('.unidade.atual .la .w');
    await page.waitForFunction(() => window.tracks.some(t => !t.paused));
    await page.click('#ouvir-tocar');
    await page.mouse.move(2, 2); await page.waitForSelector('#versoes', {state: 'hidden'});
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`${width}×${height}: ${shown.length} traduções em ${units} frases (${split} trechos em partes), teclado, versículo inteiro${width >= 760 && height >= 600 ? ', passar o mouse' : ''}: OK`);
}

async function playing(browser, width, height) {
  const {page, errors, tap} = await open(browser, width, height);
  await tap('#tab-listen'); await page.waitForSelector('.unidade.atual');
  const c = chapters[0];
  const span = (u, key) => { const w = words(key === 'la' ? c.latim : c.portugues, u, key); return [w[0][1], w.at(-1)[2]]; };
  // Layout: three blocks, neighbours faint, the current unit fully visible above the bar.
  const look = await page.evaluate(() => {
    const r = s => document.querySelector(s).getBoundingClientRect(), bar = r('.ouvir-barra'), cur = r('.unidade.atual');
    const rows = [...document.querySelectorAll('.unidade.atual .u')].map(u => [...u.children].map(x => x.getBoundingClientRect()).sort((x, y) => x.top - y.top));
    const sheet = r('.pergaminho');
    return {overflow: document.documentElement.scrollWidth > innerWidth, curTop: cur.top, curBottom: cur.bottom, barTop: bar.top,
      scrollVisible: sheet.top >= r('#main-tabs').bottom && sheet.bottom < bar.top,
      rollers: [...document.querySelectorAll('.rolo')].every(e => e.getAttribute('aria-hidden') === 'true'),
      barInside: bar.left >= 0 && bar.right <= innerWidth && bar.bottom <= innerHeight,
      faint: [...document.querySelectorAll('.unidade.contexto')].map(e => Number(getComputedStyle(e).opacity)),
      aligned: rows.every(([a, b]) => Math.abs(a.left - b.left) < 1.5 && Math.abs(b.top - a.bottom) < 5)};
  });
  assert(!look.overflow && look.barInside && look.aligned && look.scrollVisible && look.rollers, JSON.stringify(look));
  assert(look.curTop > 0 && look.curBottom < look.barTop, `unidade visível acima da barra ${JSON.stringify(look)}`);
  assert(look.faint.every(o => o < 0.5), 'vizinhas apagadas');
  // ▶ plays the step and stops at its end, waiting.
  const stepSpan = key => page.evaluate(k => { const d = document.querySelector('.unidade.atual').dataset; return [Number(d[`${k}Inicio`]), Number(d[`${k}Fim`])]; }, key);
  const lugar = () => page.evaluate(() => document.querySelector('.ouvir-lugar').textContent);
  const stopsAtEnd = async (key, track, label) => {
    const [, end] = await stepSpan(key);
    await page.waitForFunction(() => document.querySelector('#ouvir-tocar').textContent === '↻', null, {timeout: 15000});
    const t = await page.evaluate(i => tracks[i].currentTime * 1000, track);
    assert(t >= end - 1 && t <= end + 80, `${label}: parou no fim do trecho (${t}, ${end})`);
  };
  const first = await lugar();
  await page.evaluate(() => { window.menorVolume = 1; setInterval(() => { menorVolume = Math.min(menorVolume, tracks[0].volume); }, 15); });
  await tap('#ouvir-tocar');
  await page.waitForFunction(() => !tracks[0].paused);
  await stopsAtEnd('la', 0, 'primeira');
  assert.deepEqual(await page.evaluate(() => [menorVolume < 0.6, tracks[0].volume]), [true, 1], 'esmaece no fim e volta ao volume normal');
  await page.waitForTimeout(400); assert(await page.evaluate(() => tracks[0].paused), 'espera');
  // › advances and plays the next step, which stops at its end too.
  await tap('#ouvir-seguinte');
  await page.waitForFunction(() => !tracks[0].paused);
  const second = await lugar(); assert.notEqual(second, first);
  assert.equal(await visible(page), true, 'unidade inteira visível');
  await stopsAtEnd('la', 0, 'segunda');
  let t;
  // Pause and resume within a unit.
  await tap('#ouvir-tocar'); await page.waitForFunction(() => !tracks[0].paused);
  await tap('#ouvir-tocar'); await idle(page);
  const paused = await page.evaluate(() => tracks[0].currentTime);
  await tap('#ouvir-tocar'); await page.waitForFunction(p => !tracks[0].paused && tracks[0].currentTime >= p, paused);
  // ‹ goes back and plays; touching the faint next unit goes there.
  await tap('#ouvir-anterior'); await page.waitForFunction(() => !tracks[0].paused);
  assert.equal(await lugar(), first);
  await page.click('.unidade.seguinte'); await page.waitForFunction(s => document.querySelector('.ouvir-lugar').textContent === s, second);
  // Keyboard → and a swipe to the left both advance.
  await tap('#ouvir-tocar'); await idle(page);
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(s => document.querySelector('.ouvir-lugar').textContent !== s, second);
  const third = await lugar();
  await page.evaluate(() => {
    const el = document.querySelector('#ouvir'), r = el.getBoundingClientRect(), y = r.top + r.height / 2;
    el.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerType: 'touch', clientX: r.left + r.width * 0.8, clientY: y}));
    el.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerType: 'touch', clientX: r.left + r.width * 0.2, clientY: y + 5}));
  });
  await page.waitForFunction(s => document.querySelector('.ouvir-lugar').textContent !== s, third);
  assert.equal(await visible(page), true, 'unidade inteira visível');
  // Touching a word of the current step plays from that word.
  await tap('#ouvir-tocar'); await idle(page);
  const target = await page.evaluate(() => { const w = [...document.querySelectorAll('.unidade.atual .la .w')]; return w[Math.min(1, w.length - 1)].textContent; });
  const words = c.latim.versiculos.flatMap(v => v.palavras);
  await page.locator('.unidade.atual .la .w').nth(await page.evaluate(() => Math.min(1, document.querySelectorAll('.unidade.atual .la .w').length - 1))).click();
  await page.waitForFunction(() => !tracks[0].paused);
  t = await page.evaluate(() => tracks[0].currentTime * 1000);
  assert(words.some(([w, a, b]) => w === target && t >= a - 20 && t < b), `começou na palavra tocada (${target}, ${t})`);
  // Portuguese: the large text becomes Latin, the Portuguese voice plays the step and stops.
  await tap('[data-lingua="pt"]');
  await page.waitForFunction(() => !tracks[1].paused && tracks[0].paused);
  await stopsAtEnd('pt', 1, 'português');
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
  await page.waitForFunction(() => document.querySelector('.ouvir-lugar').textContent.startsWith('2,1 · 1/83'));
  await idle(page);
  await tap('#ouvir-tocar'); await page.waitForFunction(() => tracks.length === 4 && !tracks[2].paused && tracks[2].playbackRate === 0.8);
  await tap('#tab-reader'); await page.waitForFunction(() => tracks.every(t => t.paused));
  assert.match(await page.innerText('#read-count'), /^0 de 31/);
  await tap('#tab-listen');
  assert((await lugar()).startsWith('2,1 · 1/83'), 'volta onde estava');
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`${width}×${height}: layout, parar no fim do trecho, ‹ ›, vizinha, teclado, deslizar, palavra, português, eco, ritmo, capítulo e aba: OK`);
}

(async () => {
  const browser = await chromium.launch();
  try {
    await Promise.all([library(browser, 320, 568), library(browser, 568, 320), library(browser, 1280, 900)]);
    await winding(browser);
    await Promise.all([everyWord(browser), oneLine(browser, 320, 568), oneLine(browser, 375, 812), oneLine(browser, 1280, 900)]);
    await Promise.all([playing(browser, 320, 568), playing(browser, 375, 812), playing(browser, 1280, 900)]);
    await Promise.all([versions(browser, 320, 568), versions(browser, 812, 375), versions(browser, 1280, 900)]);
    const plain = await browser.newPage({javaScriptEnabled: false}); await plain.goto(url.href);
    assert.equal(await plain.locator('.chapter-guide-static details').count(), 31);
    assert.equal(await plain.locator('a[href^="escuta/"][href$=".wav"]').count(), 2 * chapters.length);
    assert.equal(await plain.locator('#ouvir-versoes, #versoes').count(), 0);
    console.log('Sem JS: leitor, 31 apoios e as faixas de cada capítulo em links nativos.');
  } finally { await browser.close(); }
})();
