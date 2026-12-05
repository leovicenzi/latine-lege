'use strict';
(() => {
  const $=id=>document.getElementById(id), vocabulary=window.LatineLegeVocabulary;
  const number=value=>new Intl.NumberFormat('pt-BR').format(value);
  const decimal=(value,digits=2)=>new Intl.NumberFormat('pt-BR',{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(value);
  const percent=value=>decimal(value,value>0&&value<0.1?3:2)+'%';
  let data;
  const kind=()=>$('distribution-kind').value;
  function drawZipf(population) {
    const x=rank=>70+860*Math.log10(rank)/Math.log10(population.types);
    const maximum=population.counts[0], y=count=>290-250*Math.log10(count)/Math.log10(maximum);
    let rank=1;
    const coordinates=[];
    population.tiers.forEach(tier=>{coordinates.push([x(rank),y(tier.frequency)],[x(rank+tier.types-1),y(tier.frequency)]);rank+=tier.types;});
    const path='M'+coordinates.map(([a,b])=>`${a.toFixed(2)},${b.toFixed(2)}`).join(' L');
    const ticks=[...new Set([1,10,100,1000,10000,population.types])].filter(value=>value<=population.types).map(value=>`<text class="ranking-axis" x="${x(value)}" y="320" text-anchor="middle">${number(value)}</text>`).join('');
    const labels=[1,10,100,1000,10000].filter(value=>value<=maximum).map(value=>`<text class="ranking-axis" x="60" y="${y(value)+5}" text-anchor="end">${number(value)}</text>`).join('');
    $('distribution-zipf').innerHTML=`<title id="distribution-zipf-title">Frequência por posição ordinal · ${vocabulary.names[kind()]}</title><desc id="distribution-zipf-description">Curva observada de ${number(population.types)} entradas, com todos os empates. Escalas logarítmicas nos dois eixos. Não é ajuste nem teste de Zipf. Consulte as faixas e os índices para os valores exatos.</desc><path d="M70,30 V290 H930" class="distribution-axis"/><path d="${path}" class="distribution-curve"/>${ticks}${labels}<text class="ranking-axis" x="70" y="20">Ocorrências por entrada · log</text><text class="ranking-axis" x="500" y="352" text-anchor="middle">Posição ordinal r · log · diferente do ranking denso</text>`;
    $('distribution-zipf-note').textContent=`Posições ordinais 1–${number(population.types)}, não os ${population.tiers.length} níveis do ranking denso. Empates ocupam posições consecutivas na mesma altura. Rank e frequência vêm do mesmo corpus: a curva é descritiva, não prova uma lei de potência. Não ajustamos Zipf–Mandelbrot nem inferimos categorias a partir de uma reta.`;
  }
  function render() {
    if(!data) return;
    const population=vocabulary.analysis(data,kind()), total=population.total, size=population.types;
    $('distribution-content').hidden=false;
    $('distribution-summary').textContent=`${vocabulary.names[kind()]}: ${number(total)} ocorrências ÷ ${number(size)} entradas ≈ ${decimal(population.mean,5)} ocorrências por entrada. Os cálculos são globais e não mudam com buscas na lista.`;
    $('distribution-classes').innerHTML=population.classes.map((row,i)=>`<tr><th scope="row"><button class="secondary" data-band="${i}" aria-label="Consultar faixa ${i+1}: ${number(row.low)} a ${number(row.high)} ocorrências">${number(row.low)}–${number(row.high)}</button></th><td>${number(row.types)} (${percent(100*row.types/size)})</td><td>${number(row.tokens)}</td><td>${percent(100*row.tokens/total)}</td></tr>`).join('');
    const accepted=population.steps.filter(step=>step.accepted).map(step=>decimal(step.mean,5));
    $('distribution-rule').textContent=`${population.classes.length} faixas. Médias que geraram cortes: ${accepted.join(' → ')}. A divisão só continua quando a cabeça estritamente acima da média é minoria (<50% das entradas do subconjunto). Não dividimos empates. Limites são calculados sem arredondar médias; faixas inteiras usam o piso da média. A regra de parada é uma escolha metodológica explícita, não um teste de cauda pesada ou categorias naturais. Percentuais arredondados podem não somar exatamente 100%.`;
    $('distribution-coverage').innerHTML=population.coverage.map((row,i)=>`<tr><th scope="row"><button class="secondary" data-coverage="${i}" aria-label="Consultar núcleo de pelo menos ${row.target}% do texto">${row.target}%</button></th><td>${number(row.types)} (${percent(100*row.types/size)})</td><td>${percent(100*row.tokens/total)}</td><td>≥ ${number(row.frequency)}</td></tr>`).join('');
    const top=Math.ceil(size/5), tokens=population.counts.slice(0,top).reduce((a,b)=>a+b,0);
    $('distribution-pareto').textContent=`Concentração observada: as primeiras ${number(top)} entradas (aproximadamente 20% dos tipos) somam ${decimal(100*tokens/total)}% das ocorrências, não necessariamente 80%. Esse ponto pode atravessar um empate; as consultas de cobertura abaixo, ao contrário, sempre incluem o empate inteiro.`;
    drawZipf(population);
  }
  function filter(low,high,label) {document.dispatchEvent(new CustomEvent('latinelege:frequency-filter',{detail:{kind:kind(),low,high,label}}));}
  $('distribution-classes').addEventListener('click',event=>{
    const button=event.target.closest('[data-band]');if(!button||!data) return;
    const row=vocabulary.analysis(data,kind()).classes[Number(button.dataset.band)];
    filter(row.low,row.high,`Faixa ${Number(button.dataset.band)+1} · ${vocabulary.names[kind()]}`);
  });
  $('distribution-coverage').addEventListener('click',event=>{
    const button=event.target.closest('[data-coverage]');if(!button||!data) return;
    const population=vocabulary.analysis(data,kind()),row=population.coverage[Number(button.dataset.coverage)];
    filter(row.frequency,population.counts[0],`Núcleo de pelo menos ${row.target}% do texto · empates completos`);
  });
  $('distribution-kind').addEventListener('change',render);
  document.addEventListener('latinelege:indexes-ready',event=>{data=event.detail;render();});
  if(window.LatineLegeIndexes) {data=window.LatineLegeIndexes;render();}
})();
