// "Ouvir" tab of the private experiment: Genesis chapters in Latin or in Portuguese, the
// other language shown large, as continuous interlinear text. No synthesis, credentials or
// stored state in the page.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const view = $('view-listen'), host = $('ouvir');
  const chapters = JSON.parse($('escuta-capitulos').textContent).map(c => ({...c, built: false}));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const names = {la: 'latim', pt: 'português'};
  let ch = chapters[0], lang = 'la', current = -1, frame, rate = 1;

  function span(word, start, end, v, box, added) {
    const el = document.createElement('span'); el.className = 'w'; el.textContent = word;
    if (added) el.classList.add('acrescimo'); // words the Portuguese adds, in parentheses
    return {v, start, end, el, box, others: []};
  }
  // Build one chapter once, as continuous interlinear units: each unit stacks the Latin
  // word(s) of one isotopic segment and the Portuguese words of that segment.
  function build(c) {
    const words = {la: [], pt: []}, text = document.createElement('div');
    text.className = 'texto'; text.dataset.capitulo = c.capitulo; text.lang = 'la';
    c.verses = [];
    for (const [n, la] of c.latim.versiculos.entries()) {
      const pt = c.portugues.versiculos[n];
      if (la.v !== n + 1 || pt.v !== la.v || pt.pares.length !== la.palavras.length) throw Error(`Gn ${c.capitulo},${la.v}`);
      const box = document.createElement('span'); box.className = 'verso'; box.dataset.v = la.v;
      const number = document.createElement('button'); number.type = 'button'; number.className = 'num';
      number.textContent = la.v; number.dataset.verso = la.v;
      number.setAttribute('aria-label', `Ouvir a partir de Gênesis ${c.capitulo},${la.v}`);
      // The number never stays behind at the end of a line: it travels with the first unit.
      const lead = document.createElement('span'); lead.className = 'inicio';
      lead.append(number); box.append(lead);
      // Consecutive Latin words sharing the same Portuguese words form one unit; the
      // Portuguese of successive units must follow in order and cover the verse once.
      const units = [];
      la.palavras.forEach((w, i) => {
        const key = pt.pares[i].join(',');
        if (!key) throw Error(`palavra latina sem par em Gn ${c.capitulo},${la.v}`);
        if (units.length && units.at(-1).key === key) units.at(-1).la.push(i); else units.push({key, la: [i], pt: pt.pares[i].map(j => j - 1)});
      });
      if (units.flatMap(u => u.pt).join() !== pt.palavras.map((_, j) => j).join()) throw Error(`tradução fora da ordem latina em Gn ${c.capitulo},${la.v}`);
      let added = false;
      const laCues = [], ptCues = [];
      for (const u of units) {
        const unit = document.createElement('span'); unit.className = 'u';
        const rows = {};
        for (const key of ['la', 'pt']) {
          rows[key] = document.createElement('span'); rows[key].className = key; rows[key].lang = key === 'la' ? 'la' : 'pt-BR';
          unit.append(rows[key]);
        }
        for (const i of u.la) {
          const [word, start, end] = la.palavras[i];
          const cue = span(word, start, end, la.v, box, false);
          if (rows.la.childNodes.length) rows.la.append(' ');
          rows.la.append(cue.el); laCues[i] = cue;
        }
        for (const j of u.pt) {
          const [word, start, end] = pt.palavras[j];
          if (word.startsWith('(')) added = true;
          const cue = span(word, start, end, la.v, box, added);
          if (word.includes(')')) added = false;
          if (rows.pt.childNodes.length) rows.pt.append(' ');
          rows.pt.append(cue.el); ptCues[j] = cue;
        }
        for (const i of u.la) for (const j of u.pt) { laCues[i].others.push(ptCues[j].el); ptCues[j].others.push(laCues[i].el); }
        if (lead.childNodes.length === 1) lead.append(unit); else box.append(' ', unit);
      }
      words.la.push(...laCues); words.pt.push(...ptCues);
      c.verses.push({v: la.v, box, number});
      text.append(box, ' ');
    }
    c.cues = words;
    for (const key of ['la', 'pt']) words[key].forEach((cue, n) => { cue.el.dataset.k = `${key}${n}`; });
    c.text = text;
    c.tracks = {la: new Audio(`escuta/${c.latim.faixa.arquivo}`), pt: new Audio(`escuta/${c.portugues.faixa.arquivo}`)};
    for (const [key, a] of Object.entries(c.tracks)) {
      a.preload = 'metadata'; a.playbackRate = rate;
      a.onplay = () => { if (c !== ch || key !== lang) return; host.toggleAttribute('data-tocando', true); play.textContent = '❚❚'; play.setAttribute('aria-label', `Pausar a voz em ${names[lang]}`); tick(); };
      a.onpause = () => { if (c !== ch || key !== lang) return; host.removeAttribute('data-tocando'); play.textContent = '▶'; play.setAttribute('aria-label', `Ouvir em ${names[lang]}`); cancelAnimationFrame(frame); paint(); };
      a.onended = () => { if (c !== ch || key !== lang) return; clear(); a.currentTime = 0; fill.style.transform = 'scaleX(0)'; };
      a.ontimeupdate = () => { if (c === ch && key === lang && !a.paused) paint(); };
      a.onseeked = () => { if (c === ch && key === lang && a.paused) settle(a.currentTime * 1000); }; // e.g. system media controls
    }
    c.built = true;
  }

  // Chapter choice: one quiet line above the text.
  const nav = document.createElement('nav'); nav.className = 'ouvir-capitulos'; nav.setAttribute('aria-label', 'Capítulo');
  nav.innerHTML = `<span>Gênesis</span> ${chapters.map(c => `<button type="button" data-capitulo="${c.capitulo}" aria-pressed="false" aria-label="Gênesis ${c.capitulo}">${c.capitulo}</button>`).join(' ')}`;
  host.before(nav);
  const credit = document.createElement('p'); credit.className = 'credito';
  credit.textContent = 'Vulgata · tradução isotópica própria: entre parênteses, o que o português acrescenta';
  host.after(credit);

  // Controls: a single floating bar.
  const bar = document.createElement('div'); bar.className = 'ouvir-barra';
  bar.innerHTML = `<span class="ouvir-progresso" aria-hidden="true"><span></span></span>
    <button type="button" id="ouvir-tocar" aria-label="Ouvir em latim">▶</button>
    <span class="ouvir-linguas" role="group" aria-label="Língua da voz">
      <button type="button" data-lingua="la" aria-pressed="true">Latim</button>
      <button type="button" data-lingua="pt" aria-pressed="false">Português</button>
    </span>
    <button type="button" id="ouvir-ritmo" aria-label="Velocidade 1×">1×</button>`;
  view.append(bar);
  const play = $('ouvir-tocar'), fill = bar.querySelector('.ouvir-progresso span');

  const audio = () => ch.tracks[lang];
  const list = () => ch.cues[lang];
  const findIndex = ms => {
    const c = list(); let lo = 0, hi = c.length - 1, found = -1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (c[mid].start <= ms) { found = mid; lo = mid + 1; } else hi = mid - 1; }
    return found >= 0 && ms < c[found].end ? found : -1;
  };
  const verseAt = ms => { let v = 1; for (const c of list()) { if (c.start > ms) break; v = c.v; } return v; };

  function clear() {
    host.querySelectorAll('.agora,.dito,.marca').forEach(el => el.classList.remove('agora', 'dito', 'marca'));
    host.querySelectorAll('.verso.atual').forEach(el => el.classList.remove('atual'));
    current = -1;
  }
  // Full recompute after a seek or a change of language.
  function settle(ms) {
    clear();
    for (const c of list()) { if (c.end <= ms) c.el.classList.add('dito'); else break; }
    paint(true);
  }
  // Scroll only when the current unit leaves the comfortable band, never word by word.
  function follow(unit) {
    const r = unit.getBoundingClientRect(), top = innerHeight * .18, bottom = innerHeight * .72;
    if (r.top < top || r.bottom > bottom) {
      window.scrollBy({top: r.top - innerHeight * .3, behavior: reduced.matches ? 'auto' : 'smooth'});
    }
  }
  function paint(force) {
    const a = audio(), ms = a.currentTime * 1000, i = findIndex(ms);
    fill.style.transform = `scaleX(${Math.min(1, ms / (a.duration * 1000 || 1))})`;
    if (i !== current || force) {
      const old = list()[current];
      if (old) {
        old.el.classList.remove('agora'); old.el.classList.add('dito'); old.el.style.removeProperty('--p');
        old.others.forEach(el => el.classList.remove('marca'));
      }
      current = i;
      const now = list()[i];
      if (now) {
        now.el.classList.add('agora'); now.others.forEach(el => el.classList.add('marca'));
        if (!now.box.classList.contains('atual')) {
          host.querySelectorAll('.verso.atual').forEach(el => el.classList.remove('atual'));
          now.box.classList.add('atual');
        }
        if (!a.paused) follow(now.el.closest('.u'));
      }
    }
    const now = list()[current];
    if (now && !reduced.matches) now.el.style.setProperty('--p', `${Math.round(100 * (ms - now.start) / (now.end - now.start))}%`);
  }
  function tick() { cancelAnimationFrame(frame); paint(); if (!audio().paused) frame = requestAnimationFrame(tick); }

  function stopAll() { for (const c of chapters) if (c.built) for (const a of Object.values(c.tracks)) a.pause(); }
  function setLang(next) {
    const a = audio(), was = !a.paused, verse = current >= 0 ? list()[current].v : verseAt(a.currentTime * 1000);
    const started = a.currentTime > 0;
    a.pause();
    lang = next;
    host.dataset.ouvindo = lang;
    bar.querySelectorAll('[data-lingua]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lingua === lang)));
    play.setAttribute('aria-label', `${was ? 'Pausar' : 'Ouvir'} em ${names[lang]}`);
    if (started) from(verse, was); else clear(); // nothing lit before listening
  }
  function setChapter(c) {
    stopAll(); clear();
    ch = c;
    if (!c.built) build(c);
    host.replaceChildren(c.text);
    nav.querySelectorAll('[data-capitulo]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.capitulo) === c.capitulo)));
    for (const a of Object.values(c.tracks)) { a.currentTime = 0; a.playbackRate = rate; }
    fill.style.transform = 'scaleX(0)';
    play.textContent = '▶'; play.setAttribute('aria-label', `Ouvir em ${names[lang]}`);
    host.removeAttribute('data-tocando');
  }
  async function start(ms) {
    const a = audio();
    stopAll();
    if (ms != null) a.currentTime = ms / 1000;
    else if (a.ended) a.currentTime = 0;
    a.playbackRate = rate;
    settle(a.currentTime * 1000);
    try { await a.play(); } catch (error) { if (error.name !== 'AbortError') console.warn(error.message); }
  }
  function from(verse, playing = true) {
    const cue = list().find(c => c.v === verse);
    if (playing) start(cue.start);
    else { audio().currentTime = cue.start / 1000; settle(cue.start); }
  }
  play.onclick = () => audio().paused ? start() : audio().pause();
  bar.querySelectorAll('[data-lingua]').forEach(b => b.onclick = () => { if (b.dataset.lingua !== lang) setLang(b.dataset.lingua); });
  nav.addEventListener('click', event => {
    const b = event.target.closest('[data-capitulo]');
    if (!b || Number(b.dataset.capitulo) === ch.capitulo) return;
    setChapter(chapters.find(c => c.capitulo === Number(b.dataset.capitulo)));
    nav.scrollIntoView({block: 'start', behavior: reduced.matches ? 'auto' : 'smooth'});
  });
  $('ouvir-ritmo').onclick = () => {
    rate = rate === 1 ? 0.8 : rate === 0.8 ? 0.65 : 1;
    const label = String(rate).replace('.', ',') + '×';
    $('ouvir-ritmo').textContent = label; $('ouvir-ritmo').setAttribute('aria-label', `Velocidade ${label}`);
    for (const c of chapters) if (c.built) for (const a of Object.values(c.tracks)) a.playbackRate = rate;
  };
  // Touch a word in either language, or a verse number, to listen from there.
  host.addEventListener('click', event => {
    const number = event.target.closest('[data-verso]');
    if (number) return from(Number(number.dataset.verso));
    const word = event.target.closest('.w[data-k]');
    if (!word) return;
    const key = word.dataset.k.slice(0, 2), cue = ch.cues[key][Number(word.dataset.k.slice(2))];
    if (key === lang) return start(cue.start);
    // The large text: begin at the earliest spoken word that corresponds to it, else its verse.
    const spoken = list().filter(c => c.others.includes(word)).sort((a, b) => a.start - b.start)[0];
    if (spoken) start(spoken.start); else from(cue.v);
  });
  new MutationObserver(() => {
    if (view.hidden) stopAll();
    else if (!ch.built) {
      try { host.dataset.ouvindo = lang; setChapter(ch); }
      catch (error) { host.textContent = `Escuta indisponível: dados divergentes (${error.message}).`; }
    }
  }).observe(view, {attributes: true, attributeFilter: ['hidden']});
  window.addEventListener('pagehide', stopAll);
})();
