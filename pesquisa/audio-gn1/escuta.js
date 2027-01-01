// "Ouvir" tab of the private experiment: Genesis read one breath unit at a time, with the
// previous and next units faintly around it. The language not being heard is shown large.
// Each unit plays only its own stretch of the chapter track and then waits.
// No synthesis, credentials or stored state in the page.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const view = $('view-listen'), host = $('ouvir');
  const chapters = JSON.parse($('escuta-capitulos').textContent).map(c => ({...c, built: false}));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const names = {la: 'latim', pt: 'português'};
  const other = key => key === 'la' ? 'pt' : 'la';
  let ch = chapters[0], pos = 0, lang = 'la', rate = 1, eco = false;
  // Playback of the current unit: queue of languages still to speak (eco), the language
  // speaking now, where it stops, and the current unit's word cues.
  let queue = [], speaking = null, stopAt = 0, frame, pending, cues = {la: [], pt: []}, current = -1;

  // ---- data: breath units built from the isotopic segments and unidades.json ----
  function build(c) {
    c.units = [];
    const order = {la: [], pt: []}; // all words of the chapter in track order, for padding
    for (const [n, la] of c.latim.versiculos.entries()) {
      const pt = c.portugues.versiculos[n], marks = c.unidades.versiculos[n];
      if (la.v !== n + 1 || pt.v !== la.v || marks.v !== la.v || pt.pares.length !== la.palavras.length) throw Error(`Gn ${c.capitulo},${la.v}`);
      // Consecutive Latin words sharing the same Portuguese words form one interlinear segment.
      const segs = [];
      la.palavras.forEach((w, i) => {
        const key = pt.pares[i].join(',');
        if (!key) throw Error(`palavra latina sem par em Gn ${c.capitulo},${la.v}`);
        if (segs.length && segs.at(-1).key === key) segs.at(-1).la.push(i); else segs.push({key, la: [i], pt: pt.pares[i].map(j => j - 1)});
      });
      if (segs.flatMap(s => s.pt).join() !== pt.palavras.map((_, j) => j).join()) throw Error(`tradução fora da ordem latina em Gn ${c.capitulo},${la.v}`);
      const starts = marks.inicios.map(i => i - 1);
      if (starts[0] !== 0 || starts.some(i => !segs.some(s => s.la[0] === i))) throw Error(`unidade corta um segmento em Gn ${c.capitulo},${la.v}`);
      starts.forEach((first, k) => {
        const end = k + 1 < starts.length ? starts[k + 1] : la.palavras.length;
        const mine = segs.filter(s => s.la[0] >= first && s.la[0] < end);
        const unit = {v: la.v, k, first: k === 0, segs: mine.map(s => ({
          la: s.la.map(i => la.palavras[i]), pt: s.pt.map(j => pt.palavras[j]), ptIndex: s.pt}))};
        for (const key of ['la', 'pt']) order[key].push(...unit.segs.flatMap(s => s[key]));
        c.units.push(unit);
      });
    }
    c.order = order;
    c.steps = c.units.map((u, i) => ({unit: i, segs: u.segs, part: 0, parts: 1, first: u.first, v: u.v}));
    c.steps.forEach(s => spans(c, s));
    c.tracks = {la: new Audio(`escuta/${c.latim.faixa.arquivo}`), pt: new Audio(`escuta/${c.portugues.faixa.arquivo}`)};
    for (const [key, a] of Object.entries(c.tracks)) {
      a.preload = 'metadata'; a.playbackRate = rate;
      a.onplay = () => { if (c === ch && key === speaking) { showPlaying(true); tick(); } };
      a.onpause = () => { if (c === ch && key === speaking) { cancelAnimationFrame(frame); paint(key); if (!pending && !finished()) showPlaying(false); } };
      // Seeks while idle (system media controls, tests) show the word at that point of the unit.
      a.onseeked = () => { if (c === ch && a.paused && !pending && !playingNow()) { speaking = key; host.dataset.falando = key; paint(key); } };
    }
    c.built = true;
  }

  // Each step plays from just before its first word to just after its last, never into a neighbour.
  function spans(c, s) {
    for (const key of ['la', 'pt']) {
      const words = s.segs.flatMap(g => g[key]), all = c.order[key];
      const a = all.indexOf(words[0]), b = all.indexOf(words.at(-1));
      const prevEnd = a > 0 ? all[a - 1][2] : 0, nextStart = b + 1 < all.length ? all[b + 1][1] : Infinity;
      s[key] = {span: [Math.max(prevEnd, words[0][1] - 80), Math.min(nextStart, words.at(-1)[2] + 180)]};
    }
  }
  // One line, always: a unit shrinks to fit (down to MIN of its size); if it still does not fit,
  // it is shown in consecutive parts, cut between word pairs so that the parts are as even as possible.
  const MIN = 0.72, DECIDE = MIN + 0.02; // a little room for rounding between measure and display
  let laidOut = '';
  function layout(c, keepWord) {
    const probe = document.createElement('div'); probe.className = 'unidade atual sonda';
    host.append(probe);
    const width = host.clientWidth;
    const steps = [];
    c.units.forEach((u, i) => {
      probe.replaceChildren(...renderSegs({...u, segs: u.segs}, false));
      const cols = [...probe.querySelectorAll('.u')].map(e => e.getBoundingClientRect());
      const numW = u.first ? probe.querySelector('.num').getBoundingClientRect().width + 6 : 0;
      const span = (a, b) => cols[b].right - cols[a].left + (a === 0 ? numW : 0);
      const n = cols.length;
      // Silence in the speaking voice between segment g and g+1 (cuts there end in a pause).
      const pause = g => { const w1 = u.segs[g][lang].at(-1), w2 = u.segs[g + 1]?.[lang][0]; return w2 ? w2[1] - w1[2] >= 150 : true; };
      let groups = [[0, n - 1]];
      if (span(0, n - 1) * DECIDE > width) {
        // Smallest number of parts that fit; among those, cuts where the voice pauses first,
        // then the most even split. If nothing fits, the most even split with the most parts.
        for (let k = 2; k <= n; k++) {
          let best = null, even = null;
          const walk = (start, left, acc) => {
            if (left === 1) {
              const g = [...acc, [start, n - 1]], m = Math.max(...g.map(([a, b]) => span(a, b)));
              const pauses = g.slice(0, -1).filter(([, b]) => pause(b)).length;
              if (!even || m < even.m) even = {g, m};
              if (m * DECIDE <= width && (!best || pauses > best.pauses || (pauses === best.pauses && m < best.m))) best = {g, m, pauses};
              return;
            }
            for (let end = start; end <= n - left; end++) walk(end + 1, left - 1, [...acc, [start, end]]);
          };
          walk(0, k, []);
          groups = (best || even).g;
          if (best) break;
        }
      }
      groups.forEach(([a, b], part) => steps.push({unit: i, v: u.v, first: u.first && a === 0, part, parts: groups.length,
        segs: u.segs.slice(a, b + 1), fit: Math.min(1, width / span(a, b))}));
    });
    probe.remove();
    steps.forEach(s => spans(c, s));
    c.steps = steps;
    laidOut = `${c.capitulo}:${lang}:${width}`;
    if (keepWord) pos = Math.max(0, steps.findIndex(s => s.segs.some(g => g.la.includes(keepWord))));
  }
  function relayout() {
    if (!ch.built || view.hidden || laidOut === `${ch.capitulo}:${lang}:${host.clientWidth}`) return;
    const word = ch.steps[pos]?.segs[0].la[0];
    stopAll(); speaking = null; layout(ch, word); render(); showPlaying(false);
  }

  // ---- rendering: previous, current and next unit ----
  function wordSpan(word, added) {
    const el = document.createElement('span'); el.className = 'w'; el.textContent = word;
    if (added) el.classList.add('acrescimo'); // words the Portuguese adds, in parentheses
    return el;
  }
  function renderUnit(u, n, role) {
    const box = document.createElement('div');
    box.className = `unidade ${role}`; box.dataset.n = n; box.lang = 'la';
    box.append(...renderSegs(u, role === 'atual'));
    return box;
  }
  function renderSegs(u, live) {
    const out = [];
    if (u.first) {
      const num = document.createElement('span'); num.className = 'num'; num.textContent = u.v;
      num.setAttribute('aria-label', `versículo ${u.v}`); out.push(num, ' ');
    }
    let added = false;
    for (const s of u.segs) {
      const unit = document.createElement('span'); unit.className = 'u';
      const rows = {};
      for (const key of ['la', 'pt']) {
        rows[key] = document.createElement('span'); rows[key].className = key; rows[key].lang = key === 'la' ? 'la' : 'pt-BR';
        unit.append(rows[key]);
      }
      const els = {la: [], pt: []};
      for (const key of ['la', 'pt']) for (const [word] of s[key]) {
        if (key === 'pt' && word.startsWith('(')) added = true;
        const el = wordSpan(word, key === 'pt' && added);
        if (key === 'pt' && word.includes(')')) added = false;
        if (rows[key].childNodes.length) rows[key].append(' ');
        rows[key].append(el); els[key].push(el);
      }
      if (live) {
        for (const key of ['la', 'pt']) s[key].forEach(([word, start, end], i) => {
          els[key][i].dataset.k = `${key}${cues[key].length}`;
          cues[key].push({start, end, el: els[key][i], others: els[other(key)]});
        });
      }
      out.push(unit, ' ');
    }
    return out;
  }
  // The two drums are fixed in space. The grain passes behind them, with the
  // writing; on the visible face of each drum the paper travels the other way.
  const scroll = document.createElement('div'); scroll.className = 'pergaminho';
  const drum = side => `<div class="rolo ${side}" aria-hidden="true">
    <i class="haste"></i><div class="volta"><i class="fibra"></i></div><i class="haste"></i></div>`;
  scroll.innerHTML = `<div class="folha" aria-hidden="true"><i class="fibra"></i></div>
    <div class="pautas" aria-hidden="true"><i></i></div>${drum('superior')}${drum('inferior')}`;
  host.replaceWith(scroll); scroll.append(host);
  const drums = [...scroll.querySelectorAll('.volta')];
  const grain = [...scroll.querySelectorAll('.fibra')];
  const dividers = scroll.querySelector('.pautas i');
  const turn = {duration: 490, easing: 'cubic-bezier(.25,.08,.2,1)'};
  function settle() {
    for (const a of scroll.getAnimations({subtree: true})) a.cancel();
    host.querySelector('.saindo')?.remove();
  }
  reduced.addEventListener('change', () => { if (reduced.matches) settle(); });

  // Measure the ink, not the full-width click target. A line moving to or from
  // the centre keeps its place even when the two fitted font sizes differ.
  function ink(line) {
    const left = line.firstElementChild.getBoundingClientRect(), right = line.lastElementChild.getBoundingClientRect();
    return {width: right.right - left.left, height: right.height, opacity: getComputedStyle(line).opacity};
  }
  function capture(direction) {
    // Reverse mid-turn from the visible position rather than jumping to the end.
    const pitch = host.getBoundingClientRect().height / 3;
    const matrix = getComputedStyle(dividers).transform;
    const shift = matrix === 'none' ? 0 : new DOMMatrixReadOnly(matrix).m42 / pitch;
    // On repeated taps, bound the travel by the extra grain beyond the clip.
    const travel = direction * Math.max(.01, Math.min(1.45, 1 + direction * shift));
    const lines = new Map([...host.children].map(line => [line.dataset.n, ink(line)]));
    return {travel, lines, tail: host.children[direction > 0 ? 0 : 2]};
  }
  function wind(previous) {
    const pitch = host.getBoundingClientRect().height / 3;
    const progress = pos / Math.max(1, ch.steps.length - 1);
    drums.forEach((drum, i) => {
      const from = drum.style.transform;
      // Cross-sectional area, rather than radius, grows with the amount wound.
      drum.style.transform = `scaleY(${Math.sqrt(.30 + .70 * (i ? 1 - progress : progress))})`;
      if (previous) drum.animate([{transform: from}, {transform: drum.style.transform}], turn);
    });
    grain.forEach((layer, i) => {
      const offset = i ? 72 : -pitch;
      layer.style.backgroundPositionY = `${pos * offset}px`;
      if (previous) layer.animate([{transform: `translateY(${-previous.travel * offset}px)`}, {transform: 'none'}], turn);
    });
    if (!previous) return;
    const {travel, lines, tail} = previous;
    const shift = `translateY(${travel * pitch}px)`;
    dividers.animate([{transform: shift}, {transform: 'none'}], turn);
    for (const row of host.children) {
      const old = lines.get(row.dataset.n), now = ink(row);
      const scale = old ? `scale(${old.width / now.width},${old.height / now.height})` : 'scaleY(.12)';
      row.animate([{transform: `${shift} ${scale}`, opacity: old?.opacity ?? 0}, {transform: 'none', opacity: now.opacity}], turn);
    }
    // The outgoing context curls away behind the spindle. It carries neither
    // playback cues nor click targets, and is discarded even on rapid reversals.
    const end = `translateY(-50%) translateY(${-Math.sign(travel) * pitch}px)`;
    tail.className = 'unidade contexto saindo';
    tail.style.top = travel > 0 ? '16.6667%' : '83.3333%';
    host.append(tail);
    tail.animate([{transform: `${end} ${shift}`, opacity: lines.get(tail.dataset.n).opacity},
      {transform: `${end} scaleY(.12)`, opacity: 0}], turn).onfinish = () => tail.remove();
  }
  function render(direction = 0) {
    const previous = direction ? capture(direction) : null;
    settle();
    cues = {la: [], pt: []}; current = -1;
    const u = ch.steps[pos], total = ch.units.length;
    const before = pos > 0 ? renderUnit(ch.steps[pos - 1], pos - 1, 'contexto anterior') : document.createElement('div');
    const after = pos + 1 < ch.steps.length ? renderUnit(ch.steps[pos + 1], pos + 1, 'contexto seguinte') : document.createElement('div');
    before.classList.add('contexto', 'anterior'); after.classList.add('contexto', 'seguinte');
    for (const line of [before, after]) {
      line.setAttribute('aria-hidden', 'true');
      if (!line.hasChildNodes()) line.innerHTML = '<i class="florao"></i>';
    }
    const main = renderUnit(u, pos, 'atual');
    const part = u.parts > 1 ? ` · ${u.part + 1}/${u.parts}` : '';
    main.setAttribute('aria-label', `Gênesis ${ch.capitulo},${u.v}, unidade ${u.unit + 1} de ${total}${u.parts > 1 ? `, parte ${u.part + 1} de ${u.parts}` : ''}`);
    main.style.setProperty('--fit', u.fit ?? 1);
    // The stretch of each track this step plays, exposed for checking.
    for (const key of ['la', 'pt']) { main.dataset[`${key}Inicio`] = Math.round(u[key].span[0]); main.dataset[`${key}Fim`] = Math.round(u[key].span[1]); }
    host.replaceChildren(before, main, after);
    // Safety: if rounding still leaves the line a little too wide, shrink by what is missing.
    for (let k = 0; k < 3 && main.scrollWidth > main.clientWidth; k++) {
      u.fit = (u.fit ?? 1) * main.clientWidth / main.scrollWidth * 0.995;
      main.style.setProperty('--fit', u.fit);
    }
    // Faint neighbours: one line too, shrunk as needed.
    for (const ctx of [before, after]) if (ctx.childNodes.length) {
      ctx.style.setProperty('--fit', Math.max(0.45, Math.min(1, host.clientWidth / ctx.scrollWidth)));
    }
    wind(previous);
    place.textContent = `${ch.capitulo},${u.v} · ${u.unit + 1}/${total}${part}`;
    requestAnimationFrame(reveal);
    if (panelMode) { fillPanel(); requestAnimationFrame(placePanel); }
    $('ouvir-anterior').disabled = pos === 0;
    $('ouvir-seguinte').disabled = pos === ch.steps.length - 1;
  }

  // Use the stationary frame, never the travelling ink, to decide whether
  // to scroll the page. On short screens the header can scroll off first.
  function reveal() {
    if (view.hidden) return;
    const barTop = bar.getBoundingClientRect().top - 8;
    const tabs = $('main-tabs').getBoundingClientRect();
    const sheet = scroll.getBoundingClientRect();
    const r = sheet.height <= barTop - tabs.height - 6 ? sheet : host.getBoundingClientRect();
    if (r.bottom > barTop) window.scrollBy({top: Math.min(r.bottom - barTop, r.top - tabs.height - 6), behavior: 'auto'});
    else if (r.top < tabs.bottom + 6) window.scrollBy({top: r.top - tabs.bottom - 6, behavior: 'auto'});
  }

  // ---- highlight of the speaking language within the current unit ----
  function clear() {
    host.querySelectorAll('.agora,.dito,.marca').forEach(el => { el.classList.remove('agora', 'dito', 'marca'); el.style.removeProperty('--p'); });
    current = -1;
  }
  function paint(key) {
    const a = ch.tracks[key], ms = a.currentTime * 1000, list = cues[key];
    let i = -1;
    for (let k = 0; k < list.length; k++) if (list[k].start <= ms && ms < list[k].end) { i = k; break; }
    if (i !== current) {
      clear();
      current = i;
      list.forEach((c, k) => { if (c.end <= ms) c.el.classList.add('dito'); });
      if (i >= 0) { list[i].el.classList.add('agora'); list[i].others.forEach(el => el.classList.add('marca')); }
    }
    if (i >= 0 && !reduced.matches) list[i].el.style.setProperty('--p', `${Math.round(100 * (ms - list[i].start) / (list[i].end - list[i].start))}%`);
  }

  // ---- playback ----
  const FADE = 140;
  const playingNow = () => speaking && !ch.tracks[speaking].paused;
  const finished = () => !queue.length && speaking && ch.tracks[speaking].currentTime * 1000 >= stopAt - 1;
  function stopAll() {
    clearTimeout(pending); pending = null; queue = [];
    for (const c of chapters) if (c.built) for (const a of Object.values(c.tracks)) { a.pause(); a.volume = 1; }
    cancelAnimationFrame(frame); showPlaying(false);
  }
  function showPlaying(on) {
    host.toggleAttribute('data-tocando', on);
    play.textContent = on ? '❚❚' : '▶';
    play.setAttribute('aria-label', on ? 'Pausar' : `Ouvir esta unidade em ${names[lang]}`);
  }
  function showRepeat() {
    play.textContent = '↻'; play.setAttribute('aria-label', 'Ouvir de novo esta unidade');
    host.removeAttribute('data-tocando');
  }
  async function speak(key, fromMs) {
    const u = ch.steps[pos], [start, end] = u[key].span, a = ch.tracks[key];
    speaking = key; host.dataset.falando = key; stopAt = end;
    clear();
    a.currentTime = (fromMs ?? start) / 1000; a.playbackRate = rate; a.volume = 1;
    try { await a.play(); } catch (error) { if (error.name !== 'AbortError') console.warn(error.message); }
  }
  function tick() {
    cancelAnimationFrame(frame);
    if (!speaking) return;
    const a = ch.tracks[speaking], left = stopAt - a.currentTime * 1000;
    paint(speaking);
    // Fade out over the last FADE ms instead of a dry cut, which sounds like an interruption.
    a.volume = left < FADE ? Math.max(0, left / FADE) : 1;
    if (left <= 0) {
      a.pause(); a.volume = 1; clear();
      if (queue.length) { const next = queue.shift(); pending = setTimeout(() => { pending = null; speak(next); }, 450); }
      else showRepeat();
      return;
    }
    if (!a.paused) frame = requestAnimationFrame(tick);
  }
  // Play the current unit from the start (with eco: Latin → Portuguese → Latin), or from a word.
  function playUnit(fromMs, key = lang) {
    stopAll();
    queue = fromMs == null && eco ? [other(lang), lang] : [];
    speak(fromMs == null && eco ? lang : key, fromMs);
  }
  function go(n, autoplay) {
    if (n < 0 || n >= ch.steps.length) return;
    const direction = autoplay && !reduced.matches && Math.abs(n - pos) === 1 ? n - pos : 0;
    stopAll(); speaking = null; pos = n; render(direction); showPlaying(false);
    if (autoplay) playUnit();
  }
  function toggle() {
    if (pending || playingNow()) { stopAll(); return; }
    // Resume a paused unit where it stopped; otherwise start it again.
    if (speaking && !finished() && ch.tracks[speaking].currentTime * 1000 > ch.steps[pos][speaking].span[0] + 30) {
      const a = ch.tracks[speaking]; a.playbackRate = rate; a.volume = 1; a.play().catch(() => {});
    } else playUnit();
  }
  function setLang(next) {
    const was = pending || playingNow();
    lang = next; host.dataset.ouvindo = lang;
    bar.querySelectorAll('[data-lingua]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lingua === lang)));
    const word = ch.steps[pos].segs[0].la[0];
    stopAll(); speaking = null; layout(ch, word); render(); // the large language sets the widths
    if (was) playUnit();
  }
  function setChapter(c) {
    stopAll(); speaking = null;
    ch = c; if (!c.built) build(c);
    layout(c);
    for (const a of Object.values(c.tracks)) a.playbackRate = rate;
    nav.querySelectorAll('[data-capitulo]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.capitulo) === c.capitulo)));
    go(0, false);
  }

  // ---- chrome: chapter line with position, floating bar ----
  const nav = document.createElement('nav'); nav.className = 'ouvir-capitulos'; nav.setAttribute('aria-label', 'Capítulo');
  nav.innerHTML = `<button id="ouvir-estante" type="button" aria-haspopup="dialog" aria-controls="estante">
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M2 20V4h20v16zM2 12h20M6 7v5m4-6v6m4-5 2 5m-9 3v5m4-6v6m5-5v5"/></svg>Estante</button>
    <span class="ouvir-livro">Gênesis</span> ${chapters.map(c => `<button type="button" data-capitulo="${c.capitulo}" aria-pressed="false" aria-label="Gênesis ${c.capitulo}">${c.capitulo}</button>`).join(' ')}<span class="ouvir-lugar" aria-live="polite"></span>`;
  scroll.before(nav);
  const place = nav.querySelector('.ouvir-lugar');
  const credit = document.createElement('p'); credit.className = 'credito';
  credit.innerHTML = '<span>Vulgata · tradução isotópica própria: entre parênteses, o que o português acrescenta</span>';
  scroll.after(credit);

  // ---- the same unit in other Bible translations: hover the line, or use the button ----
  // The isotopic translation is one version among them. Each stays in its own language
  // and spelling; pieces are aligned to the Latin breath units in versoes/*.txt.
  const versionList = JSON.parse($('escuta-versoes')?.textContent || '[]');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const panel = document.createElement('section'); panel.id = 'versoes'; panel.className = 'versoes'; panel.hidden = true;
  panel.setAttribute('aria-labelledby', 'versoes-titulo');
  panel.innerHTML = `<div class="versoes-cabeca"><h2 id="versoes-titulo">Traduções desta frase</h2>
      <label><input type="checkbox" class="versoes-todo"> Versículo inteiro</label>
      <button type="button" class="versoes-fechar" aria-label="Fechar traduções">×</button></div>
    <p class="versoes-latim" lang="la"></p><ul class="versoes-lista"></ul>
    <div class="versoes-pe"><details><summary>Sobre estas traduções</summary><p>Todas partem da Vulgata. O projeto dividiu cada versículo conforme as frases latinas; quando uma tradução muda a ordem, a frase pode aparecer em partes, separadas por “…”. A voz lê só a isotópica. Textos antigos com a grafia das edições consultadas.</p>
        <ul>${versionList.map(v => `<li><b>${esc(v.rotulo)}</b>: ${esc(v.descricao)}${v.fonte ? ` · <a href="${esc(v.fonte)}" target="_blank" rel="noopener">fonte</a>` : ''}</li>`).join('')}</ul></details></div>`;
  let panelMode = null, wholeVerse = false, hoverTimer, leaveTimer, shown = '';
  if (versionList.length > 1) {
    credit.insertAdjacentHTML('beforeend', ` <button type="button" id="ouvir-versoes" aria-expanded="false" aria-controls="versoes">Outras traduções (${versionList.length - 1})</button>`);
    credit.after(panel);
  }
  // Words the Portuguese adds, in parentheses, as in the interlinear line.
  function isotopicHtml(text) {
    let added = false;
    return text.split(' ').map(w => {
      if (w.startsWith('(')) added = true;
      const out = added ? `<span class="acrescimo">${esc(w)}</span>` : esc(w);
      if (w.includes(')')) added = false;
      return out;
    }).join(' ');
  }
  function fillPanel() {
    const u = ch.units[ch.steps[pos].unit], k = u.k + 1, same = ch.units.filter(x => x.v === u.v);
    // A new unit starts at the top of the leaf; re-filling the same one keeps the reader's place.
    if (shown !== `${ch.capitulo}:${ch.steps[pos].unit}`) { shown = `${ch.capitulo}:${ch.steps[pos].unit}`; panel.scrollTop = 0; }
    panel.querySelector('#versoes-titulo').textContent = `Gênesis ${ch.capitulo},${u.v}${same.length > 1 ? ` · frase ${k} de ${same.length}` : ''}`;
    panel.querySelector('.versoes-latim').textContent = u.segs.flatMap(g => g.la.map(w => w[0])).join(' ');
    panel.querySelector('.versoes-lista').innerHTML = versionList.map(meta => {
      const iso = meta.id === 'isotopica';
      const pieces = iso ? same.map((x, i) => [[i + 1], x.segs.flatMap(g => g.pt.map(w => w[0])).join(' ')]) : ch.versoes?.[meta.id]?.[u.v - 1];
      if (!pieces) return '';
      const html = t => iso ? isotopicHtml(t) : esc(t);
      let body;
      if (wholeVerse) body = pieces.map(([ls, t]) => ls.includes(k) ? `<mark>${html(t)}</mark>` : `<span class="fora">${html(t)}</span>`).join(' ');
      else {
        const mine = pieces.map((p, i) => [i, p]).filter(([, [ls]]) => ls.includes(k));
        body = mine.map(([i, [, t]], j) => (j && i > mine[j - 1][0] + 1 ? ' … ' : j ? ' ' : '') + html(t)).join('');
      }
      return `<li data-versao="${esc(meta.id)}"${iso ? ' class="isotopica"' : ''}><span class="versao" title="${esc(meta.descricao)}">${esc(meta.rotulo)} <small>${esc(meta.lingua.slice(0, 2).toUpperCase())}</small></span>
        <span class="texto" lang="${esc(meta.lingua)}">${body}</span></li>`;
    }).join('');
  }
  // Beside the current line, never over it: below if there is room, otherwise above.
  function placePanel() {
    if (panel.hidden) return;
    const line = host.querySelector('.unidade.atual'), box = host.getBoundingClientRect();
    const top = box.top + (line ? line.offsetTop : 0), bottom = top + (line ? line.offsetHeight : box.height);
    const sheet = scroll.getBoundingClientRect(), floor = bar.getBoundingClientRect().top - 8;
    // Keep the chapter line and the tabs reachable.
    const ceiling = Math.max($('main-tabs').getBoundingClientRect().bottom + 6, nav.getBoundingClientRect().bottom + 4);
    const width = Math.min(640, innerWidth - 16, Math.max(300, sheet.width));
    panel.style.width = `${width}px`;
    panel.style.left = `${Math.round(Math.max(8, Math.min(innerWidth - width - 8, sheet.left + (sheet.width - width) / 2)))}px`;
    const below = floor - bottom - 6, above = top - 6 - ceiling, need = panel.scrollHeight;
    if (Math.max(below, above) < 180) {
      // Very short screens: the leaf covers the sheet; its heading repeats the Latin unit.
      panel.style.maxHeight = `${Math.max(120, floor - ceiling)}px`; panel.style.top = `${Math.round(ceiling)}px`;
      panel.dataset.lado = 'sobre'; return;
    }
    const down = below >= Math.min(need, 200) || below >= above;
    const room = down ? below : above;
    panel.style.maxHeight = `${room}px`;
    panel.style.top = `${Math.round(down ? bottom + 6 : top - 6 - Math.min(need, room))}px`;
    panel.dataset.lado = down ? 'abaixo' : 'acima';
  }
  function openPanel(mode) {
    clearTimeout(hoverTimer); clearTimeout(leaveTimer);
    panelMode = mode; panel.dataset.modo = mode;
    fillPanel(); panel.hidden = false; placePanel();
    // A preview must never hide the line it explains; on short screens use the button.
    if (mode === 'preview' && panel.dataset.lado === 'sobre') { panelMode = null; panel.hidden = true; return; }
    $('ouvir-versoes').setAttribute('aria-expanded', 'true');
  }
  function closePanel(returnFocus) {
    clearTimeout(hoverTimer); clearTimeout(leaveTimer);
    if (!panelMode) return;
    panelMode = null; panel.hidden = true;
    $('ouvir-versoes').setAttribute('aria-expanded', 'false');
    if (returnFocus) $('ouvir-versoes').focus();
  }
  function closeSoon() {
    if (panelMode !== 'preview') return;
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(() => { if (panelMode === 'preview' && !panel.matches(':hover') && !host.querySelector('.unidade.atual:hover')) closePanel(); }, 300);
  }
  if (versionList.length > 1) {
    $('ouvir-versoes').onclick = () => panelMode === 'pinned' ? closePanel() : openPanel('pinned');
    panel.querySelector('.versoes-fechar').onclick = () => closePanel(true);
    panel.querySelector('.versoes-todo').onchange = e => { wholeVerse = e.target.checked; fillPanel(); panel.scrollTop = 0; placePanel(); };
    panel.querySelector('details').ontoggle = placePanel;
    // A mouse resting on the current line previews; a click on a word still plays it.
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    host.addEventListener('pointerover', e => {
      if (e.pointerType !== 'mouse' || !fine.matches || panelMode === 'pinned' || !e.target.closest('.unidade.atual')) return;
      clearTimeout(leaveTimer);
      if (!panelMode) { clearTimeout(hoverTimer); hoverTimer = setTimeout(() => openPanel('preview'), 400); }
    });
    host.addEventListener('pointerout', e => {
      if (e.pointerType !== 'mouse' || !e.target.closest('.unidade.atual') || e.relatedTarget?.closest?.('.unidade.atual')) return;
      clearTimeout(hoverTimer); closeSoon();
    });
    panel.addEventListener('pointerenter', () => clearTimeout(leaveTimer));
    panel.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') closeSoon(); });
    addEventListener('resize', placePanel);
    addEventListener('scroll', placePanel, {passive: true});
  }
  const bar = document.createElement('div'); bar.className = 'ouvir-barra';
  bar.innerHTML = `<span class="ouvir-passos">
      <button type="button" id="ouvir-anterior" aria-label="Unidade anterior">‹</button>
      <button type="button" id="ouvir-tocar" aria-label="Ouvir esta unidade em latim">▶</button>
      <button type="button" id="ouvir-seguinte" aria-label="Próxima unidade">›</button>
    </span>
    <span class="ouvir-opcoes">
      <span class="ouvir-linguas" role="group" aria-label="Língua da voz">
        <button type="button" data-lingua="la" aria-pressed="true">Latim</button>
        <button type="button" data-lingua="pt" aria-pressed="false">Português</button>
      </span>
      <button type="button" id="ouvir-ritmo" aria-label="Velocidade 1×">1×</button>
      <button type="button" id="ouvir-eco" aria-pressed="false" title="Latim, português e latim de novo">Eco</button>
    </span>`;
  view.append(bar);
  const play = $('ouvir-tocar');

  $('ouvir-estante').addEventListener('click', () => { stopAll(); settle(); closePanel(); });
  play.onclick = toggle;
  $('ouvir-anterior').onclick = () => go(pos - 1, true);
  $('ouvir-seguinte').onclick = () => go(pos + 1, true);
  bar.querySelectorAll('[data-lingua]').forEach(b => b.onclick = () => { if (b.dataset.lingua !== lang) setLang(b.dataset.lingua); });
  $('ouvir-ritmo').onclick = () => {
    rate = rate === 1 ? 0.8 : rate === 0.8 ? 0.65 : 1;
    const label = String(rate).replace('.', ',') + '×';
    $('ouvir-ritmo').textContent = label; $('ouvir-ritmo').setAttribute('aria-label', `Velocidade ${label}`);
    for (const c of chapters) if (c.built) for (const a of Object.values(c.tracks)) a.playbackRate = rate;
  };
  $('ouvir-eco').onclick = () => {
    eco = !eco; $('ouvir-eco').setAttribute('aria-pressed', String(eco));
    host.toggleAttribute('data-eco', eco);
  };
  nav.addEventListener('click', event => {
    const b = event.target.closest('[data-capitulo]');
    if (b && Number(b.dataset.capitulo) !== ch.capitulo) setChapter(chapters.find(c => c.capitulo === Number(b.dataset.capitulo)));
  });
  // Touch a word of the current unit to hear it from there; touch a faint neighbour to go to it.
  host.addEventListener('click', event => {
    const ctx = event.target.closest('.contexto[data-n]');
    if (ctx) return go(Number(ctx.dataset.n), true);
    const word = event.target.closest('.atual .w[data-k]');
    if (!word) return;
    const key = word.dataset.k.slice(0, 2), cue = cues[key][Number(word.dataset.k.slice(2))];
    if (key === lang) return playUnit(cue.start, key);
    // The large text: begin at the earliest spoken word that corresponds to it.
    const spoken = cues[lang].filter(c => c.others.includes(word)).sort((a, b) => a.start - b.start)[0];
    playUnit(spoken ? spoken.start : null);
  });
  // Swipe left/right between units on touch screens.
  // A horizontal swipe of this size produces no click, so word taps need no guard.
  let x0 = null, y0 = null;
  host.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { x0 = e.clientX; y0 = e.clientY; } });
  host.addEventListener('pointerup', e => {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dy) < 45) go(pos + (dx < 0 ? 1 : -1), true);
  });
  // Keyboard: ← → between units, space to play/pause when no control has the focus.
  document.addEventListener('keydown', e => {
    const t = e.target instanceof Element ? e.target : document.body;
    if (view.hidden || $('estante')?.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape' && panelMode) { e.preventDefault(); closePanel(panel.contains(t) || t.id === 'ouvir-versoes'); return; }
    if (t.closest('input,select,textarea')) return;
    if (e.key === 'ArrowRight' && !t.closest('[role=tab]')) { e.preventDefault(); go(pos + 1, true); }
    else if (e.key === 'ArrowLeft' && !t.closest('[role=tab]')) { e.preventDefault(); go(pos - 1, true); }
    else if (e.key === ' ' && !t.closest('button,a')) { e.preventDefault(); toggle(); }
  });
  new MutationObserver(() => {
    if (view.hidden) { $('estante')?.close(); settle(); stopAll(); closePanel(); return; }
    if (!ch.built) {
      try { host.dataset.ouvindo = lang; setChapter(ch); }
      catch (error) { host.textContent = `Escuta indisponível: dados divergentes (${error.message}).`; }
    }
  }).observe(view, {attributes: true, attributeFilter: ['hidden']});
  window.addEventListener('pagehide', stopAll);
  // Rotation or resizing changes what fits on one line.
  let resizeTimer;
  new ResizeObserver(() => { clearTimeout(resizeTimer); resizeTimer = setTimeout(relayout, 150); }).observe(host);
})();
