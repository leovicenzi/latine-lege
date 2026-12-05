'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const boot = JSON.parse($('bootstrap').textContent);
  const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const formatter = new Intl.NumberFormat('pt-BR');
  const number = value => formatter.format(value);
  const quantity = (n,one,many) => `${number(n)} ${n===1?one:many}`;
  const percent = value => new Intl.NumberFormat('pt-BR',{maximumFractionDigits: value < .1 ? 3 : 2}).format(value)+'%';
  const PAGE = 20, MEMBERS = 40;
  const plot = {left:76, top:36, width:904, height:240};
  let data, selected = 1, memberPage = 0, memberKey = '', memberIds = [], chartKey = '';
  const cache = new Map();
  const kind = () => $('ranking-kind').value;
  const grouped = () => kind() === 'group';
  function tiers() {
    if (!cache.has(kind())) {
      const counts = new Map();
      // Os empates são sempre globais, sem filtros da tabela de palavras.
      if (grouped()) for (const group of data.groups) counts.set(group.positions.length,(counts.get(group.positions.length)||0)+1);
      else for (const [frequency,types] of data.summary.frequency_distribution) counts.set(frequency,types);
      cache.set(kind(),[...counts].sort((a,b)=>b[0]-a[0]).map(([frequency,types],i)=>({rank:i+1,frequency,types,tokens:frequency*types})));
    }
    return cache.get(kind());
  }
  function chartX(rank,total) { return plot.left + (rank-.5)*plot.width/total; }
  function drawChart(rows) {
    const logarithmic = $('ranking-scale').value === 'log';
    const maximum = Math.max(...rows.map(row=>row.types));
    const transform = value => logarithmic ? Math.log1p(value) : value;
    const y = value => plot.top + plot.height*(1-transform(value)/transform(maximum));
    const unit = grouped() ? 'grupos provisórios' : 'grafias exatas';
    const ticks = logarithmic ? [0,1,10,100,1000,10000,maximum].filter(value=>value<=maximum) : Array.from({length:5},(_,i)=>Math.round(maximum*i/4));
    const grid = [...new Set(ticks)].map(value=>`<line class="ranking-gridline" x1="${plot.left}" y1="${y(value)}" x2="${plot.left+plot.width}" y2="${y(value)}"/><text class="ranking-axis" x="${plot.left-10}" y="${y(value)+5}" text-anchor="end">${number(value)}</text>`).join('');
    const step = plot.width/rows.length;
    const bars = rows.map(row=>`<rect class="ranking-bar" data-rank="${row.rank}" data-types="${row.types}" data-frequency="${row.frequency}" data-selected="${row.rank===selected}" x="${plot.left+(row.rank-1)*step+.15}" y="${y(row.types)}" width="${Math.max(.2,step-.3)}" height="${plot.top+plot.height-y(row.types)}"><title>Posição ${row.rank}/${rows.length}: ${quantity(row.types,grouped()?'grupo empatado':'grafia empatada',grouped()?'grupos empatados':'grafias empatadas')}; ${quantity(row.frequency,'ocorrência','ocorrências')} por entrada.</title></rect>`).join('');
    const labels = [...new Set([1,...Array.from({length:Math.floor(rows.length/100)},(_,i)=>(i+1)*100),rows.length])].map(rank=>`<text class="ranking-axis" x="${chartX(rank,rows.length)}" y="301" text-anchor="middle">${rank}</text>`).join('');
    $('ranking-chart').innerHTML = `<title id="ranking-chart-title">Empates por posição no ranking de ${unit}</title><desc id="ranking-chart-description">${rows.length} posições. Cada barra conta ${unit} com a mesma frequência. Escala ${logarithmic?'logarítmica, usando log(1 + quantidade)':'linear'}. Use o controle de posição ou a tabela abaixo para consultar os valores exatos e as palavras.</desc><text class="ranking-axis ranking-axis-title" x="${plot.left}" y="18">${grouped()?'Grupos empatados':'Grafias empatadas'}</text>${grid}${bars}<line id="ranking-marker" class="ranking-marker" x1="${chartX(selected,rows.length)}" x2="${chartX(selected,rows.length)}" y1="${plot.top}" y2="${plot.top+plot.height}"/>${labels}<text class="ranking-axis" x="${plot.left+plot.width/2}" y="330" text-anchor="middle">Posição no ranking denso · 1 = mais frequente</text>`;
    chartKey = `${kind()}:${$('ranking-scale').value}`;
  }
  function highlight(rows) {
    if (chartKey !== `${kind()}:${$('ranking-scale').value}`) drawChart(rows);
    else {
      for (const bar of $('ranking-chart').querySelectorAll('[data-selected="true"]')) bar.dataset.selected = 'false';
      $('ranking-chart').querySelector(`[data-rank="${selected}"]`).dataset.selected = 'true';
      const marker = $('ranking-marker'), x = chartX(selected,rows.length);
      marker.setAttribute('x1',x); marker.setAttribute('x2',x);
    }
    const wrap = $('ranking-chart').parentElement;
    const active = $('ranking-chart').querySelector(`[data-rank="${selected}"]`).getBoundingClientRect();
    const bounds = wrap.getBoundingClientRect();
    if(active.left<bounds.left || active.right>bounds.right) wrap.scrollLeft += active.left-bounds.left-wrap.clientWidth/2;
  }
  function reference(position) {
    let left=0,right=data.locations.length;
    while(left<right) { const mid=(left+right)>>>1; if(data.locations[mid][0]<=position) left=mid+1; else right=mid; }
    const [start,bi,chapter,verse] = data.locations[left-1];
    return `#${encodeURIComponent(boot.catalog[bi].id)}/${chapter}/${verse}/${position-start+1}`;
  }
  function renderMembers(tier) {
    const key = `${kind()}:${tier.frequency}`;
    if (memberKey !== key) {
      memberKey = key; memberPage = 0; memberIds = [];
      const source = grouped()?data.groups:data.forms;
      source.forEach((row,i)=>{if((grouped()?row.positions:row[2]).length===tier.frequency) memberIds.push(i+1);});
    }
    memberPage = Math.max(0,Math.min(memberPage,Math.ceil(memberIds.length/MEMBERS)-1));
    const start = memberPage*MEMBERS;
    const examples = memberIds.slice(0,5).map(id=>esc(grouped()?data.groups[id-1].label:data.forms[id-1][0]));
    $('ranking-examples').innerHTML = `${tier.types<=5?'Nesta posição':'Algumas entradas nesta posição'}: <span lang="la">${examples.join(' · ')}</span>${tier.types>5?' …':'.'}`;
    $('ranking-members-title').textContent = `Ver ${quantity(tier.types,grouped()?'grupo empatado':'grafia empatada',grouped()?'grupos empatados':'grafias empatadas')} na posição ${selected}/${tiers().length}`;
    $('ranking-members-count').textContent = `${number(start+1)}–${number(Math.min(start+MEMBERS,memberIds.length))} de ${number(memberIds.length)}. Links levam à primeira aparição; # indica o ID original, não a posição no ranking.`;
    $('ranking-members').innerHTML = memberIds.slice(start,start+MEMBERS).map(id=>{
      const row = grouped()?data.groups[id-1]:data.forms[id-1];
      const label = grouped()?row.label:row[0], positions = grouped()?row.positions:row[2];
      return `<a class="ranking-member" href="${esc(reference(positions[0]))}"><span lang="la">${esc(label)}</span> <small>#${id}</small></a>`;
    }).join('');
    $('ranking-members-previous').disabled = memberPage===0;
    $('ranking-members-next').disabled = start+MEMBERS>=memberIds.length;
  }
  function renderTable(rows) {
    const page = Math.floor((selected-1)/PAGE), start = page*PAGE;
    $('ranking-table-caption').textContent = `Ranking denso · ${grouped()?'grupos provisórios':'grafias exatas'} · Bíblia inteira`;
    $('ranking-ties-heading').textContent = grouped()?'Grupos empatados':'Grafias empatadas';
    $('ranking-rows').innerHTML = rows.slice(start,start+PAGE).map(row=>`<tr data-selected="${row.rank===selected}"><td><button class="secondary" data-select-rank="${row.rank}" aria-pressed="${row.rank===selected}" aria-label="Selecionar posição ${row.rank} de ${rows.length}">${row.rank}/${rows.length}</button></td><td>${number(row.frequency)}</td><td>${number(row.types)}</td><td>${percent(100*row.tokens/data.summary.tokens)}</td></tr>`).join('');
    $('ranking-tier-page').textContent = `Posições ${start+1}–${Math.min(start+PAGE,rows.length)} de ${rows.length}`;
    $('ranking-previous').disabled = page===0;
    $('ranking-next').disabled = start+PAGE>=rows.length;
  }
  function render() {
    if (!data) return;
    const rows = tiers();
    selected = Math.max(1,Math.min(selected,rows.length));
    const tier = rows[selected-1], totalTypes = grouped()?data.groups.length:data.forms.length;
    $('ranking-loading').hidden = true; $('ranking-content').hidden = false;
    $('ranking-definition').textContent = grouped()
      ? `${rows.length} posições para ${number(totalTypes)} grupos provisórios. Famílias propostas e agrupamentos apenas gráficos: não é um ranking de raízes ou lemas certificados. Os empates são contados sobre a Bíblia inteira.`
      : `${rows.length} posições para ${number(totalTypes)} grafias exatas. Grafias com a mesma frequência dividem a posição, sem saltos. Os empates são contados sobre a Bíblia inteira.`;
    $('ranking-scale-note').textContent = $('ranking-scale').value==='log'
      ? 'Escala logarítmica: log(1 + quantidade). Ela torna visíveis os empates pequenos junto das milhares de entradas de ocorrência única; as alturas não são proporcionais às quantidades. Valores exatos nos controles e na tabela. No celular, o gráfico pode ser deslizado horizontalmente.'
      : 'Escala linear: alturas proporcionais ao número de entradas empatadas. A posição das palavras de ocorrência única domina o gráfico. No celular, o gráfico pode ser deslizado horizontalmente.';
    for(const id of ['ranking-slider','ranking-position']) { $(id).max=String(rows.length); $(id).value=String(selected); }
    $('ranking-slider').setAttribute('aria-valuetext',`Posição ${selected} de ${rows.length}; ${quantity(tier.types,'entrada empatada','entradas empatadas')}, ${quantity(tier.frequency,'ocorrência','ocorrências')} por entrada`);
    $('ranking-selection-summary').textContent = `Posição ${selected}/${rows.length}: ${quantity(tier.types,grouped()?'grupo empatado':'grafia empatada',grouped()?'grupos empatados':'grafias empatadas')}, com ${quantity(tier.frequency,'ocorrência','ocorrências')} por entrada. Total: ${quantity(tier.tokens,'ocorrência','ocorrências')} no texto.`;
    const shares = [[grouped()?'Grupos do índice 2':'Grafias do índice 1',100*tier.types/totalTypes],['Ocorrências do texto',100*tier.tokens/data.summary.tokens]];
    $('ranking-shares').innerHTML = shares.map(([label,value])=>`<div class="ranking-share"><span>${label}: <strong>${percent(value)}</strong></span><div class="ranking-meter" aria-hidden="true"><span style="width:${value}%"></span></div></div>`).join('');
    highlight(rows); renderMembers(tier); renderTable(rows);
  }
  function select(rank,focus=false) {
    if(!data || !Number.isFinite(rank)) return;
    selected = Math.max(1,Math.min(Math.round(rank),tiers().length));
    render();
    if(focus) $('ranking-rows').querySelector(`[data-select-rank="${selected}"]`)?.focus({preventScroll:true});
  }
  $('ranking-slider').addEventListener('input',()=>select(Number($('ranking-slider').value)));
  $('ranking-position').addEventListener('input',()=>{const value=$('ranking-position').valueAsNumber;if(Number.isInteger(value)&&value>=1&&value<=tiers().length) select(value);});
  $('ranking-position').addEventListener('change',()=>select($('ranking-position').valueAsNumber||selected));
  $('ranking-kind').addEventListener('change',render);
  $('ranking-scale').addEventListener('change',render);
  $('ranking-first').addEventListener('click',()=>select(1));
  $('ranking-last').addEventListener('click',()=>select(tiers().length));
  $('ranking-chart').addEventListener('click',event=>{const bar=event.target.closest('[data-rank]');if(bar) select(Number(bar.dataset.rank));});
  $('ranking-rows').addEventListener('click',event=>{const button=event.target.closest('[data-select-rank]');if(button) select(Number(button.dataset.selectRank),true);});
  $('ranking-previous').addEventListener('click',()=>select((Math.floor((selected-1)/PAGE)-1)*PAGE+1));
  $('ranking-next').addEventListener('click',()=>select((Math.floor((selected-1)/PAGE)+1)*PAGE+1));
  $('ranking-members-previous').addEventListener('click',()=>{memberPage--;renderMembers(tiers()[selected-1]);});
  $('ranking-members-next').addEventListener('click',()=>{memberPage++;renderMembers(tiers()[selected-1]);});
  function ready(payload) { data=payload; if(!$('view-statistics').hidden) render(); }
  document.addEventListener('latinelege:indexes-ready',event=>ready(event.detail));
  document.addEventListener('latinelege:view',event=>{if(event.detail==='statistics') render();});
  if(window.LatineLegeIndexes) ready(window.LatineLegeIndexes);
})();
