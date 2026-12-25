// Private Gn 1,1–3 listening experiment. No synthesis or credentials in the reader.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const reader = $('view-reader'), text = $('reader-text');
  const guide = JSON.parse($('chapter-guide').textContent);
  // Verse, Latin anchors in spoken order (ms, end exclusive), Portuguese groups
  // in reading order. Their numbers refer to the Latin position in THIS clause.
  const clauses = [
    [1, [['In',0,200],['princípio',200,930],['creávit',930,1590],['Deus',1590,2110],
      ['cælum,',2110,2660],['et',2730,2950],['terram.',2950,3560]],
      [[1,'No'],[2,'princípio'],[3,'criou'],[4,'Deus'],[5,'o céu'],[6,'e'],[7,'a terra.']]],
    [2, [['Terra',4090,4630],['autem',4630,5230],['erat',5230,5700],['inánis',5700,6350],
      ['et',6350,6540],['vácua,',6540,7070]],
      [[1,'A terra,'],[2,'porém,'],[3,'estava'],[4,'sem forma'],[5,'e'],[6,'vazia,']]],
    [2, [['et',7380,7770],['ténebræ',7770,8400],['erant',8400,8740],
      ['super',8740,9140],['fáciem',9140,9580],['abýssi:',9580,10140]],
      [[1,'e'],[2,'as trevas'],[3,'estavam'],[4,'sobre'],[5,'a face'],[6,'do abismo;']]],
    [2, [['et',10530,10800],['Spíritus',10800,11510],['Dei',11510,11870],
      ['ferebátur',11870,12440],['super',12440,12770],['aquas.',12770,13360]],
      [[1,'e'],[2,'o Espírito'],[3,'de Deus'],[4,'movia-se'],[5,'sobre'],[6,'as águas.']]],
    [3, [['Dixítque',13810,14680],['Deus:',14680,15250],['Fiat',15600,16120],['lux.',16120,16740],
      ['Et',17220,17390],['facta',17390,17970],['est',17970,18330],['lux.',18330,18830]],
      [[1,'E disse'],[2,'Deus:'],[3,'Seja feita'],[4,'a luz.'],[5,'E'],[8,'a luz'],[7,'foi'],[6,'feita.']]]
  ];
  const panel = document.createElement('section');
  panel.id = 'escuta'; panel.hidden = true;
  panel.setAttribute('aria-label','Escuta em latim · Gênesis 1,1–3');
  panel.innerHTML = `
    <div class="escuta-controls">
      <button type="button" id="escuta-play">Ouvir</button>
      <input id="escuta-progress" type="range" min="0" max="19069" step="1" value="0" aria-label="Posição do áudio em Gênesis 1,1–3">
      <span id="escuta-time" aria-hidden="true">0:00</span>
      <select id="escuta-rate" aria-label="Velocidade de leitura">
        <option value="0.65">0,65×</option><option value="0.8">0,8×</option><option value="1" selected>1×</option><option value="1.2">1,2×</option>
      </select>
    </div>
    <div class="escuta-jumps"><span>Gn 1</span>
      ${[1,2,3].map(v=>`<button type="button" class="secondary" data-start="${v}" aria-label="Ouvir a partir do versículo ${v}">${v}</button>`).join('')}
      <button type="button" id="escuta-h" class="secondary" aria-haspopup="dialog">Testar o h</button>
    </div>
    <span role="status" id="escuta-error"></span>`;
  text.before(panel);
  const caption = document.createElement('p'); caption.id = 'escuta-caption';
  caption.textContent = 'Tradução própria · Toque no português para ouvir a partir do trecho. No latim, consulte a palavra.';
  panel.after(caption); caption.hidden = true;
  const dialog = document.createElement('dialog');
  dialog.id = 'escuta-test'; dialog.setAttribute('aria-labelledby','escuta-title');
  dialog.innerHTML = `<form method="dialog"><button class="secondary">Fechar</button></form>
    <h2 id="escuta-title">O h de <i lang="la">nihil mihi</i></h2>
    <p>Salmo 22,1 · trecho</p><blockquote lang="la">Dóminus regit me, et <strong>nihil mihi</strong> déerit:</blockquote>
    <p>Em qual leitura você ouve dois sons de <b>k</b>? A mesma voz lê a frase inteira. Toque de novo para parar.</p>
    <div class="escuta-options">${['A','B','C'].map(letter=>`<button type="button" aria-pressed="false">Ouvir ${letter}</button>`).join('')}</div>
    <span role="status" id="escuta-warning"></span>
    <details><summary>Ver grafias enviadas à voz</summary>
      <p>A · <b>nihil mihi</b> (original)<br>B · <b>nikil miki</b><br>C · <b>nichil michi</b> (ch italiano)</p>
      <p>Somente a entrada da síntese muda. Não é uma regra para todo h. Uma tomada por grafia, sem validação fonética.</p></details>
    <small>Fish S3 Pro · Italian Audio · uso experimental local</small>`;
  document.body.append(dialog);
  const audio = new Audio('escuta/genesis.wav');
  const jumps = [...panel.querySelectorAll('[data-start]')];
  const play = $('escuta-play'), slider = $('escuta-progress'), speed = $('escuta-rate');
  let cues = [], active, frame, mounted, sample, lastClause;
  const samples = ['original','k','ch'].map(name=>new Audio(`escuta/${name}.wav`));
  const options = [...dialog.querySelectorAll('.escuta-options button')];
  function stopSample() {
    if (!sample) return;
    sample.pause(); options[samples.indexOf(sample)].setAttribute('aria-pressed','false'); sample = null;
  }
  options.forEach((button,i)=>{
    const clip = samples[i];
    clip.onended = () => { if (sample === clip) stopSample(); };
    button.onclick = async () => {
      const same = sample === clip;
      stopSample(); if (same) return;
      $('escuta-warning').textContent = '';
      sample = clip; clip.currentTime = 0; clip.playbackRate = Number(speed.value);
      button.setAttribute('aria-pressed','true');
      try { await clip.play(); } catch (error) {
        if (sample !== clip || error.name === 'AbortError') return;
        stopSample(); $('escuta-warning').textContent = 'Não foi possível tocar a amostra local.';
      }
    };
  });
  $('escuta-h').onclick = () => { audio.pause(); dialog.showModal(); };
  dialog.addEventListener('close',stopSample);

  function highlight(next) {
    if (next === active) return;
    for (const el of active?.nodes || []) el.classList.remove('escuta-now');
    active = next;
    for (const el of active?.nodes || []) el.classList.add('escuta-now');
    for (const jump of jumps) {
      if (Number(jump.dataset.start) === next?.verse) jump.setAttribute('aria-current','true');
      else jump.removeAttribute('aria-current');
    }
  }
  function follow(cue) {
    if (lastClause === cue.line) return;
    lastClause = cue.line;
    const top = $('main-tabs').offsetHeight + panel.offsetHeight + 8;
    const bottom = innerHeight - (getComputedStyle($('support-panel')).position === 'fixed' ? $('support-panel').offsetHeight : 0) - 8;
    const a = cue.first.getBoundingClientRect().top, b = cue.line.getBoundingClientRect().bottom;
    if (a < top || b > bottom) window.scrollBy(0, a - top - Math.max(0,(bottom-top-(b-a))/3));
  }
  function paint() {
    const ms = Math.round(audio.currentTime*1000);
    const next = cues.find(c => c.start <= ms && ms < c.end);
    highlight(next);
    if (next && !audio.paused) follow(next);
    slider.value = String(ms);
    const seconds = Math.floor(ms/1000);
    const label = '0:'+String(seconds).padStart(2,'0');
    if ($('escuta-time').textContent !== label || !slider.hasAttribute('aria-valuetext')) {
      $('escuta-time').textContent = label;
      slider.setAttribute('aria-valuetext',`${seconds} de 19 segundos`);
    }
  }
  function tick() {
    cancelAnimationFrame(frame);
    paint();
    if (!audio.paused) frame = requestAnimationFrame(tick);
  }
  function stop() {
    audio.pause(); stopSample(); cancelAnimationFrame(frame); highlight(null); lastClause = null;
  }
  async function listen(start) {
    stopSample(); $('escuta-error').textContent = '';
    if (document.body.classList.contains('support-open')) $('toggle-support').click();
    $('inline-guide-close')?.click();
    if ($('reader-text').querySelector('.has-tree-anchor')) $('tree-close').click();
    if (start != null) audio.currentTime = start/1000;
    else if (audio.ended || audio.currentTime >= 18.83) audio.currentTime = 0;
    lastClause = null; audio.playbackRate = Number(speed.value);
    try { await audio.play(); } catch (error) {
      if (error.name !== 'AbortError') $('escuta-error').textContent = 'Não foi possível tocar o áudio local de Gênesis.';
    }
  }
  play.onclick = () => audio.paused ? listen() : audio.pause();
  audio.onplay = () => { play.textContent = 'Pausar'; tick(); };
  audio.onpause = () => { play.textContent = 'Ouvir'; cancelAnimationFrame(frame); };
  audio.onended = () => { paint(); highlight(null); play.textContent = 'Reouvir'; };
  audio.ontimeupdate = () => { if (!audio.paused) paint(); };
  speed.onchange = () => { audio.playbackRate = Number(speed.value); };
  slider.oninput = () => { audio.currentTime = Number(slider.value)/1000; paint(); };
  slider.onkeydown = event => {
    if (!['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    slider.value = String(Number(slider.value) + (['ArrowLeft','ArrowDown'].includes(event.key) ? -250 : 250));
    slider.oninput();
  };
  for (const jump of jumps) {
    jump.onclick = () => listen(cues.find(c=>c.verse===Number(jump.dataset.start)).start);
  }

  function prepare() {
    const rows = [], inserts = [];
    for (const verse of [1,2,3]) {
      const latin = [...$(`verse-${verse}`).querySelectorAll('.word[data-token]')];
      const reading = [];
      let index = 0;
      for (const [,anchors,groups] of clauses.filter(c=>c[0]===verse)) {
        const line = document.createElement('span'); line.lang = 'pt-BR'; line.className = 'escuta-pt';
        const first = latin[index];
        const buttons = new Map();
        for (const [id,phrase] of groups) {
          if (buttons.has(id) || !anchors[id-1]) throw Error('Correspondência inválida');
          reading.push(phrase);
          const b = document.createElement('button'); b.type = 'button'; b.textContent = phrase;
          b.setAttribute('aria-label',`${phrase} — ouvir a partir daqui`);
          b.onclick = () => listen(anchors[id-1][1]);
          if (line.childNodes.length) line.append(' ');
          line.append(b); buttons.set(id,b);
        }
        anchors.forEach(([word,start,end],i)=>{
          const source = latin[index++], dest = buttons.get(i+1);
          if (source?.textContent !== word || !dest || start < (rows.at(-1)?.end ?? 0) || end <= start || end > Number(slider.max)) throw Error('Âncora inválida');
          rows.push({verse,start,end,nodes:[source,dest],first,line});
        });
        inserts.push([latin[index-1],line]);
      }
      if (index !== latin.length || reading.join(' ') !== guide[verse-1].reading) throw Error('Texto divergente');
    }
    for (const [after,line] of inserts) after.after(line);
    return rows;
  }
  const endOfSample = new IntersectionObserver(([entry])=>{
    if (entry.target === $('verse-3')) panel.toggleAttribute('data-past',entry.boundingClientRect.bottom <= 0);
  });
  function mount() {
    const first = text.firstElementChild;
    if (mounted === first) return; // opening a tree also emits latinelege:render
    stop(); mounted = first; cues = []; panel.hidden = caption.hidden = true;
    endOfSample.disconnect(); panel.removeAttribute('data-past');
    if (!reader.hasAttribute('data-guide')) return;
    try { cues = prepare(); } catch (error) { console.warn('Escuta desativada:', error.message); return; }
    audio.currentTime = 0; play.textContent = 'Ouvir'; panel.hidden = caption.hidden = false;
    slider.value = '0'; slider.setAttribute('aria-valuetext','0 de 19 segundos'); $('escuta-time').textContent = '0:00';
    endOfSample.observe($('verse-3'));
  }
  text.addEventListener('click',e=>{ if (e.target.closest('[data-token],[data-select-verse]')) stop(); },true);
  document.addEventListener('latinelege:render',mount);
  new MutationObserver(()=>{ if (reader.hidden) stop(); }).observe(reader,{attributes:true,attributeFilter:['hidden']});
  new ResizeObserver(()=>panel.style.top = $('main-tabs').offsetHeight+'px').observe($('main-tabs'));
  $('toggle-support').addEventListener('click',()=>{ if (document.body.classList.contains('support-open')) stop(); });
  window.addEventListener('pagehide',stop);
  mount();
  // This private preview opens at the experiment, never over a deep link.
  window.addEventListener('load',()=>{
    if ((!location.hash || location.hash === '#Genesis/1/1') && !panel.hidden && !scrollY && panel.getBoundingClientRect().bottom > innerHeight - 120) {
      window.scrollBy(0, panel.getBoundingClientRect().top - $('main-tabs').offsetHeight - 8);
    }
  },{once:true});
})();
