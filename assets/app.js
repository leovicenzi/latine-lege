'use strict';
(() => {
  const boot = JSON.parse(document.getElementById('bootstrap').textContent);
  const $ = id => document.getElementById(id);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/æ/g, 'ae').replace(/œ/g, 'oe');
  const form = value => (norm(value).match(/\p{L}+/gu) || []).join('');
  const keyOf = (book, chapter, verse) => `${book}:${chapter}:${verse}`;
  // Só o tema é persistido. Leitura e revisão abaixo são transitórias,
  // sem localStorage, sessionStorage, servidor ou histórico pessoal.
  const blankState = () => ({ read: {}, marked: [], results: {} });
  let state = blankState();
  const say = message => { $('app-status').textContent = message; };

  const theme = $('theme-select');
  theme.value = document.documentElement.dataset.theme || 'system';
  $('theme-controls').hidden = false;
  theme.addEventListener('change', () => {
    if (theme.value === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme.value;
    try {
      if (theme.value === 'system') localStorage.removeItem('latine-lege-theme');
      else localStorage.setItem('latine-lege-theme', theme.value);
    } catch (_) { /* A seleção de tema continua funcionando sem persistência. */ }
  });

  const scriptLoads = new Map();
  function loadScript(file) {
    if (!scriptLoads.has(file)) {
      scriptLoads.set(file, new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = file;
        script.onload = resolve;
        script.onerror = () => { script.remove(); scriptLoads.delete(file); reject(new Error('Não foi possível carregar o arquivo local. Tente selecionar novamente.')); };
        document.head.append(script);
      }));
    }
    return scriptLoads.get(file);
  }
  async function chapterData(book, chapter) {
    if (book === boot.initial.book && String(chapter) === String(boot.initial.chapter)) return boot.initial.verses;
    const meta = boot.catalog.find(b => b.id === book);
    if (!window.LatineLegeBooks?.[book]) await loadScript(meta.file);
    const result = window.LatineLegeBooks?.[book]?.[String(chapter)];
    if (!result) throw new Error('Capítulo não encontrado no corpus.');
    return result;
  }

  let current = { book: 'Genesis', chapter: 1, verse: 1 };
  let verses = boot.initial.verses;
  let request = 0;
  let reviewIndex = 0;
  let rankingPage = 0;
  let frequencyRequest = 0;
  let currentWord = null, readingWord = 1;
  const currentKey = () => keyOf(current.book, current.chapter, current.verse);
  const currentLesson = () => boot.lessons[currentKey()];
  const currentVerse = () => verses.find(v => v.verse === current.verse);
  const ref = () => currentLesson()?.reference || `${boot.catalog.find(b => b.id === current.book).title} ${current.chapter},${current.verse}`;
  const marked = id => state.marked.includes(id);
  const hashFor = (book, chapter, verse) => `#${encodeURIComponent(book)}/${chapter}/${verse}`;

  function openSupport(open = true) {
    $('support-panel').dataset.open = String(open);
    $('toggle-support').setAttribute('aria-expanded', String(open));
    $('toggle-support').textContent = open ? 'Recolher ajuda' : 'Abrir ajuda';
    document.body.classList.toggle('support-open', open);
  }
  $('toggle-support').addEventListener('click', () => openSupport($('support-panel').dataset.open !== 'true'));

  function setView(name) {
    for (const tab of document.querySelectorAll('[data-view]')) {
      const selected = tab.dataset.view === name;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      $(`view-${tab.dataset.view}`).hidden = !selected;
    }
    document.body.classList.toggle('support-open', name === 'reader' && $('support-panel').dataset.open === 'true');
    if (name === 'review') renderReview();
    if (name === 'explore') renderFrequency();
    document.dispatchEvent(new CustomEvent('latinelege:view', { detail: name }));
  }
  $('main-tabs').hidden = false;
  $('main-tabs').addEventListener('click', event => { if (event.target.dataset.view) setView(event.target.dataset.view); });
  $('main-tabs').addEventListener('keydown', event => {
    const tabs = [...document.querySelectorAll('[data-view]')];
    const index = tabs.indexOf(document.activeElement);
    if (index < 0 || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    setView(tabs[next].dataset.view); tabs[next].focus();
  });

  function renderReader() {
    const mode = $('reading-mode').value;
    $('reader-text').innerHTML = verses.map(v => {
      const key = keyOf(current.book, current.chapter, v.verse);
      const lesson = boot.lessons[key];
      const active = v.verse === current.verse;
      const tokens = v.text.split(/\s+/).map((token, index) => {
        const word = `<button class="word" data-token="${index}" data-position="${v.word_start + index}" type="button">${esc(token)}</button>`;
        return active && mode === 'glosses' && lesson ? `<span class="interlinear">${word}<small lang="pt-BR">${esc(lesson.words[index].gloss)}</small></span>` : word;
      }).join(' ');
      const translation = active && mode === 'translation' && lesson ? `<p class="translation" lang="pt-BR">${esc(lesson.reading)} <small>Leitura própria.</small></p>` : '';
      return `<div class="verse-line" id="verse-${v.verse}" data-verse="${v.verse}" data-active="${active}" data-read="${Object.hasOwn(state.read, key)}"><button class="verse-number" data-select-verse="${v.verse}" aria-label="Selecionar versículo ${v.verse}" ${active ? 'aria-current="true"' : ''}>${v.verse}</button> <span class="verse-words">${tokens}</span>${translation}</div>`;
    }).join('');
    updateReadButton();
    document.dispatchEvent(new Event('latinelege:render'));
  }
  function updateReadButton() {
    const read = Object.hasOwn(state.read, currentKey());
    $('mark-read').setAttribute('aria-pressed', String(read));
    $('mark-read').textContent = read ? 'Lido ✓ · desmarcar' : 'Marcar como lido';
    const inChapter = verses.filter(v => Object.hasOwn(state.read, keyOf(current.book, current.chapter, v.verse))).length;
    $('read-count').textContent = `${inChapter} de ${verses.length} marcados como lidos neste capítulo`;
  }
  function details(summary, body) { return `<details><summary>${summary}</summary>${body}</details>`; }
  function renderSupport() {
    currentWord = null;
    $('panel-body').scrollTop = 0;
    $('word-panel').hidden = true;
    $('verse-support').hidden = false;
    $('support-reference').textContent = `Apoio · ${ref()}`;
    const lesson = currentLesson();
    if (!lesson) {
      $('verse-support').innerHTML = '<p>Apoio contextual ainda não preparado para este versículo.</p><p>Você pode continuar lendo ou selecionar uma palavra para procurar encontros em outras passagens. Nenhuma glosa de outro contexto será aplicada automaticamente aqui.</p>';
      return;
    }
    const tokens = lesson.words.map((word, index) => `<span class="interlinear"><button class="word" data-support-word="${index}" data-position="${currentVerse().word_start + index}" lang="la">${esc(word.surface)}</button><small>${esc(word.gloss)}</small></span>`).join(' ');
    const encountered = lesson.words.filter(w => boot.report.occurrences.some(o => o.lemma === w.lemma && o.reference !== lesson.reference));
    const lemmas = [...new Set(encountered.map(w => w.lemma))];
    const firstCard = lesson.primary_review || lesson.reviews[0]?.id;
    const constructionButton = firstCard ? `<button data-mark-construction="${esc(firstCard)}" aria-pressed="${marked(firstCard)}">${marked(firstCard) ? 'Construção marcada ✓ · remover' : 'Revisar esta construção'}</button>` : '';
    $('verse-support').innerHTML = `<p class="label">Apoio preparado · ${esc(lesson.reference)}</p><h3>${esc(lesson.title)}</h3><p class="novelty">${esc(lesson.novelty)}</p><p>${esc(lesson.intro)}</p><p class="muted">Lemas também encontrados em outras lições: ${lemmas.map(esc).join(', ') || 'nenhum ainda'}. Isso não significa que você já os aprendeu.</p>${constructionButton}` +
      details('Tradução corrida e alinhamento', `<p class="label">Leitura própria</p><p class="translation">${esc(lesson.reading)}</p><div>${tokens}</div><p class="muted">Parênteses nas glosas indicam acréscimos. Selecione uma palavra para consultar sua pista contextual.</p>`) +
      details(`Matos Soares · ${esc(lesson.reference)}`, `<p class="translation">${esc(lesson.translation)}</p><small>Breve citação de referência, com grafia e pontuação preservadas. Glosas e explicações são próprias.</small>`) +
      details('Quem faz o quê?', lesson.scene_html) +
      details('Aprofundar e rever construções', lesson.notes_html.join(''));
  }

  async function navigate(book, chapter, verse, options = {}) {
    const meta = boot.catalog.find(b => b.id === book);
    if (!meta || !meta.chapters.includes(String(chapter))) { say('Referência inválida. Selecione um livro e capítulo do catálogo.'); return; }
    const token = ++request;
    $('reader-text').setAttribute('aria-busy', 'true');
    try {
      const rows = await chapterData(book, chapter);
      if (token !== request) return;
      const target = verse === -1 ? rows.at(-1).verse : rows.some(v => v.verse === Number(verse)) ? Number(verse) : rows[0].verse;
      current = { book, chapter: Number(chapter), verse: target }; verses = rows;
      $('book-select').value = book;
      $('chapter-select').innerHTML = meta.chapters.map(c => `<option value="${c}">${c}</option>`).join('');
      $('chapter-select').value = String(chapter);
      $('verse-select').innerHTML = rows.map(v => `<option value="${v.verse}">${v.verse}</option>`).join('');
      $('verse-select').value = String(target);
      $('chapter-title').textContent = `${meta.title} · ${chapter}`;
      $('focus-reference').textContent = ref();
      document.title = `Latine Lege · ${ref()}`;
      renderReader(); renderSupport();
      const bookIndex = boot.catalog.indexOf(meta), chapterIndex = meta.chapters.indexOf(String(chapter)), verseIndex = rows.findIndex(v => v.verse === target);
      $('previous-verse').disabled = bookIndex === 0 && chapterIndex === 0 && verseIndex === 0;
      $('next-verse').disabled = bookIndex === boot.catalog.length - 1 && chapterIndex === meta.chapters.length - 1 && verseIndex === rows.length - 1;
      const requestedWord = options.word === -1 ? currentVerse().text.split(/\s+/).length : options.word;
      const focusToken = Number.isInteger(requestedWord) && requestedWord >= 1 && requestedWord <= currentVerse().text.split(/\s+/).length ? requestedWord : null;
      readingWord = focusToken || 1;
      try { history.replaceState(null, '', hashFor(book, chapter, target) + (focusToken ? `/${focusToken}` : '')); } catch (_) {}
      if (options.help) openSupport();
      if (options.scroll) $(`verse-${target}`).scrollIntoView({ block: 'nearest' });
      if (focusToken && !options.guided) {
        const button = $(`verse-${target}`).querySelector(`[data-token="${focusToken - 1}"]`);
        button?.focus({ preventScroll: true });
        button?.scrollIntoView({ block: 'center' });
      }
      document.dispatchEvent(new CustomEvent('latinelege:location', {detail:readerLocation()}));
      say('');
    } catch (error) {
      if (token === request) {
        $('book-select').value = current.book;
        $('chapter-select').value = String(current.chapter);
        $('verse-select').value = String(current.verse);
        say(error.message);
      }
    } finally {
      if (token === request) $('reader-text').removeAttribute('aria-busy');
    }
  }
  async function stepVerse(direction, options = {}) {
    const index = verses.findIndex(v => v.verse === current.verse);
    if (verses[index + direction]) return navigate(current.book, current.chapter, verses[index + direction].verse, { scroll: true, ...options });
    const meta = boot.catalog.find(b => b.id === current.book);
    const ci = meta.chapters.indexOf(String(current.chapter));
    if (meta.chapters[ci + direction]) return navigate(current.book, meta.chapters[ci + direction], direction > 0 ? 1 : -1, { scroll: true, ...options });
    const nextBook = boot.catalog[boot.catalog.indexOf(meta) + direction];
    if (nextBook) return navigate(nextBook.id, direction > 0 ? nextBook.chapters[0] : nextBook.chapters.at(-1), direction > 0 ? 1 : -1, { scroll: true, ...options });
  }
  $('reader-controls').hidden = false; $('verse-navigation').hidden = false;
  $('book-select').addEventListener('change', () => { const meta = boot.catalog.find(b => b.id === $('book-select').value); navigate(meta.id, meta.chapters[0], 1); });
  $('chapter-select').addEventListener('change', () => navigate($('book-select').value, $('chapter-select').value, 1));
  $('verse-select').addEventListener('change', () => navigate(current.book, current.chapter, $('verse-select').value, { help: true, scroll: true }));
  $('previous-verse').addEventListener('click', () => stepVerse(-1));
  $('next-verse').addEventListener('click', () => stepVerse(1));
  $('reading-mode').addEventListener('change', () => { renderReader(); if ($('reading-mode').value === 'translation') openSupport(); });
  $('mark-read').addEventListener('click', () => {
    if (Object.hasOwn(state.read, currentKey())) delete state.read[currentKey()];
    else state.read[currentKey()] = norm(currentVerse().text).match(/\p{L}+/gu) || [];
    renderReader();
    say(Object.hasOwn(state.read, currentKey()) ? `${ref()} marcado como lido. Isso não avalia seu domínio do vocabulário.` : `${ref()}: marcação de leitura removida.`);
  });
  $('reader-text').addEventListener('click', async event => {
    const line = event.target.closest('[data-verse]');
    if (!line) return;
    const word = event.target.closest('[data-token]');
    if (!word && !event.target.closest('[data-select-verse]')) return;
    const index = word ? Number(word.dataset.token) : null;
    await navigate(current.book, current.chapter, Number(line.dataset.verse), { help: true });
    if (index !== null) showWord(index);
  });

  function wordCardId(key, index) { return `word:${key}:${index}`; }
  function toggleMark(id) {
    state.marked = marked(id) ? state.marked.filter(v => v !== id) : [...state.marked, id];
    say(marked(id) ? 'Marcado para revisão. Não foi marcado como aprendido.' : 'Removido da seleção de revisão.');
  }
  function showWord(index) {
    const surface = currentVerse().text.split(/\s+/)[index];
    if (surface === undefined) return;
    currentWord = index; readingWord = index+1;
    document.dispatchEvent(new CustomEvent('latinelege:location', {detail:readerLocation()}));
    $('verse-support').hidden = true; $('word-panel').hidden = false;
    $('word-heading').textContent = surface;
    const lesson = currentLesson(), word = lesson?.words[index];
    let html = '';
    if (word) {
      const id = wordCardId(currentKey(), index);
      const matches = Object.entries(boot.lessons).flatMap(([key, l]) => l.words.map((w, i) => ({...w, key, index: i, reference: l.reference}))).filter(w => w.lemma === word.lemma);
      const readMatches = matches.filter(w => Object.hasOwn(state.read, w.key)).length;
      html = `<p class="word-gloss">${esc(word.gloss)}</p><p>${esc(word.hint)}</p><p class="label">Sentido nesta ocorrência · ${esc(ref())}</p><button data-mark-word="${index}" aria-pressed="${marked(id)}">${marked(id) ? 'Palavra marcada ✓ · remover' : 'Revisar esta palavra'}</button>` +
        details('Forma, lema e base', `<p>Forma normalizada: <strong>${esc(form(surface))}</strong>. Lema: <strong>${esc(word.lemma)}</strong>. Base didática: <strong>${esc(word.base || 'não anotada')}</strong>.</p><p>Base didática não é necessariamente raiz etimológica. A função gramatical deve ser lida na construção, não deduzida apenas da terminação.</p>`) +
        details('Encontros no percurso', `<p>${matches.length} ocorrências deste lema no conteúdo preparado; ${readMatches} em passagens que você marcou como lidas. Frequência não equivale a domínio.</p><ul>${matches.map(w => `<li><button class="secondary" data-go-word="${esc(w.key)}" data-word-index="${w.index}">${esc(w.reference)} · ${esc(w.surface)}</button>${w.key === currentKey() && w.index === index ? ' · aqui' : ''}</li>`).join('')}</ul>`) +
        details('Construções e aprofundamento desta passagem', lesson.notes_html.join(''));
    } else {
      const matches = Object.entries(boot.lessons).flatMap(([key, l]) => l.words.map((w, i) => ({...w, key, index: i, reference: l.reference}))).filter(w => form(w.surface) === form(surface));
      html = '<p>Não há glosa revisada para esta ocorrência. Uma grafia igual em outra passagem pode ter função ou sentido diferente.</p>' + (matches.length ? '<p>Explicações em outros contextos:</p><ul>' + matches.map(w => `<li><button class="secondary" data-go-word="${esc(w.key)}" data-word-index="${w.index}">${esc(w.reference)} · ${esc(w.surface)}</button></li>`).join('') + '</ul>' : '<p>Nenhum apoio para esta grafia foi preparado ainda.</p>');
    }
    $('word-content').innerHTML = html;
    const indexPanel = document.createElement('section');
    indexPanel.id = 'word-index-info';
    indexPanel.setAttribute('aria-label', 'Índices na Bíblia');
    indexPanel.setAttribute('aria-live', 'polite');
    indexPanel.textContent = 'Carregando índices…';
    const gloss = $('word-content').querySelector('.word-gloss');
    const introduction = gloss ? gloss.nextElementSibling : $('word-content').querySelector('p');
    if (introduction) introduction.after(indexPanel);
    else $('word-content').append(indexPanel);
    document.dispatchEvent(new CustomEvent('latinelege:word', {detail: currentVerse().word_start + index}));
    $('panel-body').scrollTop = 0;
    for (const button of $('reader-text').querySelectorAll('.word')) button.setAttribute('aria-pressed', String(Number(button.closest('[data-verse]').dataset.verse) === current.verse && Number(button.dataset.token) === index));
    openSupport(); $('word-heading').focus({ preventScroll: true });
  }
  $('close-word').addEventListener('click', () => { renderSupport(); for (const b of $('reader-text').querySelectorAll('.word')) b.removeAttribute('aria-pressed'); });
  $('support-panel').addEventListener('click', async event => {
    const button = event.target.closest('button'); if (!button) return;
    if (button.dataset.markConstruction) {
      toggleMark(button.dataset.markConstruction); renderSupport();
      $('verse-support').querySelector('[data-mark-construction]')?.focus({ preventScroll: true });
    }
    if (button.dataset.markWord !== undefined) { const i = Number(button.dataset.markWord); toggleMark(wordCardId(currentKey(), i)); showWord(i); }
    if (button.dataset.supportWord !== undefined) showWord(Number(button.dataset.supportWord));
    if (button.dataset.goWord) {
      const [book, chapter, verse] = button.dataset.goWord.split(':');
      await navigate(book, Number(chapter), Number(verse), { help: true, scroll: true });
      showWord(Number(button.dataset.wordIndex));
    }
  });

  function allCards() {
    const cards = Object.values(boot.lessons).flatMap(lesson => lesson.reviews.map(card => ({...card, key: lesson.id, reference: lesson.reference, kind: 'Construção'})));
    for (const [key, lesson] of Object.entries(boot.lessons)) {
      lesson.words.forEach((word, index) => {
        const id = wordCardId(key, index);
        if (marked(id)) cards.push({id, key, reference: lesson.reference, kind: 'Vocabulário', question_html: `Em <span lang="la">${esc(lesson.words.map(w => w.surface).join(' '))}</span>, o que significa <strong lang="la">${esc(word.surface)}</strong>?`, answer_html: `<strong>${esc(word.gloss)}</strong> — ${esc(word.hint)}`});
      });
    }
    return cards;
  }
  function reviewCards() { return allCards().filter(card => $('review-filter').value === 'all' || marked(card.id)); }
  function renderReview() {
    $('review-status').textContent = '';
    const cards = reviewCards();
    reviewIndex = cards.length ? ((reviewIndex % cards.length) + cards.length) % cards.length : 0;
    $('review-navigation').hidden = cards.length === 0;
    $('review-count').textContent = cards.length ? `${reviewIndex + 1} de ${cards.length}` : 'Nenhuma pergunta selecionada';
    if (!cards.length) { $('review-card').innerHTML = '<p>Nada marcado para revisão. Marque palavras ou construções durante a leitura, ou selecione “Todas as perguntas preparadas”.</p>'; return; }
    const card = cards[reviewIndex];
    const last = state.results[card.id];
    $('review-card').innerHTML = `<p class="label">${esc(card.kind)} · ${esc(card.reference)}</p><p class="question">${card.question_html}</p><details id="review-answer"><summary>Revelar resposta</summary><p class="answer">${card.answer_html}</p></details><div class="actions"><button data-result="hard" disabled>Ainda difícil</button><button data-result="recognized" disabled>Reconheci em contexto</button></div><p id="review-last-result" class="muted">${last ? `Última resposta nesta pergunta: ${last === 'hard' ? 'ainda difícil' : 'reconheci em contexto'}. Não é uma nota de domínio do lema.` : 'Sem resposta registrada para esta pergunta.'}</p><div class="actions"><button class="secondary" data-review-mark="${esc(card.id)}">${marked(card.id) ? 'Remover da minha seleção' : 'Marcar para revisar depois'}</button><button class="secondary" data-back-reading="${esc(card.key)}">Voltar à passagem</button></div>`;
    $('review-answer').addEventListener('toggle', () => { for (const button of $('review-card').querySelectorAll('[data-result]')) button.disabled = !$('review-answer').open; });
  }
  $('review-filter').addEventListener('change', () => { reviewIndex = 0; renderReview(); });
  $('previous-card').addEventListener('click', () => { reviewIndex--; renderReview(); });
  $('next-card').addEventListener('click', () => { reviewIndex++; renderReview(); });
  $('review-card').addEventListener('click', async event => {
    const button = event.target.closest('button'); if (!button) return;
    if (button.dataset.result) {
      const card = reviewCards()[reviewIndex]; state.results[card.id] = button.dataset.result;
      $('review-last-result').textContent = `Última resposta nesta pergunta: ${button.dataset.result === 'hard' ? 'ainda difícil' : 'reconheci em contexto'}. Não é uma nota de domínio do lema.`;
      $('review-status').textContent = 'Resposta registrada apenas para esta pergunta. Você pode seguir ou voltar à leitura.';
    }
    if (button.dataset.reviewMark) { toggleMark(button.dataset.reviewMark); renderReview(); }
    if (button.dataset.backReading) { const [book, chapter, verse] = button.dataset.backReading.split(':'); setView('reader'); await navigate(book, Number(chapter), Number(verse), { help: true, scroll: true }); }
  });

  function annotatedOccurrences(scope) {
    return Object.entries(boot.lessons).filter(([key]) => scope !== 'read' || Object.hasOwn(state.read, key)).flatMap(([key, lesson]) => lesson.words.map(w => ({ ...w, form: form(w.surface), key })));
  }
  async function renderFrequency() {
    const ticket = ++frequencyRequest;
    const scope = $('frequency-scope').value;
    const global = scope === 'corpus';
    $('frequency-unit').disabled = global;
    if (global) $('frequency-unit').value = 'form';
    const unit = $('frequency-unit').value;
    const showForms = unit !== 'form';
    $('frequency-entry-heading').textContent = {form: 'Forma', lemma: 'Lema', base: 'Base'}[unit];
    $('frequency-forms-heading').hidden = !showForms;
    let rows, tokens, coverage, title;
    try {
      if (global) {
        if (!window.LatineLegeCorpusFrequency) { $('frequency-summary').textContent = 'Carregando a contagem global de formas…'; await loadScript('assets/corpus-frequency.js'); }
        if (ticket !== frequencyRequest) return;
        const data = window.LatineLegeCorpusFrequency;
        rows = data.forms.map(([key, count]) => ({key, count, forms: [key]}));
        tokens = data.tokens; coverage = tokens; title = `Vulgata inteira · ${data.books} livros`;
      } else {
        const occurrences = annotatedOccurrences(scope);
        const count = new Map();
        if (scope === 'read' && unit === 'form') {
          for (const values of Object.values(state.read)) for (const key of values) { const row = count.get(key) || {key, count:0, forms:new Set([key])}; row.count++; count.set(key, row); }
        } else {
          for (const word of occurrences) {
            const key = word[unit]; if (key === null) continue;
            const row = count.get(key) || {key, count:0, forms:new Set()}; row.count++; row.forms.add(word.form); count.set(key, row);
          }
        }
        rows = [...count.values()].map(row => ({...row, forms: [...row.forms].sort()})).sort((a,b) => b.count - a.count || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
        tokens = scope === 'read' ? Object.values(state.read).reduce((n, values) => n + values.length, 0) : boot.report.totals.tokens;
        coverage = rows.reduce((n, row) => n + row.count, 0);
        title = scope === 'read' ? `${Object.keys(state.read).length} passagens marcadas como lidas` : `${Object.keys(boot.lessons).length} passagens com apoio preparado`;
      }
      let previous = null, rank = 0;
      rows = rows.map((row, index) => { if (row.count !== previous) rank = index + 1; previous = row.count; return {...row, rank}; });
      const totalTypes = rows.length;
      const query = norm($('frequency-search').value.trim());
      rows = rows.filter(row => norm(row.key).includes(query) || row.forms.some(f => norm(f).includes(query)));
      rankingPage = Math.max(0, Math.min(rankingPage, Math.max(0, Math.ceil(rows.length / 30) - 1)));
      $('frequency-summary').textContent = `${title}: ${tokens} ocorrências de palavras; ${coverage} cobertas por esta unidade; ${totalTypes} entradas distintas.`;
      $('frequency-limit').textContent = global ? 'Somente formas normalizadas; não há lematização global. Números e pontuação excluídos; i/j, u/v e enclíticas preservados.' : scope === 'read' ? 'Formas incluem todas as passagens marcadas. Lemas e bases cobrem somente ocorrências com anotação editorial. Nenhuma marcação implica memorização.' : 'Este recorte é o conteúdo preparado, não um histórico de leitura. Bases são segmentos didáticos anotados, não raízes históricas ou conceitos.';
      $('frequency-caption').textContent = `${unit === 'form' ? 'Formas' : unit === 'lemma' ? 'Lemas' : 'Bases didáticas'} · ${title}`;
      const shown = rows.slice(rankingPage * 30, (rankingPage + 1) * 30);
      $('frequency-rows').innerHTML = shown.map(row => `<tr><td>${row.rank}</td><td lang="la">${esc(row.key)}</td><td>${row.count}</td>${showForms ? `<td lang="la">${esc(row.forms.join(', '))}</td>` : ''}</tr>`).join('') || `<tr><td colspan="${showForms ? 4 : 3}">Nenhuma ocorrência neste recorte ou busca.</td></tr>`;
      $('ranking-page').textContent = rows.length ? `${rankingPage * 30 + 1}–${Math.min((rankingPage + 1) * 30, rows.length)} de ${rows.length}` : '0 entradas';
      $('previous-ranking').disabled = rankingPage === 0; $('next-ranking').disabled = (rankingPage + 1) * 30 >= rows.length;
    } catch (error) { $('frequency-summary').textContent = error.message; $('frequency-rows').innerHTML = ''; }
  }
  for (const id of ['frequency-scope','frequency-unit']) $(id).addEventListener('change', () => { rankingPage = 0; renderFrequency(); });
  $('frequency-search').addEventListener('input', () => { rankingPage = 0; renderFrequency(); });
  $('previous-ranking').addEventListener('click', () => { rankingPage--; renderFrequency(); });
  $('next-ranking').addEventListener('click', () => { rankingPage++; renderFrequency(); });
  $('clear-study').addEventListener('click', () => {
    if (!confirm('Limpar marcações de leitura, revisão e respostas desta sessão? O tema será preservado.')) return;
    state = blankState(); reviewIndex = 0;
    renderReader(); renderSupport(); renderFrequency();
    document.dispatchEvent(new Event('latinelege:study-cleared'));
    say('Marcações desta sessão limpas. Tema preservado.');
  });

  function hashPosition() {
    try {
      const [book, chapter, verse, word] = location.hash.slice(1).split('/');
      if (!book) return null;
      return {book: decodeURIComponent(book), chapter: Number(chapter), verse: Number(verse), word: word === undefined ? null : Number(word)};
    } catch (_) { return null; }
  }
  function readerLocation() { return {...current,word:readingWord,text:currentVerse().text,position:currentVerse().word_start+readingWord-1}; }
  window.LatineLegeReader = Object.freeze({
    location:readerLocation,
    go:(book,chapter,verse,word=1)=>navigate(book,chapter,verse,{word,guided:true}),
    stepWord:direction=>{
      const next=readingWord+direction;
      return next>=1 && next<=currentVerse().text.split(/\s+/).length ? navigate(current.book,current.chapter,current.verse,{word:next,guided:true}) : stepVerse(direction,{word:direction>0?1:-1,guided:true});
    }
  });
  window.addEventListener('hashchange', () => { const target = hashPosition(); if (target) { setView('reader'); navigate(target.book, target.chapter, target.verse, {scroll:true, word:target.word}); } });
  const target = hashPosition() || boot.initial;
  if (boot.catalog.some(b => b.id === target.book && b.chapters.includes(String(target.chapter)))) navigate(target.book, target.chapter, target.verse, {word:target.word});
  else { say('A posição informada não existe; abrindo Gênesis 1.'); navigate('Genesis', 1, 1); }
})();
