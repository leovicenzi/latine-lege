'use strict';
(() => {
  const $ = id => document.getElementById(id);
  function startPractice() {
    const phases = [...document.querySelectorAll('.transfer-card')].map(card=>({
      card, answer:card.querySelector('.transfer-answer'), choices:[...card.querySelectorAll('select')]
    }));
    const progress = $('transfer-progress');
    const feedback = $('transfer-feedback');
    const check = $('transfer-check');
    const next = $('transfer-next');
    let index = 0, solved = false;
    progress.max = phases.length;
    $('transfer-header').hidden = false;
    function render(focus) {
      const phase = phases[index];
      $('transfer-end').hidden = Boolean(phase);
      $('transfer-controls').hidden = !phase;
      next.hidden = true;
      check.hidden = false;
      feedback.textContent = '';
      progress.value = index;
      $('transfer-position').textContent = phase ? `Fase ${index+1} de ${phases.length} · ${index} resolvidas` : `${index} de ${phases.length} fases resolvidas`;
      for (const entry of phases) entry.card.hidden = entry !== phase;
      if (focus) (phase?.card || $('transfer-end')).querySelector('h3').focus();
    }
    function reset(focus) {
      index = 0;
      solved = false;
      for (const {answer,choices} of phases) {
        answer.hidden = true;
        answer.open = false;
        for (const select of choices) {
          select.disabled = false;
          select.selectedIndex = 0;
          select.onchange = () => { feedback.textContent = ''; };
        }
      }
      render(focus);
    }
    check.onclick = () => {
      if (solved || index >= phases.length) return;
      const {answer,choices} = phases[index];
      const missing = choices.find(choice=>!choice.value);
      if (missing) {
        feedback.textContent = 'Escolha um papel e uma pista antes de conferir.';
        missing.focus();
        return;
      }
      const [role,clue] = choices.map(select=>select.value === select.dataset.key);
      if (!role || !clue) {
        feedback.textContent = role ? 'O papel está certo. Releia a frase e tente outra pista.' :
          clue ? 'A pista é pertinente. Que papel ela indica?' : 'Tente de novo: encontre a palavra que rege ou completa o trecho destacado.';
        choices[role ? 1 : 0].focus();
        return;
      }
      solved = true;
      progress.value = index+1;
      $('transfer-position').textContent = `Fase ${index+1} de ${phases.length} · ${index+1} resolvidas`;
      feedback.textContent = 'Fase resolvida: o papel e a pista estão corretos.';
      for (const choice of choices) choice.disabled = true;
      answer.hidden = false;
      answer.open = true;
      check.hidden = true;
      next.textContent = index+1 === phases.length ? 'Concluir percurso' : 'Próxima fase →';
      next.hidden = false;
      answer.querySelector('summary').focus();
    };
    next.onclick = () => {
      if (!solved) return;
      index++;
      solved = false;
      render(true);
    };
    $('transfer-restart').onclick = () => reset(true);
    $('transfer-return').onclick = () => {
      $('transfer').open = false;
      $('reference').focus();
    };
    reset(false);
  }
  startPractice();
  const lessons = Object.values(JSON.parse($('lessons').textContent)).sort((a,b)=>a.verse-b.verse);
  const panel = $('panel');
  const marks = new Map(); // Endereço da ocorrência ou ID da pergunta, apenas nesta página.
  let current, activeWord, origin, inlineOrigin, treeOrigin;
  const treeOverlay = $('tree-overlay');
  const inline = $('inline');
  const address = (lesson,index) => `#Genesis/1/${lesson.verse}${index === undefined ? '' : `/${index+1}`}`;
  // Prévia HTTP isolada: os arquivos irmãos ficam fora da raiz servida.
  const isolated = /^https?:$/.test(location.protocol) &&
    !/\/dist\/ux-leitura\/(?:index\.html)?$/.test(location.pathname);
  const publicSite = 'https://leovicenzi.github.io/latine-lege/';
  const route = path => (isolated ? publicSite : '../../')+path;
  const library = section => route(`adendos/genesis-1-${current.verse}/index.html#${section}`);
  if (isolated) {
    $('external-note').hidden = false;
    $('continue').href = route('index.html#Genesis/2/1');
  }
  const node = (tag,text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };
  const link = (label,href) => {
    const el = node('a',label+(isolated ? ' · site público ↗' : ' ↗'));
    el.href = href;
    el.target = '_blank';
    el.rel = 'noopener';
    return el;
  };
  function saveLocation(index) {
    const target = address(current,index);
    const hash = target;
    if (location.hash !== hash) {
      try { history.replaceState(null,'',hash); } catch { /* URL opcional no modo arquivo. */ }
    }
    $('full').href = route('index.html'+target);
  }
  function openSection(id,heading,trigger) {
    origin = trigger;
    for (const section of panel.querySelectorAll(':scope > section')) section.hidden = section.id !== id;
    $('outbound').hidden = id !== 'library';
    $('heading').textContent = heading;
    $('heading').lang = id === 'word' ? 'la' : 'pt-BR';
    panel.showModal();
    panel.scrollTop = 0;
  }
  $('close').onclick = () => panel.close();
  panel.addEventListener('close',()=>{
    if (!inlineOrigin && !treeOrigin && activeWord !== undefined) {
      origin.setAttribute('aria-expanded','false');
      activeWord = undefined;
      saveLocation();
    }
    if (treeOrigin) treeOrigin.focus();
    else if (inlineOrigin) inlineOrigin.focus();
    else if (origin?.isConnected) origin.focus();
  });
  function updateMark(button,key,kind) {
    button.setAttribute('aria-pressed',String(marks.has(key)));
    button.textContent = marks.has(key) ? 'Remover da revisão' : `Marcar ${kind} para rever`;
    $('count').textContent = marks.size ? `(${marks.size})` : '';
  }
  function bindMark(button,key,card,kind) {
    updateMark(button,key,kind);
    button.onclick = () => {
      if (marks.has(key)) marks.delete(key); else marks.set(key,card);
      updateMark(button,key,kind);
    };
  }
  function quotation(lesson,selected) {
    const quote = node('span','');
    quote.lang = 'la';
    lesson.words.forEach((w,i)=>{
      if (i) quote.append(' ');
      quote.append(w === selected ? node('strong',w.surface) : w.surface);
    });
    return quote;
  }
  function dismissInline(restoreFocus) {
    if (!inlineOrigin) return;
    const trigger = inlineOrigin;
    inlineOrigin = undefined;
    trigger.setAttribute('aria-expanded','false');
    inline.hidden = true;
    activeWord = undefined;
    if (restoreFocus) {
      saveLocation();
      trigger.focus();
    }
  }
  $('dismiss').onclick = () => dismissInline(true);
  document.addEventListener('keydown',event=>{
    if (event.key !== 'Escape' || panel.open) return;
    if (treeOrigin || inlineOrigin) event.preventDefault();
    if (treeOrigin) dismissTree(true);
    else if (inlineOrigin) dismissInline(true);
  });
  function revealInline(trigger,title) {
    inlineOrigin = trigger;
    trigger.setAttribute('aria-expanded','true');
    trigger.closest('.passage').append(inline);
    $('inline-title').textContent = `Tradução e gramática · ${title}`;
    inline.hidden = false;
    const heading = $('inline-title');
    heading.focus({preventScroll:true});
    if (heading.getBoundingClientRect().bottom > innerHeight-16) heading.scrollIntoView({block:'nearest'});
  }
  function paintTree() {
    if (!treeOrigin) return;
    const r = treeOrigin.getBoundingClientRect();
    const line = treeOrigin.parentElement.getBoundingClientRect();
    const top = line.top-164;
    const yAnchor = r.top+r.height/2-top;
    const yBase = line.bottom-top+6;
    const width = Math.min(385,document.documentElement.clientWidth-12);
    const center = r.left+r.width/2;
    const left = Math.max(6,Math.min(center-width/2,document.documentElement.clientWidth-width-6));
    const x = center-left;
    treeOverlay.style.setProperty('--tree-width',width+'px');
    treeOverlay.style.setProperty('--tree-left',left+'px');
    treeOverlay.style.setProperty('--tree-top',top+'px');
    treeOverlay.style.setProperty('--tree-roots',(yBase+23)+'px');
    treeOverlay.style.setProperty('--tree-height',(yBase+128)+'px');
    const below = top+yBase+116 < innerHeight;
    treeOverlay.style.setProperty('--tree-help-top',(below ? yBase+78 : Math.max(8-top,67))+'px');
    treeOverlay.classList.toggle('help-above',!below);
    treeOverlay.style.visibility = r.bottom < 0 || r.top >= innerHeight ? 'hidden' : 'visible';
    const svg = $('tree-paint');
    svg.replaceChildren();
    svg.setAttribute('viewBox',`0 0 ${width} ${yBase+128}`);
    function shape(kind,d,stroke) {
      const path = document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('class',kind);
      path.setAttribute('d',d);
      if (stroke) path.setAttribute('stroke-width',String(stroke));
      if (kind === 'limb') path.setAttribute('pathLength','1');
      svg.append(path);
    }
    const leaves = [...$('word-tree').querySelectorAll('.etym-canopy li')];
    const crown = leaves.length ? (x+width*.5)/2 : x;
    shape('bark',`M${x-16} ${yBase} Q${x-8} ${yAnchor+15} ${x-6} ${yAnchor-9} Q${x} 118 ${crown-3} 106 Q${x+8} 127 ${x+7} ${yAnchor-9} Q${x+8} ${yAnchor+16} ${x+19} ${yBase+2} Q${x} ${yBase-4} ${x-16} ${yBase}Z`);
    const branches = new Map();
    const tips = leaves.map((leaf,i)=>{
      const end = width*(i+.5)/leaves.length;
      const y = 6+(i%2)*7;
      const route = leaf.dataset.path ? leaf.dataset.path.split('|') : [];
      let parent = '';
      route.forEach((name,depth)=>{
        const id = parent+'|'+name;
        if (!branches.has(id)) branches.set(id,{name,parent,depth,ends:[]});
        branches.get(id).ends.push(end);
        parent = id;
      });
      leaf.style.setProperty('--leaf-width',`${Math.min(45,96/leaves.length)}%`);
      leaf.style.setProperty('--leaf-x',`${end*100/width}%`);
      leaf.style.setProperty('--leaf-y',`${y}px`);
      return {end,y,parent};
    });
    const junction = {x:crown,y:128};
    const twig = (from,to,size) => shape('limb',`M${from.x} ${from.y} C${from.x} ${(from.y+to.y)/2} ${to.x} ${(from.y+to.y)/2} ${to.x} ${to.y}`,size);
    if(leaves.length) twig({x,y:yAnchor-5},junction,4.8);
    for (const node of branches.values()) {
      node.x = node.ends.reduce((a,b)=>a+b,0)/node.ends.length;
      node.y = node.depth===0 ? 106 : 81;
      twig(branches.get(node.parent) || junction,node,3.4);
    }
    for (const {end,y,parent} of tips) {
      twig(branches.get(parent) || junction,{x:end,y:y+41},2.6);
      shape('foliage',`M${end-24} ${y+37} Q${end-40} ${y+17} ${end-16} ${y+13} Q${end-5} ${y+2} ${end+10} ${y+13} Q${end+38} ${y+13} ${end+32} ${y+35} Q${end+15} ${y+55} ${end-24} ${y+37}Z`);
    }
    for (const {name,x:tx,y} of branches.values()) {
      const label = document.createElementNS('http://www.w3.org/2000/svg','text');
      label.setAttribute('x',String(Math.max(39,Math.min(width-39,tx))));
      label.setAttribute('y',String(y));
      label.setAttribute('class','tree-intermediary');
      label.textContent = name;
      svg.append(label);
    }
    const roots = $('word-tree').querySelectorAll('.etym-roots li');
    const conjecture = roots.length === 0 || $('word-tree').querySelector('.root-reconstructed,.root-hypothesis');
    const kind = conjecture ? 'root conjecture' : 'root';
    const lateral = $('word-tree').querySelector('.etym-side');
    if (lateral) {
      const fork = width*.40;
      shape(kind,`M${x} ${yBase-3} Q${x} ${yBase+12} ${fork} ${yBase+17} L${width*.25} ${yBase+27}`,3.2);
      shape('root conjecture',`M${fork} ${yBase+17} Q${width*.55} ${yBase+12} ${width*.75} ${yBase+27}`,2.5);
    }
    for (const side of lateral ? [] : [-1,1]) {
      const end = Math.max(4,Math.min(width-4,x+side*76));
      shape(kind,`M${x+5*side} ${yBase-4} Q${x+side*21} ${yBase+9} ${end-side*19} ${yBase+13} Q${end-side*9} ${yBase+12} ${end} ${yBase+24}`,3.2);
      shape(kind,`M${x+12*side} ${yBase+2} Q${x+side*20} ${yBase+18} ${x+side*27} ${yBase+24}`,1.7);
    }
  }
  let paintPending = false;
  function queueTreePaint() {
    if (!treeOrigin || paintPending) return;
    paintPending = true;
    requestAnimationFrame(()=>{ paintPending = false; paintTree(); });
  }
  window.addEventListener('scroll',queueTreePaint,{passive:true});
  window.addEventListener('resize',queueTreePaint);
  window.visualViewport?.addEventListener('resize',queueTreePaint);
  function dismissTree(restoreFocus) {
    if (!treeOrigin) return;
    const trigger = treeOrigin;
    treeOrigin = undefined;
    trigger.parentElement.classList.remove('has-tree-anchor');
    trigger.setAttribute('aria-expanded','false');
    treeOverlay.hidden = true;
    activeWord = undefined;
    if (restoreFocus) {
      saveLocation();
      trigger.focus({preventScroll:true});
    }
  }
  let growthTimer;
  function openTree(index,trigger,figure) {
    treeOrigin = trigger;
    activeWord = index;
    saveLocation(index);
    trigger.setAttribute('aria-expanded','true');
    trigger.parentElement.classList.add('has-tree-anchor');
    trigger.parentElement.after(treeOverlay);
    $('word-tree').replaceChildren(figure.cloneNode(true));
    treeOverlay.hidden = false;
    paintTree();
    clearTimeout(growthTimer);
    treeOverlay.classList.remove('growing');
    void treeOverlay.offsetWidth;
    treeOverlay.classList.add('growing');
    growthTimer = setTimeout(()=>treeOverlay.classList.remove('growing'),550);
  }
  $('tree-close').onclick = () => dismissTree(true);
  $('tree-help').onclick = () => {
    if (!treeOrigin) return;
    const trigger = treeOrigin, index = activeWord;
    dismissTree(false);
    showWord(index,trigger,true);
  };
  function showWord(index,trigger,detailsOnly=false) {
    const candidate = $('word-trees').content.children[current.verse-1]?.children[index];
    const tree = candidate?.matches('figure') ? candidate : null;
    if (tree && !detailsOnly) return openTree(index,trigger,tree);
    $('tree-context').hidden = !tree;
    $('tree-context').textContent = tree ? tree.querySelector('.etym-note').textContent : '';
    const refs = tree && tree.querySelector('.etym-sources');
    $('tree-remissions').hidden = !refs;
    $('tree-remissions').replaceChildren(...(refs ? [refs.cloneNode(true)] : []));
    const word = current.words[index];
    activeWord = index;
    saveLocation(index);
    if (!detailsOnly) trigger.setAttribute('aria-expanded','true');
    $('gloss').textContent = word.gloss || 'Glosa de palavra ainda não preparada';
    $('hint').textContent = word.hint;
    $('lemma').textContent = word.lemma ? `Lema nesta passagem: ${word.lemma}.` : 'Lema não decidido nesta ocorrência.';
    $('more').open = false;
    $('mark').hidden = !word.gloss;
    if (word.gloss) bindMark($('mark'),address(current,index),{lesson:current,word},'palavra');
    // Apenas versículos anteriores neste piloto, nunca inferência de domínio.
    const previous = word.lemma && lessons.filter(l=>l.verse < current.verse).reverse()
      .find(l=>l.words.some(w=>w.lemma === word.lemma));
    $('encounter').hidden = !previous;
    $('encounter').replaceChildren();
    if (previous) {
      const earlier = [...previous.words].reverse().find(w=>w.lemma === word.lemma);
      $('encounter').append(node('small',`Mesmo lema em ${previous.reference}`),quotation(previous,earlier));
    }
    const sections = current.verse > 3 ? [] : [
      ['Investigar a etimologia', `etimologia-${index+1}`, 'Etimologia'],
      ['Comparar traduções desta palavra', `palavra-${index+1}`, 'Traduções']
    ];
    if (current.verse === 1) sections.unshift(['Consultar flexões', `flexoes-${index+1}`, 'Flexões']);
    const links = sections.map(([label,section])=>link(label,library(section)));
    const fallback = $('library-fallback');
    fallback.hidden = isolated || !sections.length;
    fallback.open = false;
    $('public-word-links').replaceChildren(...sections.map(([,section,label])=>
      link(label,publicSite+`adendos/genesis-1-${current.verse}/index.html#${section}`)));
    links.push(link('Consultar ocorrências no leitor completo',route('index.html'+address(current,index))));
    $('word-links').replaceChildren(...links,node('small','↗ Nova aba. Feche-a para voltar a esta palavra.'));
    openSection('word',word.surface,trigger);
  }
  $('explore').onclick = () => {
    const sections = [
      ['Comparar traduções','traducoes'],['Ler comentários','comentarios'],
      ['Investigar as palavras','etimologia'],['Consultar fontes e limites','fontes']
    ];
    $('passage-links').replaceChildren(...(current.verse <= 3 ? sections.map(([label,id])=>link(label,library(id))) : [
      node('p','Não há biblioteca histórica própria para este versículo.'),
      link('Ver a mesma passagem no leitor completo',route('index.html'+address(current))),
      link('Consultar o inventário gramatical do capítulo',route('estatisticas/gramatica/index.html'))
    ]));
    openSection('library','Explorar · '+current.reference,$('explore'));
  };
  $('review').onclick = () => {
    const cards = $('cards');
    cards.replaceChildren(node('p',marks.size ? 'Só nesta sessão. Recarregar limpa a seleção.' :
      'Selecione uma palavra ou abra “Entender a frase” e marque o que deseja rever.'));
    for (const {lesson,word,question} of marks.values()) {
      const article = document.createElement('article');
      const prompt = node('p','');
      const details = document.createElement('details');
      const answer = node('p','');
      if (word) {
        prompt.append('Que sentido tem a palavra destacada?',node('br',''),quotation(lesson,word));
        answer.textContent = `${word.gloss} — ${word.hint}`;
      } else {
        // HTML editorial validado, nunca resposta do usuário ou parâmetro da URL.
        prompt.innerHTML = question.question_html;
        answer.innerHTML = question.answer_html;
      }
      details.append(node('summary','Revelar resposta'),answer);
      article.append(node('small',lesson.reference),prompt,details);
      cards.append(article);
    }
    openSection('cards','Revisar',$('review'));
  };
  function selectInline(lesson,trigger,index) {
    if (trigger === treeOrigin) return dismissTree(true);
    if (trigger === inlineOrigin) return dismissInline(true);
    dismissTree(false);
    dismissInline(false);
    render(lesson,index);
    if (index === undefined) revealInline(trigger,lesson.reference);
    else showWord(index,trigger);
  }
  function fillLatin(container,lesson) {
    container.replaceChildren();
    lesson.words.forEach((word,i)=>{
      const button = node('button',word.surface);
      button.setAttribute('aria-expanded','false');
      const candidate = $('word-trees').content.children[lesson.verse-1]?.children[i];
      const hasTree = candidate?.matches('figure');
      button.setAttribute('aria-controls',hasTree ? 'tree-overlay' : 'panel');
      if (!hasTree) button.setAttribute('aria-haspopup','dialog');
      button.onclick = () => selectInline(lesson,button,i);
      if (i) container.append(' ');
      container.append(button);
    });
  }
  function layout() {
    const illustrated = $('word-trees').content.querySelectorAll('figure').length;
    const occurrences = lessons.reduce((sum,l)=>sum+l.words.length,0);
    $('tree-coverage').textContent = `Árvores disponíveis em ${illustrated} de ${occurrences} ocorrências; pesquisa em andamento.`;
    $('support').hidden = false;
    inline.append($('support'));
    for (const lesson of lessons) {
      const row = node('div','');
      row.className = 'passage';
      const number = node('button',lesson.verse);
      const indicator = node('span','▾');
      indicator.setAttribute('aria-hidden','true');
      number.append(indicator);
      number.setAttribute('aria-controls','inline');
      number.setAttribute('aria-expanded','false');
      number.setAttribute('aria-label',`${lesson.verse}: tradução e gramática de ${lesson.reference}`);
      number.onclick = () => selectInline(lesson,number);
      const latin = node('p','');
      latin.className = 'latin';
      latin.lang = 'la';
      fillLatin(latin,lesson);
      row.append(number,latin);
      $('sequence').append(row);
    }
  }
  function render(lesson,index) {
    current = lesson;
    $('explore').textContent = `Explorar ${lesson.reference}`;
    document.title = `Latine Lege · ${lesson.reference} · Protótipo`;
    const rows = $('sequence').children;
    for (const row of rows) row.firstChild.setAttribute('aria-current',String(row === rows[lesson.verse-1]));
    $('static').href = route(`licoes.html#Genesis-1-${lesson.verse}`);
    for (const d of document.querySelectorAll('#reader details')) d.open = false;
    $('reading').textContent = lesson.reading;
    $('matos-detail').hidden = !lesson.translation;
    $('lesson-detail').hidden = !lesson.scene_html;
    $('matos').textContent = lesson.translation || '';
    $('citation').textContent = `Matos Soares · ${lesson.reference} · breve citação`;
    $('sentence-guide').replaceChildren($('constructions').content.children[lesson.verse-1].cloneNode(true));
    for (const key of ['novelty','intro']) {
      $(key).textContent = lesson[key] || '';
      $(key).hidden = !lesson[key];
    }
    $('scene').innerHTML = lesson.scene_html || '';
    $('notes').innerHTML = lesson.notes_html.join('');
    const [question] = lesson.reviews;
    $('mark-construction').hidden = !question;
    if (question) bindMark($('mark-construction'),question.id,{lesson,question},'construção');
    saveLocation(lesson.words[index] ? index : undefined);
  }
  function fromAddress() {
    const match = /^#(continuo\/)?Genesis\/1\/([1-9]|[12]\d|3[01])(?:\/([1-9]\d*))?$/.exec(location.hash);
    dismissTree(false);
    dismissInline(false);
    const verse = match ? Number(match[2]) : 1;
    const i = Number(match?.[3])-1;
    render(lessons[verse-1],i);
    const target = $('sequence').children[verse-1].querySelector('.latin');
    if (current.words[i]) {
      target.children[i].scrollIntoView({block:'nearest'});
      showWord(i,target.children[i]);
    } else if (verse > 1) target.scrollIntoView({block:'nearest'});
  }
  $('reader').hidden = false;
  document.querySelector('nav').hidden = false;
  layout();
  fromAddress();
  window.addEventListener('hashchange',()=>{
    if (!panel.open) return fromAddress();
    activeWord = undefined;
    panel.addEventListener('close',fromAddress,{once:true});
    panel.close();
  });
})();
