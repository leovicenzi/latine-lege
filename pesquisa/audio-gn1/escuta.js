// Private Gn 1 listening experiment. No synthesis or credentials in the reader.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const reader = $('view-reader'), text = $('reader-text');
  const guide = JSON.parse($('chapter-guide').textContent);
  // Alignment injected by Montar.hs: times are [start, end) in ms on one track.
  // pt groups follow the Portuguese reading order and point to Latin positions
  // inside the same clause; one Latin word may light several groups and vice versa.
  const data = JSON.parse($('escuta-dados').textContent);
  const clauses = data.oracoes, total = data.audio.duracao_ms;
  const verses = [...new Set(clauses.map(c=>c.v))];
  const last = verses.at(-1);
  const seconds = ms => `${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}`;
  const panel = document.createElement('section');
  panel.id = 'escuta'; panel.hidden = true;
  panel.setAttribute('aria-label',`Escuta em latim · Gênesis 1,${verses[0]}–${last}`);
  panel.innerHTML = `
    <div class="escuta-controls">
      <button type="button" id="escuta-play">Ouvir</button>
      <input id="escuta-progress" type="range" min="0" max="${total}" step="1" value="0" aria-label="Posição do áudio em Gênesis 1,${verses[0]}–${last}">
      <span id="escuta-time" aria-hidden="true">0:00</span>
      <select id="escuta-rate" aria-label="Velocidade de leitura">
        <option value="0.65">0,65×</option><option value="0.8">0,8×</option><option value="1" selected>1×</option><option value="1.2">1,2×</option>
      </select>
    </div>
    <div class="escuta-jumps">
      <button type="button" class="secondary" id="escuta-prev" aria-label="Ouvir o versículo anterior">‹</button>
      <button type="button" class="secondary" id="escuta-again">Gn 1,<span id="escuta-verse">1</span> ↺</button>
      <button type="button" class="secondary" id="escuta-next" aria-label="Ouvir o próximo versículo">›</button>
      <button type="button" id="escuta-h" class="secondary" aria-haspopup="dialog">Testar o h</button>
    </div>
    <span role="status" id="escuta-error"></span>`;
  text.before(panel);
  const caption = document.createElement('p'); caption.id = 'escuta-caption';
  caption.textContent = `Gn 1,${verses[0]}–${last} · Tradução própria · Toque no português para ouvir a partir do trecho. No latim, consulte a palavra.`;
  panel.after(caption); caption.hidden = true;
  const again = $('escuta-again');
  again.setAttribute('aria-label','Ouvir de novo Gênesis 1,1');
  const dialog = document.createElement('dialog');
  dialog.id = 'escuta-test'; dialog.setAttribute('aria-labelledby','escuta-title');
  dialog.innerHTML = `<form method="dialog"><button class="secondary">Fechar</button></form>
    <h2 id="escuta-title">O h de <i lang="la">nihil mihi</i></h2>
    <p>Salmo 22,1 · trecho</p><blockquote lang="la">Dóminus regit me, et <strong>nihil mihi</strong> déerit:</blockquote>
    <p>Compare a grafia original com a leitura adotada, com som de <b>k</b>. A mesma voz lê a frase inteira. Toque de novo para parar.</p>
    <div class="escuta-options">${['A · original','B · adotada'].map(label=>`<button type="button" aria-pressed="false">Ouvir ${label}</button>`).join('')}</div>
    <span role="status" id="escuta-warning"></span>
    <details><summary>Ver grafias enviadas à voz</summary>
      <p>A · <b>nihil mihi</b><br>B · <b>nikil miki</b></p>
      <p>Só <i lang="la">mihi</i>, <i lang="la">nihil</i> e formas derivadas recebem <b>k</b>. O <b>h</b> inicial, como em <i lang="la">his</i> (Gn 1,7), continua mudo. A grafia italiana <b>nichil michi</b> soou igual a B e não foi mantida.</p></details>
    <small>Fish S3 Pro · Italian Audio · uso experimental local</small>`;
  document.body.append(dialog);
  const audio = new Audio(`escuta/${data.audio.arquivo}`);
  const play = $('escuta-play'), slider = $('escuta-progress'), speed = $('escuta-rate');
  let cues = [], starts = [], active, frame, mounted, sample, lastClause;
  const samples = ['original','k'].map(name=>new Audio(`escuta/${name}.wav`));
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

  // Verse shown by the navigation: the one being heard, else the last one passed.
  function verseAt(ms) {
    let verse = verses[0];
    for (const [v,start] of starts) if (start <= ms) verse = v;
    return verse;
  }
  function highlight(next) {
    if (next === active) return;
    for (const el of active?.nodes || []) el.classList.remove('escuta-now');
    active = next;
    for (const el of active?.nodes || []) el.classList.add('escuta-now');
  }
  function follow(cue) {
    if (lastClause === cue.line) return;
    lastClause = cue.line;
    const top = $('main-tabs').offsetHeight + panel.offsetHeight + 8;
    const bottom = innerHeight - (getComputedStyle($('support-panel')).position === 'fixed' ? $('support-panel').offsetHeight : 0) - 8;
    const a = cue.first.getBoundingClientRect().top, b = cue.line.getBoundingClientRect().bottom;
    if (a < top || b > bottom) window.scrollBy(0, a - top - Math.max(0,(bottom-top-(b-a))/3));
  }
  let shown;
  function paint() {
    const ms = Math.round(audio.currentTime*1000);
    const next = cues.find(c => c.start <= ms && ms < c.end);
    highlight(next);
    if (next && !audio.paused) follow(next);
    slider.value = String(ms);
    const verse = verseAt(ms);
    if (verse !== shown) {
      shown = verse;
      $('escuta-verse').textContent = String(verse);
      again.setAttribute('aria-label',`Ouvir de novo Gênesis 1,${verse}`);
      $('escuta-prev').disabled = verse === verses[0];
      $('escuta-next').disabled = verse === last;
    }
    const label = seconds(ms);
    if ($('escuta-time').textContent !== label || !slider.hasAttribute('aria-valuetext')) {
      $('escuta-time').textContent = label;
      slider.setAttribute('aria-valuetext',`${label} de ${seconds(total)}, Gênesis 1,${verse}`);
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
    else if (audio.ended || audio.currentTime*1000 >= cues.at(-1).end) audio.currentTime = 0;
    lastClause = null; audio.playbackRate = Number(speed.value);
    try { await audio.play(); } catch (error) {
      if (error.name !== 'AbortError') $('escuta-error').textContent = 'Não foi possível tocar o áudio local de Gênesis.';
    }
  }
  const startOf = verse => starts.find(([v])=>v===verse)[1];
  play.onclick = () => audio.paused ? listen() : audio.pause();
  again.onclick = () => listen(startOf(shown));
  $('escuta-prev').onclick = () => listen(startOf(verses[Math.max(0,verses.indexOf(shown)-1)]));
  $('escuta-next').onclick = () => listen(startOf(verses[Math.min(verses.length-1,verses.indexOf(shown)+1)]));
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

  function prepare() {
    const rows = [], inserts = [];
    for (const verse of verses) {
      const latin = [...$(`verse-${verse}`).querySelectorAll('.word[data-token]')];
      const reading = [];
      let index = 0;
      for (const {latim:anchors,pt:groups,sem_par:alone=[]} of clauses.filter(c=>c.v===verse)) {
        const line = document.createElement('span'); line.lang = 'pt-BR'; line.className = 'escuta-pt';
        const first = latin[index];
        const linked = anchors.map(()=>[]);
        for (const [ids,phrase] of groups) {
          const list = [ids].flat();
          if (!list.length || list.some(id=>!Number.isInteger(id) || !anchors[id-1]) || new Set(list).size!==list.length) throw Error('Correspondência inválida');
          reading.push(phrase);
          const b = document.createElement('button'); b.type = 'button'; b.textContent = phrase;
          b.setAttribute('aria-label',`${phrase} — ouvir a partir daqui`);
          b.onclick = () => listen(Math.min(...list.map(id=>anchors[id-1][1])));
          if (line.childNodes.length) line.append(' ');
          line.append(b); for (const id of list) linked[id-1].push(b);
        }
        // Every Latin word is either linked or explicitly left without a Portuguese counterpart.
        if (alone.some(id=>!anchors[id-1] || linked[id-1].length) || linked.some((l,i)=>!l.length && !alone.includes(i+1))) throw Error('Palavra sem correspondência declarada');
        anchors.forEach(([word,start,end],i)=>{
          const source = latin[index++];
          if (source?.textContent !== word || start < (rows.at(-1)?.end ?? 0) || end <= start || end > total) throw Error('Âncora inválida');
          rows.push({verse,start,end,nodes:[source,...linked[i]],first,line});
        });
        inserts.push([latin[index-1],line]);
      }
      if (index !== latin.length || reading.join(' ') !== guide[verse-1].reading) throw Error(`Texto divergente em Gn 1,${verse}`);
    }
    for (const [after,line] of inserts) after.after(line);
    return rows;
  }
  const endOfSample = new IntersectionObserver(([entry])=>{
    panel.toggleAttribute('data-past',entry.boundingClientRect.bottom <= 0);
  });
  function mount() {
    const first = text.firstElementChild;
    if (mounted === first) return; // opening a tree also emits latinelege:render
    stop(); mounted = first; cues = []; panel.hidden = caption.hidden = true;
    endOfSample.disconnect(); panel.removeAttribute('data-past');
    if (!reader.hasAttribute('data-guide')) return;
    try { cues = prepare(); } catch (error) { console.warn('Escuta desativada:', error.message); return; }
    starts = verses.map(v=>[v,cues.find(c=>c.verse===v).start]);
    audio.currentTime = 0; play.textContent = 'Ouvir'; panel.hidden = caption.hidden = false;
    shown = null; slider.removeAttribute('aria-valuetext'); paint(); highlight(null); // nothing lit before listening
    endOfSample.observe($(`verse-${last}`));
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
