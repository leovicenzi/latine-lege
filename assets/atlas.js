(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const dataElement = $('atlas-data');
  if (!dataElement) return;
  const data = JSON.parse(dataElement.textContent);
  const families = new Map(data.families.map(f => [f.id, f]));
  const entries = new Map();
  data.families.forEach(f => f.nodes.forEach(n => entries.set(n.id, {node:n, family:f})));
  data.history.forEach(n => entries.set(n.id, {node:n, family:null}));
  let family = data.families[0], year = data.default_year, selected = family.id + '-bible';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const date = n => n < 0 ? `${Math.abs(n)} a.C.` : n === 0 ? 'transição a.C. / d.C. (sem ano histórico zero)' : `${n} d.C.`;
  const refs = n => n.sources.map(id => `<a href="#fonte-${esc(id)}">${esc(id)}</a>`).join(' · ');
  const theme = $('theme-select');
  theme.value = document.documentElement.dataset.theme || 'system';
  $('theme-controls').hidden = false;
  theme.addEventListener('change', () => {
    if (theme.value === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme.value;
    try {
      if (theme.value === 'system') localStorage.removeItem('latine-lege-theme');
      else localStorage.setItem('latine-lege-theme', theme.value);
    } catch (_) {}
  });
  function latestNodes() {
    const places = new Map();
    family.nodes.filter(n => n.year <= year).forEach(n => {
      const previous = places.get(n.place);
      if (!previous || previous.year <= n.year) places.set(n.place, n);
    });
    return [...places.values()].filter(n => !(n.label_replaced_by || []).some(id => entries.get(id).node.year <= year));
  }
  function historyNodes() { return $('atlas-history').checked ? data.history.filter(n => n.year <= year) : []; }
  function prehistoryHTML() {
    const p = family.prehistory;
    return `<p class="at-eyebrow">${esc(p.title)}</p><h2>${esc(p.forms)}</h2><p>${esc(p.note)}</p><p class="at-ref">Evidências: ${refs(p)}</p>`;
  }
  function showCard() {
    if (!selected) { $('atlas-detail').innerHTML = prehistoryHTML(); return; }
    const entry = entries.get(selected), n = entry.node, place = data.places[n.place];
    let extra = '';
    if (entry.family && n.id.endsWith('-bible')) {
      const c = entry.family.context;
      extra = `<blockquote lang="la">${esc(c.quote)}</blockquote><p><a href="../index.html#${esc(c.book)}/${c.chapter}/${c.verse}/${c.word}" target="_blank" rel="noopener">Ler Gn ${c.chapter},${c.verse} · palavra ${c.word}</a> · <a href="../${esc(c.library)}" target="_blank" rel="noopener">Ficha etimológica no contexto</a></p>`;
    }
    $('atlas-detail').innerHTML = `<p class="at-eyebrow">${esc(n.date_label)}</p><h2 lang="${esc(n.language)}">${esc(n.term)}</h2><p class="at-place">${esc(place.label)}</p><p>${esc(n.note)}</p><p class="at-evidence"><strong>Tipo de data:</strong> ${esc(n.time_kind)}</p>${extra}<p class="at-ref">Evidências: ${refs(n)}</p>`;
  }
  function milestones() {
    return [...new Set([data.min_year, data.default_year, ...family.nodes.map(n => n.year), ...($('atlas-history').checked ? data.history.map(n => n.year) : []), data.as_of])].sort((a,b) => a-b);
  }
  function render(chooseLatest = false) {
    const lexical = latestNodes(), historical = historyNodes();
    const visible = [...lexical, ...historical];
    const ids = new Set(visible.map(n => n.id));
    if (chooseLatest || !ids.has(selected)) {
      selected = [...lexical].sort((a,b) => b.year-a.year || (a.language === 'pt' ? -1 : b.language === 'pt' ? 1 : 0))[0]?.id || null;
    }
    document.querySelectorAll('#atlas-map .at-node').forEach(el => {
      el.toggleAttribute('hidden', !ids.has(el.dataset.node));
      el.setAttribute('aria-current', String(el.dataset.node === selected));
    });
    document.querySelectorAll('#atlas-map .at-route').forEach(el => {
      el.toggleAttribute('hidden', Number(el.dataset.year) > year || (el.dataset.family === 'history' ? !$('atlas-history').checked : el.dataset.family !== family.id));
    });
    $('atlas-year').value = year;
    $('atlas-year').setAttribute('aria-valuetext', `${date(year)}; corte de visualização, datas das etapas na ficha`);
    $('atlas-year-output').textContent = date(year);
    $('atlas-map-period').textContent = year === 400 ? 'Marco · Jerônimo, c. 400' : `Corte · ${date(year)}`;
    $('atlas-dial-year').textContent = Math.abs(year);
    $('atlas-dial-era').textContent = year < 0 ? 'a.C.' : year === 0 ? 'transição' : 'd.C.';
    $('atlas-hand').style.transform = `rotate(${-125 + (year-data.min_year)/(data.as_of-data.min_year)*250}deg)`;
    $('atlas-prehistory-content').innerHTML = prehistoryHTML();
    $('atlas-status').textContent = `${family.title} · ${lexical.length} pontos lexicais e ${historical.length} contextos históricos neste corte. Etapas anteriores no mesmo lugar estão no catálogo; sem interpolação de grafias.`;
    const list = $('atlas-visible');
    list.replaceChildren();
    visible.forEach(n => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'secondary'; button.dataset.pick = n.id;
      button.textContent = `${n.term}${n.language !== 'la' && entries.get(n.id).family ? ' · '+n.language : ''}`;
      button.setAttribute('aria-pressed', String(n.id === selected));
      list.append(button);
    });
    document.querySelectorAll('[data-preset]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.preset) === year)));
    $('atlas-back').disabled = !milestones().some(y => y < year);
    $('atlas-next').disabled = !milestones().some(y => y > year);
    showCard();
  }
  function pick(id) {
    if (!entries.has(id)) return;
    selected = id;
    // Selecting a card changes only selection, without rebuilding the focused button.
    document.querySelectorAll('#atlas-map .at-node').forEach(el => el.setAttribute('aria-current', String(el.dataset.node === id)));
    document.querySelectorAll('[data-pick]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.pick === id)));
    showCard();
    $('atlas-status').textContent = `${entries.get(id).node.term}: evidência e tipo de data no painel.`;
  }
  $('atlas-family').addEventListener('change', ev => { family = families.get(ev.target.value); render(true); });
  $('atlas-history').addEventListener('change', () => render());
  $('atlas-year').addEventListener('input', ev => { year = Number(ev.target.value); render(true); });
  $('atlas-back').addEventListener('click', () => { year = [...milestones()].reverse().find(y => y < year) ?? year; render(true); });
  $('atlas-next').addEventListener('click', () => { year = milestones().find(y => y > year) ?? year; render(true); });
  document.addEventListener('click', ev => {
    const node = ev.target.closest('[data-node]'), button = ev.target.closest('[data-pick]');
    if (node || button) { ev.preventDefault(); pick((node || button).dataset[node ? 'node' : 'pick']); return; }
    const preset = ev.target.closest('[data-preset]');
    if (preset) { year = Number(preset.dataset.preset); render(true); return; }
    const stage = ev.target.closest('[data-show]');
    if (stage) {
      const entry = entries.get(stage.dataset.show);
      if (entry.family) { family = entry.family; $('atlas-family').value = family.id; }
      else $('atlas-history').checked = true;
      year = entry.node.year; render(true); pick(entry.node.id);
      $('atlas-workspace').scrollIntoView({block:'start'});
      const marker = document.querySelector(`#atlas-map [data-node="${entry.node.id}"]`);
      if (marker && !marker.hasAttribute('hidden')) marker.focus({preventScroll:true});
      return;
    }
    const anchor = ev.target.closest('a[href^="#"]');
    if (anchor) reveal(anchor.getAttribute('href'));
  });
  function reveal(hash) {
    let target;
    try { target = document.getElementById(decodeURIComponent(hash.slice(1))); } catch (_) { return; }
    for (let el = target; el; el = el.parentElement) if (el.tagName === 'DETAILS') el.open = true;
  }
  window.addEventListener('hashchange', () => reveal(location.hash));
  reveal(location.hash);
  render();
  $('atlas-controls').hidden = false;
  $('atlas-time').hidden = false;
  $('atlas-visible').hidden = false;
  document.querySelectorAll('[data-show]').forEach(b => { b.hidden = false; });
})();
