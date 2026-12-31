// Private Ouvir assembly. There is one physical cabinet, even during a zoom.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const books = JSON.parse($('estante-livros').textContent);
  const digits = new Intl.NumberFormat('pt-BR');
  const count = (n, name) => `${digits.format(n)} ${name}${n === 1 ? '' : 's'}`;
  const total = books.reduce((sum, b) => sum + b.rolls.length, 0);
  const dialog = document.createElement('dialog');
  dialog.id = 'estante'; dialog.setAttribute('aria-label', 'Estante de pergaminhos');
  dialog.innerHTML = `
    <div class="estante-tampa">
      <div id="estante-geral"><h2>Estante de pergaminhos</h2>
        <span>${count(books.length, 'livro')} · ${count(total, 'pergaminho')}</span></div>
      <button type="button" id="estante-distancia" hidden>
        <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
          <circle cx="10" cy="10" r="7"/><path d="M15 15L22 22M7 10H13"/><path class="mais" d="M10 7V13"/>
        </svg>
      </button>
      <div id="estante-indice" hidden>
        <button type="button" id="estante-voltar" aria-label="Voltar a todos os livros">‹ Livros</button>
        <h2 id="estante-livro"></h2><span id="estante-total"></span>
        <span id="estante-disponivel"></span>
      </div>
      <button type="button" id="estante-fechar" aria-label="Fechar estante">×</button>
    </div>
    <div class="estante-palco">
      <div id="estante-livros-todos" tabindex="-1"><div id="estante-trilho"><div id="estante-movel"></div></div></div>
      <div id="estante-rolos" role="group" aria-labelledby="estante-livro" hidden>
        <label>Capítulo <select id="estante-capitulo"></select></label>
        <span id="estante-detalhe" aria-live="polite" aria-atomic="true"><span id="estante-versos"></span><span class="separador"> · </span><span id="estante-palavras"></span></span>
        <div class="estante-acoes">
          <button type="button" id="estante-ler">Ler</button>
          <button type="button" id="estante-ouvir"><span aria-hidden="true">▶</span> Ouvir</button>
        </div>
      </div>
    </div>`;
  $('view-listen').append(dialog);
  const wall = $('estante-livros-todos'), stage = wall.parentElement;
  const rail = $('estante-trilho'), cabinet = $('estante-movel');
  const controls = $('estante-rolos'), chapter = $('estante-capitulo');
  const hear = $('estante-ouvir'), distance = $('estante-distancia');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const recordings = new Map([...document.querySelectorAll('.ouvir-capitulos [data-capitulo]')]
    .map(button => [Number(button.dataset.capitulo), button]));
  const recording = (b, roll) => b.id === 'Genesis' && recordings.get(roll.chapter);
  const abbreviations = ('Gn Ex Lv Nm Dt Js Jz Rt 1Sm 2Sm 1Rs 2Rs 1Cr 2Cr Esd Ne Tb Jt Est Jó Sl Pr Ecl Ct Sb Eclo ' +
    'Is Jr Lm Br Ez Dn Os Jl Am Ab Jn Mq Na Hab Sf Ag Zc Ml 1Mc 2Mc Mt Mc Lc Jo At Rm 1Cor 2Cor Gl Ef Fl Cl ' +
    '1Ts 2Ts 1Tm 2Tm Tt Fm Hb Tg 1Pd 2Pd 1Jo 2Jo 3Jo Jd Ap').split(' ');
  const matthew = books.findIndex(b => b.id === 'Matthæus');
  const remembered = new Map();
  let origin = 0, active = -1, distant = false, overviewTop = 0, lastAudio;
  let layout, flight;

  // The chapter buttons and scrolls are built once. At a distance each box
  // has a single transparent book button over its (inert) chapter buttons.
  const volumes = books.map((b, i) => {
    const box = document.createElement('div');
    box.className = 'caixa'; box.dataset.livro = b.id;
    box.style.setProperty('--veio', `${i * 79}px`);
    box.innerHTML = `<div class="rolos" role="group" inert></div>
      <span class="letreiro" aria-hidden="true"><b></b><small></small></span>
      <button type="button" class="secao" tabindex="-1"></button>`;
    const button = box.querySelector('.secao'), grid = box.firstElementChild;
    button.dataset.livro = b.id;
    button.title = `${b.title}, ${count(b.rolls.length, 'capítulo')}`;
    button.setAttribute('aria-label', button.title);
    grid.setAttribute('aria-label', button.title);
    button.onclick = () => enter(i);
    const name = box.querySelector('b'), number = box.querySelector('small');
    number.textContent = b.rolls.length;
    const cells = b.rolls.map((roll, j) => {
      const cell = document.createElement('button');
      cell.type = 'button'; cell.className = 'nicho'; cell.tabIndex = -1;
      const audio = recording(b, roll);
      cell.setAttribute('aria-label', `Capítulo ${roll.chapter}, ${count(roll.words, 'palavra')}, ${audio ? 'com áudio' : 'somente leitura'}`);
      cell.setAttribute('aria-pressed', 'false');
      cell.dataset.rolo = roll.chapter;
      const d = Math.sqrt(540 + 5.8 * roll.words);
      cell.style.flexGrow = 50 + d;
      cell.style.setProperty('--tom', `${(roll.words % 4) * 100 / 3}%`);
      cell.style.setProperty('--rolo', `${Math.min(89, 28 + .75 * d)}cqmin`);
      cell.innerHTML = `<span class="guardado" aria-hidden="true"></span><span class="etiqueta${roll.chapter >= 100 ? ' longa' : ''}">${roll.chapter}</span>${audio ? '<i aria-hidden="true">▶</i>' : ''}`;
      cell.onclick = () => selectRoll(j, true);
      return cell;
    });
    return {box, button, grid, name, number, cells};
  });
  const groups = [['Antigo Testamento', 0, matthew], ['Novo Testamento', matthew, books.length]].map(([title, start, end]) => {
    const heading = document.createElement('h3');
    heading.textContent = `${title} · ${count(end - start, 'livro')}`;
    const group = document.createElement('div'); group.className = 'caixaria';
    group.setAttribute('role', 'group'); group.setAttribute('aria-label', title);
    for (const v of volumes.slice(start, end)) group.append(v.box);
    cabinet.append(heading, group);
    return {heading, group, start, end};
  });

  // Ordered rectangular subdivision. Split along either axis, never inside
  // a book. Charge for long strips and undersized plates, not for breaking
  // alignment between adjacent boxes. Cache similar aspect ratios per range.
  const sums = [0];
  for (const {rolls} of books) sums.push(sums.at(-1) + Math.max(7, rolls.length + Math.sqrt(rolls.length)));
  const weight = (a, b) => sums[b] - sums[a];
  function partition(start, end, width, height) {
    const cache = new Map();
    function solve(a, b, w, h) {
      if (a + 1 === b) {
        const ratio = Math.log(w / h / 1.22);
        const strip = Math.max(0, Math.abs(Math.log(w/h)) - .82);
        const short = Math.max(0, 44 - Math.min(w,h));
        return {minW:44, minH:44, cost:(ratio ** 2 + 12 * strip ** 2) * Math.sqrt(weight(a,b)) + short ** 2 * .25};
      }
      const key = `${a}:${b}:${Math.round(6 * Math.log(w/h))}`;
      if (cache.has(key)) return cache.get(key);
      let best = {cost:Infinity};
      for (let k = a + 1; k < b; k++) {
        const f = weight(a,k) / weight(a,b);
        if ((f < .19 && k > a + 1) || (f > .81 && k < b - 1)) continue;
        for (const across of [true, false]) {
          if (across ? w < .73 * h : w > 1.95 * h) continue;
          const first = solve(a,k,across ? w*f : w,across ? h : h*f);
          if (first.cost >= best.cost) continue;
          const second = solve(k,b,across ? w*(1-f) : w,across ? h : h*(1-f));
          const minW = across ? first.minW + second.minW : Math.max(first.minW,second.minW);
          const minH = across ? Math.max(first.minH,second.minH) : first.minH + second.minH;
          const cost = first.cost + second.cost + Math.max(0, minW-w, minH-h);
          if (cost < best.cost) best = {cost, k, across, f, first, second, minW, minH};
        }
      }
      cache.set(key, best);
      return best;
    }
    const boxes = [];
    function place(node, i, x, y, w, h) {
      if (!node.k) { boxes.push({i, x, y, w, h}); return; }
      const side = node.across ? w : h;
      const key = node.across ? 'minW' : 'minH';
      const a = node.first[key], b = node.second[key];
      const f = side < a+b ? a/(a+b) : Math.max(a/side, Math.min(1-b/side, node.f));
      const dx = node.across ? w * f : 0, dy = node.across ? 0 : h * f;
      place(node.first, i, x, y, dx || w, dy || h);
      place(node.second, node.k, x+dx, y+dy, w-dx, h-dy);
    }
    place(solve(start,end,width,height), start, 0,0,width,height);
    return boxes;
  }
  function pack(width, height) {
    let y = 0;
    const boxes = [];
    for (const g of groups) {
      const h = (height - 48) * weight(g.start,g.end) / sums.at(-1);
      g.heading.style.top = `${y}px`;
      y += 24;
      g.group.style.top = `${y}px`; g.group.style.height = `${h}px`;
      for (const rect of partition(g.start, g.end, width, h)) {
        const {i,x,y:top,w} = rect, v = volumes[i];
        const n = v.cells.length;
        const rows = Math.max(n >= 7 ? 2 : 1, Math.min(n, Math.round(Math.sqrt(n * (rect.h-18) / (w-6)))));
        Object.assign(v.box.style, {left:`${x}px`, top:`${top}px`, width:`${w}px`, height:`${rect.h}px`});
        if (v.grid.childElementCount !== rows) {
          const lines = [];
          for (let r = 0; r < rows; r++) {
            const line = document.createElement('div');
            line.append(...v.cells.slice(Math.round(n*r/rows), Math.round(n*(r+1)/rows)));
            lines.push(line);
          }
          v.grid.replaceChildren(...lines);
        }
        v.name.textContent = books[i].title; v.number.hidden = false;
        boxes.push({...rect, y:top+y, rows, cols:Math.ceil(n/rows)});
      }
      y += h;
    }
    const plateSizes = volumes.map(v => [v.name.offsetWidth, v.number.offsetWidth]);
    for (const [i, [name, number]] of plateSizes.entries()) {
      const v = volumes[i], space = boxes[i].w - 15;
      v.number.hidden = name + number + 5 > space;
      if (name > space) v.name.textContent = abbreviations[i];
    }
    return boxes;
  }

  // One world transform for all 1,334 rolls. The rail supplies native pan
  // bounds; the animated delta compensates for the new scroll offset, even
  // if another flight is interrupted. No camera movement reflows a box.
  function stopFlight() {
    flight?.cancel(); flight = null;
  }
  function moveCamera(animate) {
    const from = cabinet.getBoundingClientRect();
    stopFlight();
    const {width, height, boxes, scale} = layout;
    const close = active !== -1;
    controls.hidden = !close; $('estante-indice').hidden = !close;
    $('estante-geral').hidden = close; distance.hidden = close || !layout.canFit;
    wall.style.bottom = `${controls.offsetHeight}px`;
    const W = wall.clientWidth, H = wall.clientHeight;
    let zoom = scale, left = 0, top = overviewTop;
    if (close) {
      const {x,y,w,h,rows,cols} = boxes[active];
      // Reserve some of the frame for neighbouring books. For a large box
      // on a phone, allow panning rather than shrinking the chapter numbers.
      const fit = Math.min(.79 * W / w, .79 * H / h);
      const usable = Math.max(29 * cols / (w - 6), 29 * rows / (h - 20));
      zoom = Math.min(5, Math.max(fit, usable, 1.65));
      left = (x + w / 2) * zoom - W / 2;
      top = (y + h / 2) * zoom - H / 2;
      const labelScale = Math.max(.74, Math.min(1.16, .74 * zoom / usable));
      volumes[active].box.style.setProperty('--inverse', labelScale / zoom);
    }
    cabinet.classList.toggle('perto', close);
    cabinet.style.setProperty('--placa', Math.min(1, 2.3 / zoom));
    rail.style.width = `${width * zoom}px`; rail.style.height = `${height * zoom}px`;
    const target = `translate(0px,0px) scale(${zoom})`;
    cabinet.style.transform = target;
    wall.scrollTo(left,top);
    if (close) reveal(volumes[active].cells[chapter.selectedIndex]);
    else reveal(volumes[origin].button, true);
    if (!animate || reduced.matches || !cabinet.animate) return;
    const to = cabinet.getBoundingClientRect();
    const source = `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / width})`;
    flight = cabinet.animate([{transform:source},{transform:target}], {duration:630,easing:'cubic-bezier(.32,.02,.18,1)'});
    flight.onfinish = event => { if (flight === event.target) stopFlight(); };
  }
  function reveal(el, returning = false) {
    const r = el.getBoundingClientRect(), frame = wall.getBoundingClientRect();
    if (returning && r.bottom > frame.top && r.top < frame.bottom) return;
    const shift = (a,b,low,high) => a < low ? a-low : b > high ? b-high : 0;
    wall.scrollBy(shift(r.left,r.right,frame.left,frame.right),shift(r.top,r.bottom,frame.top,frame.bottom));
  }
  function arrange() {
    const W = stage.clientWidth, H = stage.clientHeight;
    if (!W || !H) return;
    const canFit = W * (H-48) < 510000;
    const scale = distant && canFit ? Math.sqrt(W * Math.max(1, H-48) / 510000) : 1;
    const width = W / scale, height = Math.max(H / scale, 48 + 510000 / width);
    distance.title = scale < 1 ? 'Aproximar a estante' : 'Ver a estante inteira';
    distance.setAttribute('aria-label', distance.title);
    distance.classList.toggle('distante', scale < 1);
    if (layout?.width !== width || layout.height !== height || layout.scale !== scale) {
      cabinet.style.width = `${width}px`; cabinet.style.height = `${height}px`;
      layout = {width, height, scale, canFit, boxes:pack(width,height)};
    }
    moveCamera(false);
  }
  distance.onclick = () => { distant = !distant; overviewTop = 0; arrange(); focusBook(origin); };
  new ResizeObserver(() => {
    if (!dialog.open) return;
    if (active === -1) overviewTop = wall.scrollTop;
    arrange();
  }).observe(stage);
  reduced.addEventListener('change', stopFlight);

  function selectRoll(index, focus = false, entering = false) {
    const b = books[active], v = volumes[active], roll = b.rolls[index];
    const old = v.grid.querySelector('[aria-pressed=true]');
    if (old) { old.setAttribute('aria-pressed', 'false'); old.tabIndex = -1; }
    remembered.set(b.id, index); chapter.selectedIndex = index;
    const cell = v.cells[index];
    cell.setAttribute('aria-pressed','true'); cell.tabIndex = 0;
    $('estante-versos').textContent = count(roll.verses, 'versículo');
    $('estante-palavras').textContent = count(roll.words, 'palavra');
    hear.hidden = !recording(b, roll);
    if (focus) cell.focus({preventScroll:true});
    if (!entering) { stopFlight(); reveal(cell); }
  }
  function deactivate() {
    if (active === -1) return;
    const v = volumes[active];
    v.grid.inert = true; v.grid.removeAttribute('id'); v.button.hidden = false;
    v.box.classList.remove('aberta'); active = -1;
  }
  function enter(i) {
    if (active === -1) overviewTop = wall.scrollTop;
    deactivate();
    volumes[origin].button.tabIndex = -1; active = origin = i;
    const b = books[i], v = volumes[i];
    $('estante-livro').textContent = b.title;
    $('estante-total').textContent = count(b.rolls.length, 'capítulo');
    const available = b.rolls.filter(r => recording(b,r)).length;
    $('estante-disponivel').textContent = available ? `▶ ${available} com áudio` : 'Somente leitura';
    chapter.replaceChildren(...b.rolls.map(r => new Option(r.chapter, r.chapter)));
    v.button.hidden = true; v.grid.inert = false; v.grid.id = 'nichos'; v.box.classList.add('aberta');
    selectRoll(remembered.get(b.id) ?? 0, true, true);
    moveCamera(true);
  }
  function focusBook(i, returning = false) {
    volumes[origin].button.tabIndex = -1; origin = i;
    const button = volumes[i].button;
    button.tabIndex = 0; button.focus({preventScroll:true});
    if (!flight && !returning) reveal(button);
  }
  function back() {
    deactivate(); moveCamera(true); focusBook(origin, true);
  }
  $('estante-voltar').onclick = back;
  chapter.onchange = () => selectRoll(chapter.selectedIndex);
  dialog.onkeydown = event => {
    if (event.key === 'Escape' && active !== -1 && !event.defaultPrevented && !event.isComposing) {
      event.preventDefault(); back(); return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || !cabinet.contains(event.target)) return;
    const close = active !== -1;
    const cells = close ? volumes[active].cells : volumes.map(v => v.button);
    let i = cells.indexOf(event.target);
    if (i < 0) return;
    switch (event.key) {
      case 'ArrowRight': i++; break;
      case 'ArrowLeft': i--; break;
      case 'Home': i = 0; break;
      case 'End': i = cells.length - 1; break;
      case 'ArrowUp': case 'ArrowDown': {
        const dir = event.key === 'ArrowDown' ? 1 : -1;
        const rect = cells[i].getBoundingClientRect();
        let best = Infinity;
        for (const [j, cell] of cells.entries()) {
          const r = cell.getBoundingClientRect();
          const gap = dir > 0 ? r.top - rect.bottom : rect.top - r.bottom;
          if (gap < -1) continue;
          const distance = gap + Math.abs((r.left + r.right - rect.left - rect.right) / 2);
          if (distance < best) { best = distance; i = j; }
        }
        break;
      }
      default: return;
    }
    event.preventDefault();
    if (cells[i]) { stopFlight(); if (close) selectRoll(i,true); else focusBook(i); }
  };
  dialog.oncancel = event => { if (active !== -1 && event.cancelable) { event.preventDefault(); back(); } };
  dialog.onclose = () => { stopFlight(); deactivate(); };
  $('ouvir-estante').addEventListener('click', () => {
    const current = [...recordings].find(([, b]) => b.getAttribute('aria-pressed') === 'true')?.[0];
    if (current !== lastAudio) {
      lastAudio = current;
      const i = books.findIndex(b => b.id === 'Genesis');
      remembered.set('Genesis', Math.max(0, books[i].rolls.findIndex(r => r.chapter === current)));
      volumes[origin].button.tabIndex = -1; origin = i; overviewTop = 0;
    }
    dialog.showModal(); arrange(); focusBook(origin);
  });
  $('estante-fechar').onclick = () => dialog.close();
  hear.onclick = () => {
    const b = books[active], target = recording(b, b.rolls[chapter.selectedIndex]);
    dialog.close(); target.click();
    const play = $('ouvir-tocar'); play.focus({preventScroll:true}); play.click();
  };
  $('estante-ler').onclick = () => {
    const b = books[active], roll = b.rolls[chapter.selectedIndex];
    const hash = `#${encodeURIComponent(b.id)}/${roll.chapter}/${roll.first}`;
    dialog.close();
    $('tab-reader').click(); $('tab-reader').focus();
    if (location.hash !== hash) location.replace(hash);
    else $('verse-' + roll.first)?.scrollIntoView({block:'nearest'});
  };
})();
