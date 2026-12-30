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

  // One continuous shelf in catalogue order, not a paginated book picker.
  const volumes = [];
  const matthew = books.findIndex(b => b.id === 'Matthæus');
  for (const [title, group] of [['Antigo Testamento', books.slice(0, matthew)], ['Novo Testamento', books.slice(matthew)]]) {
    const heading = document.createElement('h3');
    heading.textContent = `${title} · ${count(group.length, 'livro')}`;
    const row = document.createElement('div'); row.className = 'livros-fileira';
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', title);
    for (const b of group) {
      const button = document.createElement('button');
      button.className = 'lombada'; button.type = 'button'; button.tabIndex = -1;
      button.dataset.livro = b.id;
      button.title = `${b.title}, ${count(b.rolls.length, 'capítulo')}`;
      button.setAttribute('aria-label', button.title);
      button.style.setProperty('--veio', `${13 + volumes.length * 23 % 74}%`);
      button.innerHTML = '<span></span><small></small>';
      button.firstElementChild.textContent = b.title;
      button.lastElementChild.textContent = b.rolls.length;
      button.onclick = () => enterBook(b, button);
      row.append(button); volumes.push(button);
    }
    wall.append(heading, row);
  }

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
    const diameter = Math.sqrt(540 + 5.8 * roll.words);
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
  // Both planes use the same camera centre. A clicked spine grows in place
  // and dissolves into the chapter case travelling out of that exact rectangle.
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
  dialog.oncancel = event => { if (wall.inert) { event.preventDefault(); back(); } };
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
    dialog.showModal(); focusBook(origin);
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
