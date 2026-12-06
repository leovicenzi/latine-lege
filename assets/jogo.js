(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const boot = JSON.parse($('game-data').textContent), model = window.LatineLegePuzzle;
  const esc = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const screen = $('screen');
  let index = 0, states = [], orders = [];
  const scene = () => boot.rounds[index];
  const state = () => states[index];
  const say = text => { $('status').textContent = text; };
  function theme() {
    const select = $('theme-select');
    let value = 'system';
    try { value = localStorage.getItem('latine-lege-theme') || 'system'; } catch (_) {}
    select.value = ['light','dark'].includes(value) ? value : 'system';
    select.addEventListener('change', () => {
      if (select.value === 'system') delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = select.value;
      try {
        if (select.value === 'system') localStorage.removeItem('latine-lege-theme');
        else localStorage.setItem('latine-lege-theme',select.value);
      } catch (_) { say('Tema aplicado nesta aba; armazenamento indisponível.'); }
    });
    $('theme-controls').hidden = false;
  }
  function begin() {
    index = 0;
    states = boot.rounds.map(() => model.create());
    orders = boot.rounds.map(s => model.shuffle(s.pieces));
    $('welcome').hidden = true; $('play').hidden = false;
    render();
  }
  function art() {
    return `<svg class="scene-art" viewBox="0 0 240 80" aria-hidden="true" focusable="false"><path class="sky" d="M16 68a104 54 0 0 1 208 0Z"/><path class="land" d="M16 68q52-38 104 0t104 0"/><path class="water" d="M40 73q20-8 40 0t40 0t40 0t40 0"/><circle class="star" cx="75" cy="29" r="3"/><circle class="star" cx="152" cy="23" r="2"/><path class="orbit" d="M116 42h13m-6-6v12"/></svg>`;
  }
  function render() {
    const s = scene();
    $('progress-label').textContent = `Cena ${index+1} de ${boot.rounds.length}`;
    $('progress').value = states.filter(s => s.solved).length;
    screen.innerHTML = `<section class="puzzle" aria-labelledby="scene-title" data-art="${esc(s.art)}">
      <p class="eyebrow">${esc(s.reference)}</p>
      <h1 id="scene-title" tabindex="-1">${esc(s.title)}</h1>
      <blockquote class="quote" lang="la">${esc(s.quote)}</blockquote>
      ${s.bridge ? `<p class="bridge">${esc(s.bridge)}</p>` : ''}
      <p id="instruction">Escolha um trecho. Depois toque em ＋ na cena.</p>
      <div class="pieces" role="group" aria-label="Trechos para encaixar">${orders[index].map(p => `<button class="piece" data-piece="${esc(p.id)}" aria-pressed="false"><span lang="la">${esc(p.text)}</span><small></small></button>`).join('')}</div>
      <div class="scene" role="group" aria-label="Cena a reconstruir">${art()}<div class="slots" data-count="${s.slots.length}">${s.slots.map(slot => `<button class="slot" data-slot="${esc(slot.id)}"><span class="slot-label"><span aria-hidden="true">${esc(slot.symbol)}</span> ${esc(slot.label)}</span><span class="slot-value" lang="la">Encaixar aqui</span><small class="slot-feedback"></small></button>`).join('')}</div></div>
      <div id="feedback" class="feedback" tabindex="-1" hidden></div>
      <div class="game-actions"><button id="primary" class="primary" disabled>Conferir cena</button><button id="help" class="quiet">Preciso de uma pista</button></div>
    </section>`;
    paint(); $('scene-title').focus();
  }
  function paint() {
    const s = scene(), st = state();
    for (const button of screen.querySelectorAll('[data-piece]')) {
      const id = button.dataset.piece;
      const used = Object.values(st.assignments).includes(id);
      button.setAttribute('aria-pressed',String(st.selected === id));
      button.classList.toggle('used',used);
      button.querySelector('small').textContent = st.selected === id ? 'Selecionado' : used ? st.solved ? 'Encaixado' : 'Na cena · pode mover' : '';
      button.disabled = st.solved;
    }
    for (const button of screen.querySelectorAll('[data-slot]')) {
      const slot = s.slots.find(slot => slot.id === button.dataset.slot);
      const piece = s.pieces.find(p => p.id === st.assignments[slot.id]);
      const value = button.querySelector('.slot-value');
      value.textContent = piece ? piece.text : '＋';
      if (piece) value.lang = 'la'; else value.removeAttribute('lang');
      button.setAttribute('aria-label',`${slot.label} ${piece ? piece.text : 'Vazio'}. ${st.selected ? 'Colocar trecho selecionado.' : piece ? 'Selecionar para mover.' : 'Escolha um trecho primeiro.'}`);
      button.classList.toggle('filled',Boolean(piece));
      button.classList.toggle('wrong',st.wrong.includes(slot.id));
      button.classList.toggle('correct',st.solved);
      button.querySelector('small').textContent = st.wrong.includes(slot.id) ? 'Reveja este encaixe' : st.solved ? '✓ Relação conferida' : '';
      button.disabled = st.solved;
    }
    screen.querySelector('.pieces').hidden = st.solved;
    $('primary').disabled = !st.solved && !model.ready(st,s);
    $('primary').textContent = st.solved ? index === boot.rounds.length-1 ? 'Concluir percurso →' : 'Próxima cena →' : 'Conferir cena';
    $('help').hidden = st.solved;
    $('help').textContent = st.assisted ? 'Mostrar o encaixe' : 'Preciso de uma pista';
    $('instruction').textContent = st.solved ? 'Leia a cena inteira antes de continuar.' : st.assisted ? s.hint : st.selected ? 'Agora escolha o lugar desse trecho na cena. Você pode trocar os encaixes.' : model.ready(st,s) ? 'Todos os trechos estão na cena. Toque em Conferir cena.' : 'Escolha um trecho. Depois toque em ＋ na cena.';
    screen.querySelector('.scene').classList.toggle('resolved',st.solved);
    const feedback = $('feedback');
    if (st.solved) {
      feedback.hidden = false;
      feedback.innerHTML = `<h2>${st.revealed ? 'Cena montada com ajuda' : 'Cena reconstruída!'}</h2><p class="reading">${esc(s.reading)}</p><p>${esc(s.discovery)}</p><small>Leitura e explicação próprias, não citação de tradução.</small>`;
    } else if (st.wrong.length) {
      feedback.hidden = false;
      feedback.innerHTML = `<h2>A cena ainda não corresponde ao texto.</h2><p>${esc(s.slots.find(slot => slot.id === st.wrong[0]).error)}</p><p>Mova os trechos e confira novamente. Não há perda de vidas nem limite de tentativas.</p>`;
    } else feedback.hidden = true;
    $('progress').value = states.filter(s => s.solved).length;
  }
  function summary() {
    $('progress-label').textContent = 'Percurso concluído'; $('progress').value = boot.rounds.length;
    const label = s => s.revealed ? 'Montada com ajuda' : s.assisted ? 'Com pista' : s.firstTry ? '1ª conferência · sem pista' : 'Após novas tentativas';
    screen.innerHTML = `<section class="summary" aria-labelledby="summary-title"><div class="emblem" aria-hidden="true">✧</div><p class="eyebrow">Três cenas · um pequeno percurso</p><h1 id="summary-title" tabindex="-1">Você ligou as partes do texto.</h1><p class="lead">Reconhecer uma família ajuda.<br>Ler a relação é o próximo passo.</p><ul class="results">${boot.rounds.map((s,i) => `<li><span>${esc(s.title)}</span><strong>${label(states[i])}</strong></li>`).join('')}</ul><p><span lang="la">terram → Terra</span>: de coisa criada a tema de uma descrição.<br><span lang="la">Deus → Dei</span>: de quem cria a “de Deus”.</p><p class="limit">São encaixes praticados nesta sessão, não uma certificação de leitura ou retenção. O próximo teste deve usar outros trechos, sem as mesmas pistas.</p><div class="game-actions"><a class="primary" href="../index.html#Genesis/1/1" target="_blank" rel="noopener">Ler os versículos completos ↗</a><button id="again" class="quiet">Jogar novamente</button></div></section>`;
    $('summary-title').focus(); say('Percurso concluído. Nada do estudo foi salvo.');
  }
  screen.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || !screen.contains(button)) return;
    if (button.id === 'again') { begin(); return; }
    const s = scene();
    if (button.dataset.piece) {
      states[index] = model.select(state(),s,button.dataset.piece); paint();
      say(state().selected ? `${s.pieces.find(p => p.id === state().selected).text} selecionado. Escolha um lugar na cena.` : 'Seleção desfeita.');
      if (event.detail === 0 && state().selected) screen.querySelector('[data-slot]').focus();
    } else if (button.dataset.slot) {
      const id = button.dataset.slot;
      if (state().selected) {
        states[index] = model.place(state(),s,id); paint();
        say(`${s.slots.find(slot => slot.id === id).label} ${s.pieces.find(p => p.id === state().assignments[id]).text}. Encaixado; confira a cena ao terminar.`);
      } else if (state().assignments[id]) {
        states[index] = model.select(state(),s,state().assignments[id]); paint(); say('Trecho selecionado. Escolha outro lugar para movê-lo.');
      } else say('Escolha primeiro um dos trechos acima da cena.');
    } else if (button.id === 'help') {
      states[index] = state().assisted ? model.reveal(state(),s) : model.hint(state()); paint();
      say(state().solved ? 'Cena montada com ajuda. Leia a explicação antes de continuar.' : s.hint);
      if (state().solved) $('feedback').focus();
    } else if (button.id === 'primary') {
      if (state().solved) {
        index++;
        if (index === boot.rounds.length) summary(); else render();
      } else {
        states[index] = model.check(state(),s); paint(); $('feedback').focus();
      }
    }
  });
  screen.addEventListener('keydown',event => {
    if (event.key === 'Escape' && index < boot.rounds.length && state().selected) {
      states[index] = {...state(),selected:null}; paint(); say('Seleção desfeita.');
    }
  });
  theme(); $('start').hidden = false; $('start').addEventListener('click',begin);
})();
