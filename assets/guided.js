'use strict';
(() => {
  const $=id=>document.getElementById(id), boot=JSON.parse($('bootstrap').textContent), data=boot.guided, reader=window.LatineLegeReader;
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const entries=new Map(), quizzes=new Map(), registry=new Map(), openTasks=new Map(), completed=new Set();
  const stageKeys=Object.keys(data.stages), keyOf=loc=>`${loc.book}:${loc.chapter}:${loc.verse}`;
  for(const unit of Object.values(data.units)) for(const example of unit.examples) entries.set(example.position,{unit,example});
  let points=0, bookmark=null;
  function seal(role) { const [symbol,label]=data.roles[role];return `<span class="guide-seal"><span aria-hidden="true">${symbol}</span> ${esc(label)}</span>`; }
  const domId=id=>'guide-feedback-'+id.replace(/[^a-zA-Z0-9-]/g,'-');
  function state(id,options) {
    if(!quizzes.has(id)) {
      const order=options.map((_,i)=>i);
      for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
      quizzes.set(id,{order,attempts:0,done:false,solved:false,revealed:false,message:'',chosen:null});
    }
    return quizzes.get(id);
  }
  function quiz(id,question,explanation,{role=null,technical=''}={}) {
    registry.set(id,{question,explanation,role,technical});
    const s=state(id,question.options), solved=s.done;
    return `<section class="guide-quiz" data-quiz-id="${esc(id)}"><h3>${esc(question.prompt)}</h3><div class="guide-choices">${s.order.map(i=>`<button class="secondary" data-guide-answer="${esc(id)}" data-choice="${i}" aria-pressed="${s.chosen===i}" ${solved?'disabled':''}>${esc(question.options[i])}</button>`).join('')}</div><p id="${domId(id)}" class="guide-feedback" role="status" tabindex="-1">${esc(s.message)}</p>${s.done?`<div class="guide-explanation">${role?seal(role):''}<p>${esc(explanation)}</p>${technical?`<details><summary>Termos gramaticais · opcional</summary><p>${esc(technical)}</p></details>`:''}</div>`:`<button class="secondary" data-guide-reveal="${esc(id)}">Ver explicação · sem pontos</button>`}</section>`;
  }
  function roleQuestion(example) {
    const alternatives={time:['actor','affected'],actor:['affected','place'],affected:['actor','described'],described:['actor','place'],relation:['actor','place'],place:['actor','time'],destination:['place','actor'],link:['time','actor'],order:['event','state'],event:['order','state'],state:['order','event'],separation:['actor','place'],means:['actor','affected'],company:['actor','affected']};
    const roles=[example.role,...alternatives[example.role]];
    return {prompt:'Qual selo descreve o papel que a palavra destacada ajuda a construir neste trecho?',options:roles.map(role=>data.roles[role].join(' ')),answer:0};
  }
  function excerpt(example) {
    return `<blockquote class="guide-excerpt" lang="la">${example.excerpt.map((word,i)=>i===example.offset?`<mark>${esc(word)}</mark>`:esc(word)).join(' ')}</blockquote>`;
  }
  function previewFor(unit,example,position) {
    const future=unit.examples.filter(item=>item.position>position);
    return future.find(item=>item.pattern!==example?.pattern)||future[0]||null;
  }
  function render() {
    const loc=reader.location(), key=keyOf(loc), lesson=boot.lessons[key], tokens=loc.text.split(/\s+/), word=lesson?.words[loc.word-1];
    const entry=entries.get(loc.position), unit=entry?.unit||data.units[word?.lemma], example=entry?.example;
    $('guide-addendum').hidden=key!=='Genesis:1:1';
    $('guide-addendum-link').href=`adendos/genesis-1-1/index.html#palavra-${loc.word}`;
    $('guide-points').textContent=`${points} pontos nesta sessão`;
    $('guide-level-status').textContent=`${completed.size} de ${stageKeys.length} fases percorridas`;
    $('guide-levels').innerHTML=stageKeys.map((stage,i)=>`<button class="secondary" data-guide-level="${esc(stage)}" aria-current="${stage===key?'step':'false'}">${completed.has(stage)?'✓ ':''}Fase ${i+1} · ${esc(boot.lessons[stage].reference)}</button>`).join('');
    $('guide-position').textContent=`${stageKeys.includes(key)?'Fase '+(stageKeys.indexOf(key)+1):'Exploração'} · ${lesson?.reference||boot.catalog.find(book=>book.id===loc.book).title+' '+loc.chapter+','+loc.verse} · palavra ${loc.word} de ${tokens.length}`;
    $('guide-verse').innerHTML=tokens.map((token,i)=>`<button data-guide-word="${i+1}" aria-pressed="${i+1===loc.word}">${esc(token)}</button>`).join(' ');
    $('guide-previous').disabled=loc.position===1;
    $('guide-next').textContent=loc.word<tokens.length?`Próxima: ${tokens[loc.word]}`:'Próximo versículo · explorar ›';
    $('guide-next').disabled=$('next-verse').disabled&&loc.word===tokens.length;
    $('guide-return').hidden=!bookmark;
    let html=`<h2 id="guide-word-title" tabindex="-1" lang="la">${esc(tokens[loc.word-1])}</h2>`;
    if(unit) html+=`<details><summary>Uma pista sobre esta construção</summary><p>${esc(unit.note)}</p></details>`;
    if(example) {
      html+=`<p class="label">Leia a palavra dentro da construção</p>${excerpt(example)}`;
      html+=quiz('role:'+example.position,roleQuestion(example),example.analysis,{role:example.role,technical:example.technical});
      html+=`<details><summary>Outra pergunta para conferir a interpretação · sem pontuação</summary><p>${esc(example.question.prompt)}</p><details><summary>Conferir leitura</summary><p>${esc(example.question.options[example.question.answer])}</p></details></details>`;
    } else if(word) {
      const task=openTasks.get(loc.position)||{text:'',done:false};openTasks.set(loc.position,task);
      html+=`<p>Esta palavra tem apoio contextual, mas ainda não tem desafio de selos revisado. Não vamos adivinhar sua função por uma terminação.</p><label class="guide-open">Como ela se liga às outras palavras? <textarea id="guide-open-answer" rows="2" placeholder="Explique com suas palavras…">${esc(task.text)}</textarea></label><button class="secondary" id="guide-open-check">Comparar com a pista · treino sem pontos</button>${task.done?`<p class="guide-explanation">${esc(word.gloss)} — ${esc(word.hint)}</p><p class="muted">Conferido por você, não corrigido automaticamente.</p>`:''}`;
    } else html+='<p>A análise desta ocorrência ainda não foi preparada. Não há classificação automática nem pontos por adivinhar. Você pode continuar explorando ou escolher Leitura contínua.</p>';
    if(word) html+=`<details><summary>Pista de vocabulário nesta ocorrência</summary><p>${esc(word.gloss)} — ${esc(word.hint)}</p><p class="muted">Conhecer a tradução não substitui interpretar sua relação com as outras palavras.</p></details>`;
    if(unit) {
      const next=previewFor(unit,example,loc.position);
      if(next) {
        const unchanged=unit.kind==='invariable'||unit.kind==='preposition';
        html+=`<section class="guide-preview"><h2>${unchanged?'Reencontro de construção':'Antecipe a próxima mudança revisada'}</h2><p>${esc(next.reference)} · palavra ${next.at[3]}. Prévia: seu ponto de leitura continua aqui.</p>${excerpt(next)}${quiz('interpret:'+next.position,next.question,next.analysis,{role:next.role,technical:next.technical})}<button class="secondary" data-guide-open="${next.position}">Abrir esta ocorrência no texto</button></section>`;
      } else html+='<p class="muted">Não há comparação posterior revisada nesta amostra. Isso não significa que a palavra não reapareça na Bíblia.</p>';
      html+=`<details id="guide-other-forms"><summary>Outras formas e construções revisadas · ${unit.examples.length} exemplos</summary><p>${esc(data.limit)}</p>${unit.examples.map(item=>`<article class="guide-form"><h3><span lang="la">${esc(item.surface)}</span> · ${esc(item.reference)} ${item.position<loc.position?'· antes deste ponto':item.position===loc.position?'· aqui':'· adiante'}</h3>${excerpt(item)}<p>${esc(item.analysis)}</p><details><summary>Termos gramaticais · opcional</summary><p>${esc(item.technical)}</p></details><button class="secondary" data-guide-open="${item.position}">Abrir no texto</button></article>`).join('')}</details>`;
    }
    $('guide-content').innerHTML=html;
    renderStage(loc,lesson);
  }
  function wordDone(position) {return quizzes.get('role:'+position)?.done||openTasks.get(position)?.done||false;}
  function renderStage(loc,lesson) {
    const key=keyOf(loc), stage=data.stages[key];
    $('guide-checkpoint').hidden=!stage;
    if(!stage)return;
    const start=loc.position-loc.word+1, count=loc.text.split(/\s+/).length;
    const done=Array.from({length:count},(_,i)=>wordDone(start+i)).filter(Boolean).length;
    $('guide-progress').textContent=`${done} de ${count} palavras conferidas nesta sessão. Só avançar pelas palavras não conta como resolver o treino.`;
    $('guide-stage-question').innerHTML=quiz('stage:'+key,stage,stage.explanation);
    const ready=done===count&&quizzes.get('stage:'+key)?.done;
    if(ready)completed.add(key);
    $('guide-completion').textContent=completed.has(key)?'Fase percorrida! Isso registra o treino, com ou sem ajuda; não certifica domínio.':done<count?'Confira cada palavra e reconstrua o sentido da frase. Você também pode explorar sem concluir a fase.':'Agora confira a compreensão do versículo inteiro.';
    const next=stageKeys[stageKeys.indexOf(key)+1];
    $('guide-next-stage').disabled=!ready||!next;
    $('guide-next-stage').textContent=next?`Continuar para ${boot.lessons[next].reference}`:'Fim desta amostra · você pode continuar a leitura';
    $('guide-level-status').textContent=`${completed.size} de ${stageKeys.length} fases percorridas`;
    for(const button of $('guide-levels').querySelectorAll('[data-guide-level]'))if(completed.has(button.dataset.guideLevel)&&!button.textContent.startsWith('✓'))button.prepend('✓ ');
  }
  function approach() {
    const guided=$('study-approach').value==='guided';
    $('guided-study').hidden=!guided;$('continuous-reading').hidden=guided;
    $('reader-jump').hidden=false;$('reader-jump').open=!guided;
    document.body.classList.toggle('guided-reading',guided);
    if(guided)render();
  }
  async function goAndRead(...at) {await reader.go(...at);$('guide-position').scrollIntoView({block:'start'});$('guide-word-title').focus({preventScroll:true});}
  function reset() {points=0;quizzes.clear();registry.clear();openTasks.clear();completed.clear();bookmark=null;render();}
  $('study-approach').addEventListener('change',approach);
  $('guide-previous').addEventListener('click',async()=>{await reader.stepWord(-1);$('guide-word-title').focus({preventScroll:true});});
  $('guide-next').addEventListener('click',async()=>{await reader.stepWord(1);$('guide-word-title').focus({preventScroll:true});});
  $('guide-return').addEventListener('click',()=>{const origin=bookmark;bookmark=null;if(origin)goAndRead(origin.book,origin.chapter,origin.verse,origin.word);});
  $('guide-next-stage').addEventListener('click',()=>{const next=stageKeys[stageKeys.indexOf(keyOf(reader.location()))+1];if(next){bookmark=null;const [book,c,v]=next.split(':');goAndRead(book,Number(c),Number(v));}});
  $('guide-reset').addEventListener('click',()=>{if(confirm('Reiniciar pontos, respostas e fases do jogo nesta sessão? O tema e as marcações de leitura serão preservados.'))reset();});
  $('guided-study').addEventListener('input',event=>{if(event.target.id==='guide-open-answer')openTasks.get(reader.location().position).text=event.target.value;});
  $('guided-study').addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.guideWord){const loc=reader.location();reader.go(loc.book,loc.chapter,loc.verse,Number(button.dataset.guideWord));}
    if(button.dataset.guideLevel){bookmark=null;const [book,c,v]=button.dataset.guideLevel.split(':');goAndRead(book,Number(c),Number(v));}
    if(button.dataset.guideOpen){if(!bookmark)bookmark=reader.location();const item=entries.get(Number(button.dataset.guideOpen)).example;goAndRead(...item.at);}
    if(button.id==='guide-open-check'){openTasks.get(reader.location().position).done=true;render();}
    const id=button.dataset.guideAnswer||button.dataset.guideReveal;
    if(!id)return;
    const item=registry.get(id),s=quizzes.get(id);
    if(!item||s.done)return;
    if(button.dataset.guideReveal){s.done=true;s.revealed=true;s.message='Conferido com explicação. Treino sem pontos; você pode continuar.';}
    else {
      s.chosen=Number(button.dataset.choice);
      if(s.chosen===item.question.answer){s.done=true;s.solved=true;const earned=s.attempts?5:10;points+=earned;s.message=`Boa leitura desta construção! +${earned} pontos. Isso não é uma nota de domínio.`;}
      else{s.attempts++;s.message='Não é essa relação neste trecho. Releia a construção, tente outra vez ou abra a explicação.';}
    }
    render();$(domId(id))?.focus({preventScroll:true});
  });
  document.addEventListener('latinelege:location',()=>{if($('study-approach').value==='guided')render();});
  document.addEventListener('latinelege:study-cleared',reset);
  $('guide-legend').innerHTML=Object.keys(data.roles).map(seal).join(' ');
  $('guide-limit').textContent=data.limit;
  approach();
})();
