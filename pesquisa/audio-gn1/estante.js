// Private Ouvir assembly. The shelf holds measurements, not copies of the text or audio.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const books = JSON.parse($('estante-livros').textContent);
  const digits = new Intl.NumberFormat('pt-BR');
  const count = (n, name) => `${digits.format(n)} ${name}${n === 1 ? '' : 's'}`;
  const total = books.reduce((sum, b) => sum + b.rolls.length, 0);
  const dialog = document.createElement('dialog');
  dialog.id = 'estante'; dialog.setAttribute('aria-labelledby', 'estante-titulo');
  dialog.innerHTML = `
    <div class="estante-tampa">
      <div><h2 id="estante-titulo">Estante de pergaminhos</h2>
        <span>${count(books.length, 'livro')} · ${count(total, 'pergaminho')}</span></div>
      <button type="button" id="estante-distancia" hidden>
        <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
          <circle cx="10" cy="10" r="7"/><path d="M15 15L22 22M7 10H13"/><path class="mais" d="M10 7V13"/>
        </svg>
      </button>
      <button type="button" id="estante-fechar" aria-label="Fechar estante">×</button>
    </div>
    <div class="estante-palco">
    <div id="estante-livros-todos"></div>
    <div id="estante-rolos" role="group" aria-labelledby="estante-livro" hidden>
    <div class="estante-indice">
      <button type="button" id="estante-voltar" aria-label="Voltar a todos os livros">‹ Livros</button>
      <h3 id="estante-livro"></h3>
      <span id="estante-total"></span>
      <span class="estante-legenda"><i id="estante-selo" aria-hidden="true">▶</i><span id="estante-disponivel"></span></span>
    </div>
    <div class="estante-fundo"><div id="nichos" role="group" aria-label="Pergaminhos por capítulo"></div></div>
    <div class="estante-ficha">
      <label>Capítulo <select id="estante-capitulo"></select></label>
      <span id="estante-detalhe" aria-live="polite" aria-atomic="true"><span id="estante-versos"></span><span class="separador"> · </span><span id="estante-palavras"></span></span>
      <div class="estante-acoes">
        <button type="button" id="estante-ler">Ler</button>
        <button type="button" id="estante-ouvir"><span aria-hidden="true">▶</span> Ouvir</button>
      </div>
    </div>
    </div></div>`;
  $('view-listen').append(dialog);
  const wall = $('estante-livros-todos'), drawer = $('estante-rolos');
  const chapter = $('estante-capitulo'), shelves = $('nichos');
  const hear = $('estante-ouvir');
  // The existing chapter buttons are the authority for available recordings.
  const recordings = new Map([...document.querySelectorAll('.ouvir-capitulos [data-capitulo]')]
    .map(button => [Number(button.dataset.capitulo), button]));
  let book = books[0];
  const remembered = new Map();
  const recording = roll => book.id === 'Genesis' && recordings.get(roll.chapter);
  const currentRoll = () => book.rolls[chapter.selectedIndex];

  const diameterOf = roll => Math.sqrt(540 + 5.8 * roll.words);
  const abbreviations = ('Gn Ex Lv Nm Dt Js Jz Rt 1Sm 2Sm 1Rs 2Rs 1Cr 2Cr Esd Ne Tb Jt Est Jó Sl Pr Ecl Ct Sb Eclo ' +
    'Is Jr Lm Br Ez Dn Os Jl Am Ab Jn Mq Na Hab Sf Ag Zc Ml 1Mc 2Mc Mt Mc Lc Jo At Rm 1Cor 2Cor Gl Ef Fl Cl ' +
    '1Ts 2Ts 1Tm 2Tm Tt Fm Hb Tg 1Pd 2Pd 1Jo 2Jo 3Jo Jd Ap').split(' ');
  const volumes = books.map((b, i) => {
    const button = document.createElement('button');
    button.className = 'secao'; button.type = 'button'; button.tabIndex = -1;
    button.dataset.livro = b.id;
    button.title = `${b.title}, ${count(b.rolls.length, 'capítulo')}`;
    button.setAttribute('aria-label', button.title);
    button.style.flexGrow = b.rolls.length;
    button.style.setProperty('--veio', `${i * 79}px`);
    button.innerHTML = '<span class="miniaturas" aria-hidden="true"></span><span class="letreiro"><b></b><small></small></span>';
    button.querySelector('b').textContent = b.title;
    button.querySelector('small').textContent = b.rolls.length;
    button.onclick = () => enterBook(b, button);
    return button;
  });
  const matthew = books.findIndex(b => b.id === 'Matthæus');
  const testaments = [['Antigo Testamento', 0, matthew], ['Novo Testamento', matthew, books.length]];

  // Partition each Testament into full-width shelves in catalogue order. Try
  // breaks only between books. Prefer near-square niches, few rails and enough
  // room for the shortest labels. A book never needs a second nameplate.
  function shelvesFor(start, end, columns, width) {
    const best = [];
    best[start] = {cost:0};
    for (let i = start; i < end; i++) {
      let n = 0, shortest = Infinity;
      for (let j = i + 1; j <= end && (j - i) * 44 <= width; j++) {
        const size = books[j - 1].rolls.length;
        n += size; shortest = Math.min(shortest, size);
        const rows = Math.min(shortest, Math.max(1, Math.round(n / columns)));
        const crowding = Math.max(0, 44 - width * shortest / n) / 44;
        // Price unused capacity as well as crowding: a one-chapter book
        // by itself on a whole shelf would otherwise cost almost nothing.
        const capacity = rows * columns;
        const cost = best[i].cost + 4 + (n - capacity) ** 2 / capacity + n * crowding ** 2 * .4;
        if (!best[j] || cost < best[j].cost) best[j] = {cost, start:i, end:j, rows, n};
      }
    }
    const plan = [];
    for (let j = end; j > start; j = best[j].start) plan.unshift(best[j]);
    return plan;
  }
  function miniatures(i, rows) {
    const box = volumes[i].firstElementChild, rolls = books[i].rolls;
    if (box.childElementCount === rows) return;
    box.replaceChildren();
    for (let r = 0; r < rows; r++) {
      // Spread any remainder over the rows instead of leaving empty bays.
      const line = document.createElement('span');
      const boundary = k => Math.round(k * rolls.length / rows);
      for (const roll of rolls.slice(boundary(r), boundary(r + 1))) {
        const cell = document.createElement('i');
        cell.dataset.rolo = roll.chapter;
        const d = diameterOf(roll);
        cell.style.flexGrow = 50 + d;
        cell.style.setProperty('--tom', `${(roll.words % 4) * 100 / 3}%`);
        cell.style.setProperty('--rolo', `${Math.min(88, 36 + .63 * d)}cqmin`);
        line.append(cell);
      }
      box.append(line);
    }
  }
  const distance = $('estante-distancia');
  const groups = testaments.map(([title, start, end]) => {
    const heading = document.createElement('h3');
    heading.textContent = `${title} · ${count(end - start, 'livro')}`;
    const group = document.createElement('div'); group.className = 'livros-fileira';
    group.setAttribute('role', 'group'); group.setAttribute('aria-label', title);
    wall.append(heading, group);
    return {heading, group, start, end};
  });
  let distant = false, geometry;
  const bandHeight = band => Math.max(44, 18 + band.rows * 13);
  function arrange() {
    const width = wall.clientWidth, height = wall.clientHeight;
    if (!width || !height) return;
    const focused = document.activeElement;
    // Keep normal-size touch targets by default. For a distant view, re-pack
    // at a wider virtual width before reducing the shelves, never the controls.
    const space = height - groups.reduce((h, g) => h + g.heading.offsetHeight, 0);
    const plan = scale => {
      const columns = Math.max(1, Math.round(Math.min(width / (14 * scale), Math.sqrt(total * width / (height * .72)))));
      return groups.map(g => shelvesFor(g.start, g.end, columns, Math.max(width / scale, 44)));
    };
    const needed = layout => layout.flat().reduce((h, band) => h + bandHeight(band), 0);
    let scale = 1, layout = plan(scale);
    distance.hidden = needed(layout) <= space || !CSS.supports('zoom', '.8');
    if (distant && !distance.hidden) {
      for (let percent = 96; percent >= 24 && needed(layout) * scale > space - 1; percent -= 4) {
        scale = percent / 100; layout = plan(scale);
      }
    }
    distance.title = scale < 1 ? 'Aproximar a estante' : 'Ver a estante inteira';
    distance.setAttribute('aria-label', distance.title);
    distance.classList.toggle('distante', scale < 1);
    const key = `${width}:${scale}:${layout.flat().map(b => `${b.end}/${b.rows}`).join()}`;
    if (geometry === key) return;
    geometry = key;
    wall.style.setProperty('--escala', scale);
    for (const [k, {group}] of groups.entries()) {
      group.replaceChildren();
      for (const band of layout[k]) {
        const shelf = document.createElement('div'); shelf.className = 'prateleira';
        shelf.style.flexGrow = band.n;
        shelf.style.minHeight = `${bandHeight(band)}px`;
        for (let i = band.start; i < band.end; i++) {
          miniatures(i, band.rows);
          shelf.append(volumes[i]);
        }
        group.append(shelf);
      }
    }
    // Measure actual type, including user font substitutions. Full book names
    // remain available on focus and hover even on the narrowest brass plates.
    for (const [i, el] of volumes.entries()) {
      el.querySelector('b').textContent = books[i].title;
      el.querySelector('small').hidden = false;
    }
    const measures = volumes.map(el => [el.clientWidth - 16, el.querySelector('b').offsetWidth, el.querySelector('small').offsetWidth]);
    measures.forEach(([space, name, number], i) => {
      if (name + number + 5 > space) volumes[i].querySelector('small').hidden = true;
      if (name > space) volumes[i].querySelector('b').textContent = abbreviations[i] || books[i].title;
    });
    if (volumes.includes(focused)) focusBook(focused);
  }
  distance.onclick = () => {
    distant = !distant; arrange(); focusBook(origin);
  };
  new ResizeObserver(arrange).observe(wall);

  // A scroll seen end-on: each half turn adds a little to the radius.
  // The area around the core represents the amount of parchment, so the
  // diameter grows with the square root of the word count, on one common scale.
  function spiral(turns) {
    const step = 39 / (turns * 2);
    let path = 'M59 50';
    for (let n = 1; n <= turns * 2; n++) {
      const r = 9 + n * step;
      path += ` A${r} ${r} 0 0 1 ${50 + (n % 2 ? -r : r)} 50`;
    }
    return `<svg aria-hidden="true" viewBox="0 0 100 100" fill="none"><path d="${path}"/></svg>`;
  }
  function cubby(roll) {
    const button = document.createElement('button');
    const diameter = diameterOf(roll);
    const audio = recording(roll);
    button.type = 'button'; button.className = 'nicho'; button.tabIndex = -1;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', `Capítulo ${roll.chapter}, ${count(roll.words, 'palavra')}, ${audio ? 'com áudio' : 'somente leitura'}`);
    button.style.setProperty('--diametro', `${diameter / 16}rem`);
    button.style.setProperty('--giro', `${45 + roll.words % 85}deg`);
    button.style.setProperty('--veio', `${roll.chapter * 89}px`);
    button.innerHTML = `<span class="guardado" aria-hidden="true">
      <span class="espiral">${spiral(Math.round(diameter / 8))}</span>
      ${audio ? '<i>▶</i>' : ''}</span><span class="etiqueta">${roll.chapter}</span>`;
    return button;
  }
  function selectRoll(index, focus = false) {
    const previous = shelves.querySelector('[aria-pressed=true]');
    if (previous) { previous.setAttribute('aria-pressed', 'false'); previous.tabIndex = -1; }
    chapter.selectedIndex = index;
    remembered.set(book.id, index);
    const button = shelves.children[index], roll = currentRoll();
    button.setAttribute('aria-pressed', 'true'); button.tabIndex = 0;
    $('estante-versos').textContent = count(roll.verses, 'versículo');
    $('estante-palavras').textContent = count(roll.words, 'palavra');
    hear.hidden = !recording(roll);
    if (focus) button.focus({preventScroll:true});
    button.scrollIntoView({block:'nearest', inline:'nearest'});
  }
  function fill(b) {
    $('estante-livro').textContent = b.title;
    drawer.style.maxWidth = `${Math.max(40, b.rolls.length * 7)}rem`;
    $('estante-total').textContent = count(b.rolls.length, 'capítulo');
    const available = b.rolls.filter(recording).length;
    $('estante-selo').hidden = !available;
    $('estante-disponivel').textContent = available ? `${available} com áudio` : 'Somente leitura';
    chapter.replaceChildren(...b.rolls.map(r => new Option(r.chapter, r.chapter)));
    shelves.replaceChildren(...b.rolls.map(cubby));
    shelves.parentElement.scrollTop = 0;
    selectRoll(remembered.get(b.id) ?? 0);
  }
  chapter.onchange = () => selectRoll(chapter.selectedIndex);
  shelves.onclick = event => {
    const target = event.target.closest('.nicho');
    if (target) selectRoll([...shelves.children].indexOf(target));
  };
  // A single tab stop even for Psalms. Vertical arrows find the closest centre
  // on the adjacent shelf; rows need not contain the same number of rolls.
  function move(event, cells, select) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    let i = cells.indexOf(event.target);
    if (i < 0) return;
    switch (event.key) {
      case 'ArrowRight': i++; break;
      case 'ArrowLeft': i--; break;
      case 'Home': i = 0; break;
      case 'End': i = cells.length - 1; break;
      case 'ArrowUp': case 'ArrowDown': {
        const dir = event.key === 'ArrowDown' ? 1 : -1;
        const y = cells[i].offsetTop;
        const center = el => el.offsetLeft + el.offsetWidth / 2;
        const x = center(cells[i]);
        let j = i;
        while (cells[j] && cells[j].offsetTop === y) j += dir;
        const row = cells[j]?.offsetTop;
        for (let best = Infinity; cells[j] && cells[j].offsetTop === row; j += dir) {
          const distance = Math.abs(center(cells[j]) - x);
          if (distance < best) { i = j; best = distance; }
        }
        break;
      }
      default: return;
    }
    event.preventDefault();
    if (cells[i]) select(i);
  }
  shelves.onkeydown = event => move(event, [...shelves.children], i => selectRoll(i, true));
  wall.onkeydown = event => move(event, volumes, i => focusBook(volumes[i]));

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let origin = volumes[0], motion = [];
  function focusBook(button) {
    origin.tabIndex = -1; origin = button; origin.tabIndex = 0;
    origin.focus({preventScroll:true});
    if (!motion.length) origin.scrollIntoView({block:'nearest'});
  }
  function settle() {
    for (const animation of motion) animation.cancel();
    motion = [];
    drawer.hidden = !wall.inert;
  }
  // Both planes use the same camera centre, from the miniature section
  // to the full-size chapter case.
  function zoom(out) {
    if (reduced.matches || !drawer.animate) { settle(); return; }
    if (motion.length) { for (const a of motion) a.reverse(); return; }
    const source = origin.getBoundingClientRect(), target = drawer.getBoundingClientRect();
    const x = source.left + source.width / 2 - target.left - target.width / 2;
    const y = source.top + source.height / 2 - target.top - target.height / 2;
    const small = `translate(${x}px,${y}px) scale(${source.width / target.width},${source.height / target.height})`;
    const large = `translate(${-3 * x}px,${-3 * y}px) scale(3)`;
    const timing = {duration:560, easing:'cubic-bezier(.38,.03,.19,1)', direction:out ? 'reverse' : 'normal'};
    motion = [wall.animate([{transform:'none', opacity:1}, {opacity:0, offset:.78}, {transform:large, opacity:0}], timing),
      drawer.animate([{transform:small, opacity:0}, {opacity:0, offset:.17}, {opacity:1, offset:.30}, {transform:'none', opacity:1}], timing)];
    const flight = motion[1];
    flight.onfinish = () => { if (motion.includes(flight)) settle(); };
  }
  function enterBook(b, button) {
    settle();
    book = b; focusBook(button);
    drawer.hidden = false; drawer.inert = false;
    fill(b);
    wall.inert = true;
    shelves.children[chapter.selectedIndex].focus({preventScroll:true});
    zoom(false);
  }
  function back() {
    drawer.inert = true; wall.inert = false;
    focusBook(origin); zoom(true);
  }
  $('estante-voltar').onclick = back;
  drawer.parentElement.onclick = event => { if (wall.inert && event.target === drawer.parentElement) back(); };
  // A dialog's native cancel event may stop being cancelable after repeated
  // Escapes. Handle the inner level first; leave closing the dialog native.
  drawer.onkeydown = event => {
    if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) {
      event.preventDefault(); back();
    }
  };
  dialog.oncancel = event => { if (wall.inert && event.cancelable) { event.preventDefault(); back(); } };
  dialog.onclose = settle;
  reduced.addEventListener('change', settle);
  window.addEventListener('resize', () => { if (motion.length) settle(); });
  let lastAudio;
  $('ouvir-estante').addEventListener('click', () => {
    const active = [...recordings].find(([, button]) => button.getAttribute('aria-pressed') === 'true')?.[0];
    if (active !== lastAudio) {
      lastAudio = active;
      const i = books.findIndex(b => b.id === 'Genesis');
      remembered.set('Genesis', Math.max(0, books[i].rolls.findIndex(r => r.chapter === active)));
      origin.tabIndex = -1; origin = volumes[i];
    }
    wall.inert = false; settle();
    dialog.showModal(); arrange(); focusBook(origin);
  });
  $('estante-fechar').onclick = () => dialog.close();
  hear.onclick = () => {
    const target = recording(currentRoll());
    dialog.close(); target.click();
    const play = $('ouvir-tocar'); play.focus({preventScroll:true}); play.click();
  };
  $('estante-ler').onclick = () => {
    const roll = currentRoll();
    const hash = `#${encodeURIComponent(book.id)}/${roll.chapter}/${roll.first}`;
    dialog.close();
    // The reader already handles references, including non-ASCII book IDs.
    $('tab-reader').click(); $('tab-reader').focus();
    if (location.hash !== hash) location.replace(hash);
    else $('verse-' + roll.first)?.scrollIntoView({block:'nearest'});
  };
})();
