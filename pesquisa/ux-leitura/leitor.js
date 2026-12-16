'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const lessons = Object.values(JSON.parse($('lessons').textContent)).sort((a,b)=>a.verse-b.verse);
  const panel = $('panel');
  const marks = new Map(); // Endereço da ocorrência ou ID da pergunta, apenas nesta página.
  let current, activeWord, origin;
  const address = (lesson,index) => `#Genesis/1/${lesson.verse}${index === undefined ? '' : `/${index+1}`}`;
  const library = section => `../../adendos/genesis-1-${current.verse}/index.html#${section}`;
  const node = (tag,text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };
  const link = (label,href) => {
    const el = node('a',label+' ↗');
    el.href = href;
    el.target = '_blank';
    el.rel = 'noopener';
    return el;
  };
  function saveLocation(index) {
    const hash = address(current,index);
    if (location.hash !== hash) {
      try { history.replaceState(null,'',hash); } catch { /* URL opcional no modo arquivo. */ }
    }
    $('full').href = '../../index.html'+hash;
  }
  function openSection(id,heading,trigger) {
    origin = trigger;
    for (const key of ['word','cards','library']) $(key).hidden = key !== id;
    $('outbound').hidden = id !== 'library';
    $('heading').textContent = heading;
    $('heading').lang = id === 'word' ? 'la' : 'pt-BR';
    panel.showModal();
    panel.scrollTop = 0;
  }
  $('close').onclick = () => panel.close();
  panel.addEventListener('close',()=>{
    if (activeWord !== undefined) {
      origin.setAttribute('aria-expanded','false');
      activeWord = undefined;
      saveLocation();
    }
    if (origin?.isConnected) origin.focus();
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
  function showWord(index,trigger) {
    const word = current.words[index];
    activeWord = index;
    saveLocation(index);
    trigger.setAttribute('aria-expanded','true');
    $('gloss').textContent = word.gloss;
    $('hint').textContent = word.hint;
    $('lemma').textContent = `Lema nesta passagem: ${word.lemma}.`;
    $('more').open = false;
    bindMark($('mark'),address(current,index),{lesson:current,word},'palavra');
    // Apenas versículos anteriores neste piloto, nunca inferência de domínio.
    const previous = lessons.filter(l=>l.verse < current.verse).reverse()
      .find(l=>l.words.some(w=>w.lemma === word.lemma));
    $('encounter').hidden = !previous;
    $('encounter').replaceChildren();
    if (previous) {
      const earlier = [...previous.words].reverse().find(w=>w.lemma === word.lemma);
      $('encounter').append(node('small',`Mesmo lema em ${previous.reference}`),quotation(previous,earlier));
    }
    const links = [link('Investigar a etimologia',library(`etimologia-${index+1}`)),
      link('Comparar traduções desta palavra',library(`palavra-${index+1}`))];
    if (current.verse === 1) links.unshift(link('Consultar flexões',library(`flexoes-${index+1}`)));
    links.push(link('Consultar ocorrências no leitor completo','../../index.html'+address(current,index)));
    $('word-links').replaceChildren(...links,node('small','↗ Nova aba. Feche-a para voltar a esta palavra.'));
    openSection('word',word.surface,trigger);
  }
  $('explore').onclick = () => {
    $('passage-links').replaceChildren(...[
      ['Comparar traduções','traducoes'],['Ler comentários','comentarios'],
      ['Investigar as palavras','etimologia'],['Consultar fontes e limites','fontes']
    ].map(([label,id])=>link(label,library(id))));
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
  function render(lesson,focus) {
    current = lesson;
    $('reference').textContent = lesson.reference;
    document.title = `Latine Lege · ${lesson.reference} · Protótipo`;
    $('latin').replaceChildren();
    lesson.words.forEach((word,i)=>{
      const button = node('button',word.surface);
      button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-expanded','false');
      button.onclick = () => showWord(i,button);
      if (i) $('latin').append(' ');
      $('latin').append(button);
    });
    $('previous').disabled = lesson.verse === 1;
    $('next').hidden = lesson.verse === lessons.length;
    $('continue').hidden = !$('next').hidden;
    $('static').href = `../../licoes.html#Genesis-1-${lesson.verse}`;
    for (const d of document.querySelectorAll('#reader details')) d.open = false;
    $('reading').textContent = lesson.reading;
    $('matos').textContent = lesson.translation;
    $('citation').textContent = `Matos Soares · ${lesson.reference} · breve citação`;
    for (const key of ['title','novelty','intro']) {
      $(key).textContent = lesson[key];
      $(key).hidden = !lesson[key];
    }
    $('scene').innerHTML = lesson.scene_html;
    $('notes').innerHTML = lesson.notes_html.join('');
    const [question] = lesson.reviews;
    $('mark-construction').hidden = !question;
    if (question) bindMark($('mark-construction'),question.id,{lesson,question},'construção');
    saveLocation();
    if (focus) {
      $('reference').focus({preventScroll:true});
      window.scrollTo(0,0);
    }
  }
  $('previous').onclick = () => render(lessons[current.verse-2],true);
  $('next').onclick = () => render(lessons[current.verse],true);
  function fromAddress() {
    const match = /^#Genesis\/1\/([123])(?:\/([1-9]\d*))?$/.exec(location.hash);
    const verse = match ? Number(match[1]) : 1;
    const i = Number(match?.[2])-1;
    render(lessons[verse-1],false);
    if (current.words[i]) showWord(i,$('latin').children[i]);
  }
  $('reader').hidden = false;
  document.querySelector('nav').hidden = false;
  fromAddress();
  window.addEventListener('hashchange',()=>{
    if (!panel.open) return fromAddress();
    activeWord = undefined;
    panel.addEventListener('close',fromAddress,{once:true});
    panel.close();
  });
})();
