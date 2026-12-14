'use strict';
(() => {
  const $ = id => document.getElementById(id), vocabulary = window.LatineLegeVocabulary;
  const boot = JSON.parse($('bootstrap').textContent);
  const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const number = value => new Intl.NumberFormat('pt-BR').format(value);
  const quantity = (n,one,many) => `${number(n)} ${n===1?one:many}`;
  const percent = value => new Intl.NumberFormat('pt-BR',{maximumFractionDigits:value<.1?3:2}).format(value)+'%';
  const PAGE=20, MEMBERS=40, plot={left:76,top:36,width:904,height:240};
  let data, selected=1, memberPage=0, memberKey='', memberIds=[], chartKey='';
  const kind = () => $('ranking-kind').value;
  const rows = () => vocabulary.rows(data,kind());
  const tiers = () => vocabulary.analysis(data,kind()).tiers;
  const lexical = () => kind()==='group';
  const unit = () => lexical()?'grupos provisórios':kind()==='lowercase'?'formas sem distinção de caixa':'grafias exatas';
  const tied = n => quantity(n,lexical()?'grupo empatado':kind()==='lowercase'?'forma empatada':'grafia empatada',lexical()?'grupos empatados':kind()==='lowercase'?'formas empatadas':'grafias empatadas');
  const tiesHeading = () => lexical()?'Grupos empatados':kind()==='lowercase'?'Formas empatadas':'Grafias empatadas';
  const chartX = (rank,total) => plot.left+(rank-.5)*plot.width/total;
  function drawChart(values) {
    const logarithmic=$('ranking-scale').value==='log', maximum=Math.max(...values.map(row=>row.types));
    const transform=value=>logarithmic?Math.log1p(value):value;
    const y=value=>plot.top+plot.height*(1-transform(value)/transform(maximum));
    const ticks=logarithmic?[0,1,10,100,1000,10000,maximum].filter(value=>value<=maximum):Array.from({length:5},(_,i)=>Math.round(maximum*i/4));
    const grid=[...new Set(ticks)].map(value=>`<line class="ranking-gridline" x1="${plot.left}" y1="${y(value)}" x2="${plot.left+plot.width}" y2="${y(value)}"/><text class="ranking-axis" x="${plot.left-10}" y="${y(value)+5}" text-anchor="end">${number(value)}</text>`).join('');
    const step=plot.width/values.length;
    const bars=values.map(row=>`<rect class="ranking-bar" data-rank="${row.rank}" data-types="${row.types}" data-frequency="${row.frequency}" data-selected="${row.rank===selected}" x="${plot.left+(row.rank-1)*step+.15}" y="${y(row.types)}" width="${Math.max(.2,step-.3)}" height="${plot.top+plot.height-y(row.types)}"><title>Posição ${row.rank}/${values.length}: ${tied(row.types)}; ${quantity(row.frequency,'ocorrência','ocorrências')} por entrada.</title></rect>`).join('');
    const labels=[...new Set([1,...Array.from({length:Math.floor(values.length/100)},(_,i)=>(i+1)*100),values.length])].map(rank=>`<text class="ranking-axis" x="${chartX(rank,values.length)}" y="301" text-anchor="middle">${rank}</text>`).join('');
    $('ranking-chart').innerHTML=`<title id="ranking-chart-title">Empates por posição no ranking de ${unit()}</title><desc id="ranking-chart-description">${values.length} posições. Cada barra conta ${unit()} com a mesma frequência. Escala ${logarithmic?'logarítmica, usando log(1 + quantidade)':'linear'}. Use os controles ou a tabela para consultar valores exatos.</desc><text class="ranking-axis ranking-axis-title" x="${plot.left}" y="18">${tiesHeading()}</text>${grid}${bars}<line id="ranking-marker" class="ranking-marker" x1="${chartX(selected,values.length)}" x2="${chartX(selected,values.length)}" y1="${plot.top}" y2="${plot.top+plot.height}"/>${labels}<text class="ranking-axis" x="${plot.left+plot.width/2}" y="330" text-anchor="middle">Posição no ranking denso · 1 = mais frequente</text>`;
    chartKey=`${kind()}:${$('ranking-scale').value}`;
  }
  function highlight(values) {
    if(chartKey!==`${kind()}:${$('ranking-scale').value}`) drawChart(values);
    else {
      for(const bar of $('ranking-chart').querySelectorAll('[data-selected="true"]')) bar.dataset.selected='false';
      $('ranking-chart').querySelector(`[data-rank="${selected}"]`).dataset.selected='true';
      const marker=$('ranking-marker'),x=chartX(selected,values.length);
      marker.setAttribute('x1',x);marker.setAttribute('x2',x);
    }
    const wrap=$('ranking-chart').parentElement, active=$('ranking-chart').querySelector(`[data-rank="${selected}"]`).getBoundingClientRect(), bounds=wrap.getBoundingClientRect();
    if(active.left<bounds.left||active.right>bounds.right) wrap.scrollLeft+=active.left-bounds.left-wrap.clientWidth/2;
  }
  function renderMembers(tier) {
    const key=`${kind()}:${tier.frequency}`, source=rows();
    if(memberKey!==key) { memberKey=key;memberPage=0;memberIds=source.filter(row=>row.positions.length===tier.frequency).map(row=>row.id); }
    memberPage=Math.max(0,Math.min(memberPage,Math.ceil(memberIds.length/MEMBERS)-1));
    const start=memberPage*MEMBERS, examples=memberIds.slice(0,5).map(id=>esc(source[id-1].label));
    $('ranking-examples').innerHTML=`${tier.types<=5?'Nesta posição':'Algumas entradas nesta posição'}: <span lang="la">${examples.join(' · ')}</span>${tier.types>5?' …':'.'}`;
    $('ranking-members-title').textContent=`Ver ${tied(tier.types)} na posição ${selected}/${tiers().length}`;
    $('ranking-members-count').textContent=`${number(start+1)}–${number(Math.min(start+MEMBERS,memberIds.length))} de ${number(memberIds.length)}. Links levam à primeira aparição; # indica o ID original, não a posição no ranking.`;
    $('ranking-members').innerHTML=memberIds.slice(start,start+MEMBERS).map(id=>{const row=source[id-1];return `<a class="ranking-member" href="${esc(vocabulary.reference(data,boot.catalog,row.positions[0]).href)}"><span lang="la">${esc(row.label)}</span> <small>#${id}</small></a>`;}).join('');
    $('ranking-members-previous').disabled=memberPage===0;
    $('ranking-members-next').disabled=start+MEMBERS>=memberIds.length;
  }
  function renderTable(values) {
    const page=Math.floor((selected-1)/PAGE),start=page*PAGE;
    $('ranking-table-caption').textContent=`Ranking denso · ${unit()} · Bíblia inteira`;
    $('ranking-ties-heading').textContent=tiesHeading();
    $('ranking-rows').innerHTML=values.slice(start,start+PAGE).map(row=>`<tr data-selected="${row.rank===selected}"><td><button class="secondary" data-select-rank="${row.rank}" aria-pressed="${row.rank===selected}" aria-label="Selecionar posição ${row.rank} de ${values.length}">${row.rank}/${values.length}</button></td><td>${number(row.frequency)}</td><td>${number(row.types)}</td><td>${percent(100*row.tokens/data.summary.tokens)}</td></tr>`).join('');
    $('ranking-tier-page').textContent=`Posições ${start+1}–${Math.min(start+PAGE,values.length)} de ${values.length}`;
    $('ranking-previous').disabled=page===0;$('ranking-next').disabled=start+PAGE>=values.length;
  }
  function render() {
    if(!data) return;
    const values=tiers();selected=Math.max(1,Math.min(selected,values.length));
    const tier=values[selected-1],totalTypes=rows().length;
    $('ranking-loading').hidden=true;$('ranking-content').hidden=false;
    $('ranking-definition').textContent=`${values.length} posições para ${number(totalTypes)} ${unit()}. `+(lexical()?'Famílias propostas e agrupamentos apenas gráficos: não é um ranking de raízes ou lemas certificados. ':'Grafias com a mesma frequência dividem a posição, sem saltos. ')+(kind()==='lowercase'?'Só conversão para minúsculas; acentos e ligaturas preservados. ':'')+'Os empates são contados sobre a Bíblia inteira.';
    $('ranking-scale-note').textContent=$('ranking-scale').value==='log'?'Escala logarítmica: log(1 + quantidade). Ela torna visíveis os empates pequenos junto das milhares de entradas de ocorrência única; as alturas não são proporcionais às quantidades. Valores exatos nos controles e na tabela. No celular, o gráfico pode ser deslizado horizontalmente.':'Escala linear: alturas proporcionais ao número de entradas empatadas. A posição das palavras de ocorrência única domina o gráfico. No celular, o gráfico pode ser deslizado horizontalmente.';
    for(const id of ['ranking-slider','ranking-position']) {$(id).max=String(values.length);$(id).value=String(selected);}
    $('ranking-slider').setAttribute('aria-valuetext',`Posição ${selected} de ${values.length}; ${tied(tier.types)}, ${quantity(tier.frequency,'ocorrência','ocorrências')} por entrada`);
    $('ranking-selection-summary').textContent=`Posição ${selected}/${values.length}: ${tied(tier.types)}, com ${quantity(tier.frequency,'ocorrência','ocorrências')} por entrada. Total: ${quantity(tier.tokens,'ocorrência','ocorrências')} no texto.`;
    const shares=[[vocabulary.names[kind()],100*tier.types/totalTypes],['Ocorrências do texto',100*tier.tokens/data.summary.tokens]];
    $('ranking-shares').innerHTML=shares.map(([label,value])=>`<div class="ranking-share"><span>${label}: <strong>${percent(value)}</strong></span><div class="ranking-meter" aria-hidden="true"><span style="width:${value}%"></span></div></div>`).join('');
    highlight(values);renderMembers(tier);renderTable(values);
  }
  function select(rank,focus=false) {
    if(!data||!Number.isFinite(rank)) return;
    selected=Math.max(1,Math.min(Math.round(rank),tiers().length));render();
    if(focus) $('ranking-rows').querySelector(`[data-select-rank="${selected}"]`)?.focus({preventScroll:true});
  }
  $('ranking-slider').addEventListener('input',()=>select(Number($('ranking-slider').value)));
  $('ranking-position').addEventListener('input',()=>{if(!data) return;const value=$('ranking-position').valueAsNumber;if(Number.isInteger(value)&&value>=1&&value<=tiers().length) select(value);});
  $('ranking-position').addEventListener('change',()=>select($('ranking-position').valueAsNumber||selected));
  $('ranking-kind').addEventListener('change',()=>{selected=1;memberPage=0;memberKey='';render();});
  $('ranking-scale').addEventListener('change',render);
  $('ranking-first').addEventListener('click',()=>select(1));$('ranking-last').addEventListener('click',()=>{if(data) select(tiers().length);});
  $('ranking-chart').addEventListener('click',event=>{const bar=event.target.closest('[data-rank]');if(bar) select(Number(bar.dataset.rank));});
  $('ranking-rows').addEventListener('click',event=>{const button=event.target.closest('[data-select-rank]');if(button) select(Number(button.dataset.selectRank),true);});
  $('ranking-previous').addEventListener('click',()=>select((Math.floor((selected-1)/PAGE)-1)*PAGE+1));
  $('ranking-next').addEventListener('click',()=>select((Math.floor((selected-1)/PAGE)+1)*PAGE+1));
  $('ranking-members-previous').addEventListener('click',()=>{if(data){memberPage--;renderMembers(tiers()[selected-1]);}});
  $('ranking-members-next').addEventListener('click',()=>{if(data){memberPage++;renderMembers(tiers()[selected-1]);}});
  document.addEventListener('latinelege:indexes-ready',event=>{data=event.detail;if(!$('view-statistics').hidden) render();});
  document.addEventListener('latinelege:view',event=>{if(event.detail==='statistics') render();});
  if(window.LatineLegeIndexes) data=window.LatineLegeIndexes;
})();
