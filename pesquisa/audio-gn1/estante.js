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
    <div class="estante-indice">
      <button type="button" id="livro-antes" aria-label="Livro anterior">‹</button>
      <select id="estante-livro" aria-label="Livro" autofocus></select>
      <button type="button" id="livro-depois" aria-label="Próximo livro">›</button>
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
    </div>`;
  $('view-listen').append(dialog);
  const book = $('estante-livro'), chapter = $('estante-capitulo'), shelves = $('nichos');
  const hear = $('estante-ouvir');
  // The existing chapter buttons are the authority for available recordings.
  const recordings = new Map([...document.querySelectorAll('.ouvir-capitulos [data-capitulo]')]
    .map(button => [Number(button.dataset.capitulo), button]));
  const recording = roll => book.value === 'Genesis' && recordings.get(roll.chapter);
  const currentBook = () => books[book.selectedIndex];
  const currentRoll = () => currentBook().rolls[chapter.selectedIndex];
  for (const b of books) book.add(new Option(b.title, b.id));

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
    const button = shelves.children[index], roll = currentRoll();
    button.setAttribute('aria-pressed', 'true'); button.tabIndex = 0;
    $('estante-versos').textContent = count(roll.verses, 'versículo');
    $('estante-palavras').textContent = count(roll.words, 'palavra');
    hear.hidden = !recording(roll);
    if (focus) button.focus({preventScroll:true});
    button.scrollIntoView({block:'nearest', inline:'nearest'});
  }
  function fill(index) {
    const b = currentBook();
    $('livro-antes').disabled = book.selectedIndex === 0;
    $('livro-depois').disabled = book.selectedIndex === books.length - 1;
    $('estante-total').textContent = count(b.rolls.length, 'capítulo');
    const available = b.rolls.filter(recording).length;
    $('estante-selo').hidden = !available;
    $('estante-disponivel').textContent = available ? `${available} com áudio` : 'Somente leitura';
    chapter.replaceChildren(...b.rolls.map(r => new Option(r.chapter, r.chapter)));
    shelves.replaceChildren(...b.rolls.map(cubby));
    shelves.parentElement.scrollTop = 0;
    selectRoll(index);
  }
  book.onchange = () => fill(0);
  chapter.onchange = () => selectRoll(chapter.selectedIndex);
  $('livro-antes').onclick = () => { book.selectedIndex--; fill(0); };
  $('livro-depois').onclick = () => { book.selectedIndex++; fill(0); };
  shelves.onclick = event => {
    const target = event.target.closest('.nicho');
    if (target) selectRoll([...shelves.children].indexOf(target));
  };
  // A single tab stop even for Psalms. Vertical arrows find the closest centre
  // on the adjacent shelf; rows need not contain the same number of rolls.
  shelves.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const cells = [...shelves.children];
    let i = chapter.selectedIndex;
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
    if (cells[i]) selectRoll(i, true);
  };
  // Keep the browsed shelf in memory. Follow the player if the listener
  // switches to a different recording with the chapter shortcuts.
  let lastAudio;
  $('ouvir-estante').addEventListener('click', () => {
    const active = [...recordings].find(([, button]) => button.getAttribute('aria-pressed') === 'true')?.[0];
    dialog.showModal();
    if (!shelves.childElementCount || active !== lastAudio) {
      lastAudio = active;
      book.value = 'Genesis';
      fill(Math.max(0, currentBook().rolls.findIndex(r => r.chapter === active)));
    } else selectRoll(chapter.selectedIndex);
  });
  $('estante-fechar').onclick = () => dialog.close();
  hear.onclick = () => {
    const target = recording(currentRoll());
    dialog.close(); target.click();
    const play = $('ouvir-tocar'); play.focus({preventScroll:true}); play.click();
  };
  $('estante-ler').onclick = () => {
    const roll = currentRoll();
    const hash = `#${encodeURIComponent(book.value)}/${roll.chapter}/${roll.first}`;
    dialog.close();
    // The reader already handles references, including non-ASCII book IDs.
    $('tab-reader').click(); $('tab-reader').focus();
    if (location.hash !== hash) location.replace(hash);
    else $('verse-' + roll.first)?.scrollIntoView({block:'nearest'});
  };
})();
