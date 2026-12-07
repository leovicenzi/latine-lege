(() => {
 'use strict';
 const $=id=>document.getElementById(id),boot=JSON.parse($('game-data').textContent),model=window.LatineLegePuzzle;
 const esc=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const screen=$('screen');let index=0,states=[],orders=[];
 const step=()=>boot.steps[index],state=()=>states[index],say=text=>{$('status').textContent=text;};
 function theme(){
  const select=$('theme-select');let value='system';try{value=localStorage.getItem('latine-lege-theme')||'system';}catch(_){}
  select.value=['light','dark'].includes(value)?value:'system';
  select.addEventListener('change',()=>{
   if(select.value==='system')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=select.value;
   try{if(select.value==='system')localStorage.removeItem('latine-lege-theme');else localStorage.setItem('latine-lege-theme',select.value);}catch(_){say('Tema aplicado nesta aba; armazenamento indisponível.');}
  });$('theme-controls').hidden=false;
 }
 function begin(){index=0;states=boot.steps.map(()=>model.create());orders=boot.steps.map(s=>model.shuffle(s.options));$('welcome').hidden=true;$('play').hidden=false;render();}
 function quote(q){
  let position=q.span[0]-1;
  const words=q.text.replace(/\S+|\s+/g,word=>{if(/^\s+$/.test(word))return word;position++;return q.focus&&position>=q.focus[0]&&position<=q.focus[1]?`<mark>${esc(word)}</mark>`:esc(word);});
  return `<figure class="quote-card"><figcaption><a href="${esc(q.reader)}" target="_blank" rel="noopener">${esc(q.reference)} ↗</a><span>${q.complete?'Versículo completo':`Trecho · palavras ${q.span[0]}–${q.span[1]}`}</span></figcaption><blockquote class="quote" lang="la">${words}</blockquote></figure>`;
 }
 function art(verse){
  // Luz abstrata, sem disco solar: o texto não identifica aqui o sol.
  return `<svg class="scene-art" viewBox="0 0 320 64" aria-hidden="true" focusable="false"><path class="horizon" d="M12 48Q80 12 160 48T308 48"/><path class="water" d="M12 55q24-8 48 0t48 0t48 0t48 0t48 0t48 0"/>${verse===3?'<path class="radiance" d="M160 42V9m-16 28-15-17m47 17 15-17m-57 25-25-8m77 8 25-8"/>':''}</svg>`;
 }
 function render(){
  const s=step();$('progress-label').textContent=`Gn 1,${s.verse} · comparação ${index+1} de ${boot.steps.length}`;
  $('library-link').href=`../adendos/genesis-1-${s.verse}/index.html`;$('library-link').textContent=`Biblioteca de Gn 1,${s.verse} ↗`;
  screen.innerHTML=`<section class="challenge" data-step="${esc(s.id)}" data-verse="${s.verse}" aria-labelledby="step-title"><h1 id="step-title" tabindex="-1">${esc(s.title)}</h1>${s.context?`<p class="context">${esc(s.context)}</p>`:''}<div class="quotes" data-count="${s.quotes.length}">${s.quotes.map(quote).join('')}</div><h2 id="question">${esc(s.prompt)}</h2><div class="choices" role="group" aria-labelledby="question">${orders[index].map(o=>`<button class="choice" data-choice="${esc(o.id)}" aria-pressed="false"><span lang="${o.language}">${esc(o.text)}</span><small></small></button>`).join('')}</div><p id="instruction" class="instruction"></p><div id="feedback" class="feedback" tabindex="-1" hidden></div><div class="game-actions"><button id="primary" class="primary" disabled>Conferir leitura</button><button id="help" class="quiet">Preciso de uma pista</button></div><div class="landscape">${art(s.verse)}</div></section>`;
  paint();$('step-title').focus();
 }
 function paint(){
  const s=step(),st=state();
  for(const button of screen.querySelectorAll('[data-choice]')){
   const id=button.dataset.choice,selected=st.selected===id,wrong=st.wrong===id;
   button.hidden=st.solved&&!selected;
   button.setAttribute('aria-pressed',String(selected));button.classList.toggle('wrong',wrong);button.classList.toggle('correct',st.solved&&selected);button.disabled=st.solved;
   button.querySelector('small').textContent=wrong?'Essa leitura não se sustenta aqui':st.solved&&selected?st.revealed?'Leitura mostrada com ajuda':'Relação conferida':selected?'Selecionado':'';
  }
  $('primary').disabled=!st.solved&&!model.ready(st,s);$('primary').textContent=st.solved?index===boot.steps.length-1?'Voltar aos três versículos →':'Continuar →':'Conferir leitura';
  $('help').hidden=st.solved;$('help').textContent=st.assisted?'Ver a leitura com ajuda':'Preciso de uma pista';
  $('instruction').textContent=st.solved?'Leia a relação antes de continuar.':st.assisted?s.hint:st.wrong?'Escolha outra leitura e confira novamente.':st.selected?'Confira a leitura escolhida.':'Escolha uma leitura ou um trecho acima.';
  const feedback=$('feedback');
  if(st.solved){
   feedback.hidden=false;feedback.innerHTML=`<h2>${st.revealed?'Leitura mostrada com ajuda':'É essa relação.'}</h2><p class="explanation">${esc(s.explanation)}</p><p class="bridge">${esc(s.bridge)}</p><p class="source-note">Explicação própria · <a href="${esc(s.library)}" target="_blank" rel="noopener">Aprofundar na biblioteca ↗</a></p>`;
  }else if(st.wrong){
   feedback.hidden=false;feedback.innerHTML=`<h2>Repare na relação.</h2><p>${esc(s.options.find(o=>o.id===st.wrong).feedback)}</p><p class="source-note">Você pode tentar novamente ou pedir uma pista. Não há perda de vidas ou limite de tentativas.</p>`;
  }else feedback.hidden=true;
  screen.querySelector('.landscape').classList.toggle('resolved',st.solved);$('progress').value=states.filter(s=>s.solved).length;
 }
 function summary(){
  $('progress-label').textContent='De volta a Gn 1,1–3';$('progress').value=boot.steps.length;
  const label=s=>s.revealed?'Leitura mostrada':s.assisted?'Com pista':s.firstTry?'1ª conferência · sem pista':'Após novas tentativas';
  screen.innerHTML=`<section class="summary" aria-labelledby="summary-title"><p class="eyebrow">Uma leitura, não uma nota</p><h1 id="summary-title" tabindex="-1">Volte ao texto inteiro.</h1>${boot.verses.map((v,i)=>`<article class="verse-summary"><h2>${esc(v.reference)}</h2><blockquote class="quote" lang="la">${esc(v.quote)}</blockquote><p>${esc(v.reading)}</p><a href="../adendos/genesis-1-${i+1}/index.html" target="_blank" rel="noopener">Biblioteca de ${esc(v.reference)} ↗</a></article>`).join('')}<p class="source-note">As leituras portuguesas acima são próprias, não citações atribuídas a Matos Soares.</p><p class="lead">Deus / Dei · terram / Terra · lux / lucem.<br>A família ajuda a reconhecer; a construção mostra a relação.</p><p class="limit">Estas foram comparações guiadas, não uma prova independente de leitura, transferência ou retenção. As visitas a outras passagens não significam que seus versículos inteiros ganharam apoio.</p><details class="session-results"><summary>Como esta sessão foi percorrida</summary><ul>${boot.steps.map((s,i)=>`<li><span>${esc(s.title)}</span><strong>${label(states[i])}</strong></li>`).join('')}</ul><p>Nada disso é salvo. Recarregar apaga a sessão.</p></details><div class="game-actions"><a class="primary" href="../index.html#Genesis/1/1" target="_blank" rel="noopener">Ler o capítulo ↗</a><button id="again" class="quiet">Experimentar novamente</button></div></section>`;
  $('summary-title').focus();say('As três passagens estão disponíveis para releitura. Nada do estudo foi salvo.');
 }
 screen.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button||!screen.contains(button))return;
  if(button.id==='again'){begin();return;}
  const s=step();
  if(button.dataset.choice){states[index]=model.select(state(),s,button.dataset.choice);paint();say('Leitura selecionada. Confira para ver a relação.');}
  else if(button.id==='help'){
   states[index]=state().assisted?model.reveal(state(),s):model.hint(state());paint();
   say(state().solved?'Leitura mostrada com ajuda. Leia a explicação antes de continuar.':s.hint);
   if(state().solved)$('feedback').focus();
  }else if(button.id==='primary'){
   if(state().solved){index++;if(index===boot.steps.length)summary();else render();}
   else{states[index]=model.check(state(),s);paint();$('feedback').focus();say(state().solved?'Relação conferida.':'A relação ainda precisa de revisão.');}
  }
 });
 screen.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&index<boot.steps.length&&!state().solved&&state().selected){states[index]={...state(),selected:null};paint();say('Seleção desfeita.');}
 });
 theme();$('start').hidden=false;$('start').addEventListener('click',begin);
})();
