'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const boot = JSON.parse($('bootstrap').textContent);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const integerFormat = new Intl.NumberFormat('pt-BR');
  const number = value => integerFormat.format(value);
  const quantity = (count, singular, plural) => `${number(count)} ${count === 1 ? singular : plural}`;
  const decimal = (value, digits = 1) => new Intl.NumberFormat('pt-BR', {minimumFractionDigits: digits, maximumFractionDigits: digits}).format(value);
  const normalized = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/æ/g, 'ae').replace(/œ/g, 'oe');
  const exact = text => text.match(/[\p{L}\p{M}]+/u)?.[0];
  const status = group => group.status === 'proposed' ? 'Família editorial proposta · revisão contextual pendente' : 'Apenas variantes gráficas · flexões ainda não agrupadas';
  const vocabulary = window.LatineLegeVocabulary;
  let loading, data, ids, exactRows, lowerRows, groupRows, exactRanks, lowerRanks, groupRanks;
  // Ranking denso: cada frequência distinta ocupa uma posição, sem saltos.
  function denseRanks(rows) {
    return new Map([...new Set(rows.map(row => row.positions.length))].sort((a,b) => b-a).map((count,index) => [count,index+1]));
  }
  function frequencyRank(count, ranks, kind) {
    return `<br><span class="frequency-rank" data-ranking="${kind}">Ranking de frequência: <strong>${number(ranks.get(count))}/${number(ranks.size)}</strong></span>`;
  }
  function load(recovering = false) {
    if (!loading) loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const source = boot.indexes?.src || 'assets/indices-data.js?v=2';
      script.src = recovering ? source + (source.includes('?') ? '&' : '?') + 'retry=' + Date.now() : source;
      script.onload = () => {
        data = window.LatineLegeIndexes;
        if (!data || data.schema_version !== 2) {
          script.remove(); loading = null;
          // Uma única recuperação automática; arquivos offline realmente incompatíveis continuam explícitos.
          if (!recovering) { load(true).then(resolve,reject); return; }
          reject(new Error('Não foi possível atualizar os índices. Reabra a página com recarga completa; no projeto baixado, copie todos os assets da mesma versão.')); return;
        }
        ids = new Map(data.forms.map((row, i) => [row[0], i + 1]));
        exactRows = vocabulary.rows(data,'exact');
        lowerRows = vocabulary.rows(data,'lowercase');
        groupRows = vocabulary.rows(data,'group');
        exactRanks = denseRanks(exactRows);
        lowerRanks = denseRanks(lowerRows);
        groupRanks = denseRanks(groupRows);
        document.dispatchEvent(new CustomEvent('latinelege:indexes-ready', {detail:data}));
        resolve(data);
      };
      script.onerror = () => { script.remove(); loading = null; reject(new Error('Não foi possível carregar os índices locais. Confira se a pasta assets foi copiada junto com a página e tente novamente.')); };
      document.head.append(script);
    });
    return loading;
  }
  // Todas as buscas usam limites superiores: a próxima ocorrência é estritamente posterior.
  function upperBound(array, value, key = v => v) {
    let left = 0, right = array.length;
    while (left < right) { const middle = (left + right) >>> 1; if (key(array[middle]) <= value) left = middle + 1; else right = middle; }
    return left;
  }
  function location(position) { return vocabulary.reference(data,boot.catalog,position); }
  function link(position, label) {
    if (position === undefined) return '<span>Nenhuma ocorrência posterior na Bíblia.</span>';
    const ref = location(position);
    return `<a href="${esc(ref.href)}">${esc(label || ref.label)}</a>`;
  }
  function nextLink(positions, position) { return link(positions[upperBound(positions, position)]); }
  function info(position, text) {
    const id = ids.get(exact(text));
    if (!id || !data.forms[id-1][2].includes(position)) return '<p>Palavra não encontrada nesta posição. Recarregue os arquivos do leitor e dos índices juntos.</p>';
    const [word, gid, positions] = data.forms[id-1];
    const group = data.groups[gid-1], lid = data.lowercase_ids[id-1], lower = lowerRows[lid-1];
    return `<h3 lang="la">${esc(word)}</h3><dl class="index-facts"><dt>Formas · sem distinção de caixa</dt><dd><strong>#${lid}</strong> · <span lang="la">${esc(lower.label)}</span> · ${quantity(lower.positions.length, 'ocorrência', 'ocorrências')}${frequencyRank(lower.positions.length, lowerRanks, 'lowercase')}</dd><dt>Próxima ocorrência da forma</dt><dd>${nextLink(lower.positions, position)}</dd><dt>Agrupamento lexical provisório · ${esc(group.label)}</dt><dd><strong>#${gid}</strong> · ${quantity(group.positions.length, 'ocorrência', 'ocorrências')} no grupo · ${quantity(group.forms.length, 'grafia', 'grafias')}${frequencyRank(group.positions.length, groupRanks, 'group')}</dd><dt>Próxima ocorrência do grupo</dt><dd>${nextLink(group.positions, position)}</dd></dl><small>Ranking denso: empates compartilham posição; o total conta frequências distintas, não palavras.</small><p class="muted">${esc(status(group))}. Não é uma raiz histórica certificada.</p><details><summary>Primeiras aparições e grafias de origem</summary><p>Forma sem distinção de caixa: ${link(lower.positions[0])}.</p><p lang="la">${lower.forms.map(fid=>esc(data.forms[fid-1][0])).join(' · ')}</p><p>Só minúsculas; acentos, ligaturas e sequência Unicode são preservados. Primeira ocorrência do agrupamento: ${link(group.positions[0])}.</p><p lang="la">${group.forms.map(fid=>esc(data.forms[fid-1][0])).join(' · ')}</p></details><details class="exact-word-details"><summary>Avançado · grafia exata desta ocorrência</summary><dl class="index-facts"><dt>Grafia exata · ${esc(word)}</dt><dd><strong>#${id}</strong> · ${quantity(positions.length, 'ocorrência', 'ocorrências')}${frequencyRank(positions.length, exactRanks, 'exact')}</dd><dt>Próxima grafia exatamente igual</dt><dd>${nextLink(positions, position)}</dd><dt>Primeira aparição desta grafia</dt><dd>${link(positions[0])}</dd></dl><p class="muted">Contagem documental sensível à caixa; não é outro lema nem vocabulário adicional.</p></details>`;
  }

  const popup = $('word-index-popup');
  let anchor = null, popupTicket = 0, closeTimer, suppressed = null;
  function closePopup() {
    popupTicket++;
    popup.hidden = true;
    if (anchor) {
      anchor.removeAttribute('aria-describedby');
      if (!anchor.hasAttribute('data-tree')) anchor.removeAttribute('aria-keyshortcuts');
    }
    anchor = null;
  }
  function placePopup() {
    if (!anchor?.isConnected) { closePopup(); return; }
    const rect = anchor.getBoundingClientRect();
    const below = innerHeight - rect.bottom - 20, above = rect.top - 20;
    const showBelow = below >= above;
    popup.style.maxHeight = `${Math.max(100, Math.min(innerHeight - 24, showBelow ? below : above))}px`;
    const height = popup.offsetHeight, width = popup.offsetWidth;
    const top = showBelow ? rect.bottom + 8 : Math.max(12, rect.top - height - 8);
    popup.style.top = `${top}px`;
    popup.style.left = `${Math.max(12, Math.min(rect.left, innerWidth - width - 12))}px`;
  }
  async function showPopup(button,explicit = false) {
    if (button === suppressed || (button.hasAttribute('data-tree') && !explicit)) return;
    clearTimeout(closeTimer);
    if (anchor === button && !popup.hidden) return;
    closePopup(); anchor = button;
    const ticket = ++popupTicket;
    popup.innerHTML = '<p>Carregando índices locais…</p>';
    popup.hidden = false; placePopup();
    try {
      await load();
      if (ticket !== popupTicket) return;
      if (!button.isConnected) { closePopup(); return; }
      popup.innerHTML = '<button class="secondary popup-close" aria-label="Fechar informações da palavra">Fechar</button>' + info(Number(button.dataset.position), button.textContent) + '<small>F2 entra na caixa · Esc fecha. Em telas de toque, toque na palavra para consultar no painel.</small>';
      button.setAttribute('aria-describedby','word-index-popup');
      button.setAttribute('aria-keyshortcuts','F2');
      placePopup();
    } catch (error) { if (ticket === popupTicket) { popup.textContent = error.message; placePopup(); } }
  }
  function scheduleClose() { clearTimeout(closeTimer); closeTimer = setTimeout(() => { if (!popup.matches(':hover') && !popup.contains(document.activeElement) && !anchor?.matches(':hover') && document.activeElement !== anchor) closePopup(); }, 180); }
  document.addEventListener('pointerover', event => {
    const word = event.target.closest('.word[data-position]');
    if (word && event.pointerType !== 'touch' && !word.contains(event.relatedTarget)) { suppressed = null; showPopup(word); }
  });
  document.addEventListener('pointerout', event => { if (event.target.closest('.word[data-position]')) scheduleClose(); });
  document.addEventListener('focusin', event => { const word = event.target.closest('.word[data-position]'); if (word) showPopup(word); });
  document.addEventListener('focusout', event => { if (event.target.closest('.word[data-position]') || popup.contains(event.target)) { if (event.target === suppressed) suppressed = null; scheduleClose(); } });
  popup.addEventListener('pointerenter', () => clearTimeout(closeTimer));
  popup.addEventListener('pointerleave', scheduleClose);
  popup.addEventListener('toggle', placePopup, true);
  popup.addEventListener('click', event => { if (event.target.closest('.popup-close')) { const previous = anchor; suppressed = previous; closePopup(); previous?.focus(); } else if (event.target.closest('a')) closePopup(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !popup.hidden) { const previous = anchor; suppressed = previous; closePopup(); previous?.focus(); }
    if (event.key === 'F2' && !popup.hidden && anchor === document.activeElement) { event.preventDefault(); popup.focus(); }
    else if (event.key === 'F2' && document.activeElement?.matches('.word[data-tree]')) {
      event.preventDefault(); suppressed = null; showPopup(document.activeElement,true);
    }
  });
  document.addEventListener('latinelege:render', closePopup);
  window.addEventListener('resize', closePopup);
  document.addEventListener('scroll', event => {
    if (popup.contains(event.target)) return;
    if (anchor?.isConnected && document.activeElement === anchor) placePopup();
    else closePopup();
  }, true);
  let panelTicket = 0;
  document.addEventListener('latinelege:word', async event => {
    closePopup();
    const ticket = ++panelTicket, panel = $('word-index-info'), text = $('word-heading').textContent;
    try { await load(); if (ticket === panelTicket && panel.isConnected) panel.innerHTML = info(event.detail, text); }
    catch (error) { if (ticket === panelTicket && panel.isConnected) panel.textContent = error.message; }
  });

  let page = 0, statsTicket = 0, meanPage = 0, meanRows, frequencyRange = null;
  function renderMeanMembers() {
    if (!meanRows) return;
    const query = normalized($('mean-search').value.trim());
    const rows = meanRows.filter(row => normalized(row.label).includes(query));
    meanPage = Math.max(0, Math.min(meanPage, Math.max(0, Math.ceil(rows.length/40)-1)));
    $('mean-rows').innerHTML = rows.slice(meanPage*40,(meanPage+1)*40).map(row => `<tr><td lang="la">${esc(row.label)}</td><td>${number(row.positions.length)}</td><td>${link(row.positions[0])}</td></tr>`).join('') || '<tr><td colspan="3">Nenhuma forma acima da média nesta busca.</td></tr>';
    $('mean-results').textContent = rows.length ? `${number(meanPage*40+1)}–${number(Math.min((meanPage+1)*40,rows.length))} de ${number(rows.length)} formas acima da média${query ? ' nesta busca' : ''}.` : 'Nenhuma forma acima da média nesta busca.';
    $('mean-previous').disabled = meanPage === 0;
    $('mean-next').disabled = (meanPage+1)*40 >= rows.length;
  }
  function renderMean() {
    const s = data.summary, types = s.lowercase_types, average = s.tokens/types;
    // Compara inteiros por multiplicação: nunca usa a média arredondada da interface.
    meanRows = lowerRows.filter(row => row.positions.length*types > s.tokens).sort((a,b) => b.positions.length-a.positions.length || a.id-b.id);
    const below = lowerRows.filter(row => row.positions.length*types < s.tokens).length;
    const equal = types-meanRows.length-below;
    $('mean-equation').innerHTML = `<strong>${number(s.tokens)} ÷ ${number(types)} ≈ ${decimal(average,5)}</strong> ocorrências por forma distinta, sem distinção de caixa.`;
    const comparisons = [['Acima da média',meanRows.length],['Abaixo da média',below]];
    if (equal) comparisons.push(['Exatamente na média',equal]);
    $('mean-comparison').innerHTML = comparisons.map(([label,count]) => `<div class="statistic"><span>${esc(label)}</span><strong>${number(count)} formas</strong><span>${decimal(100*count/types,2)}% das formas distintas</span></div>`).join('');
    $('mean-rounded').textContent = number(Math.round(average));
    $('mean-boundary').textContent = `Como as contagens são inteiras, acima da média significa ${number(Math.floor(average)+1)} ou mais ocorrências; abaixo, ${number(Math.ceil(average)-1)} ou menos.${equal ? '' : ' Nenhuma forma tem contagem exatamente igual à média.'} A comparação usa a média não arredondada de toda a Bíblia e não muda com buscas ou filtros.`;
    $('mean-members-title').textContent = `Consultar as ${number(meanRows.length)} formas acima da média`;
    $('mean-list-note').textContent = meanRows.length > 40 ? `São ${number(meanRows.length)} formas: não é uma lista curta. Para não sobrecarregar a página, a lista completa fica disponível em páginas de 40, com busca e links para a primeira aparição.` : 'A lista abaixo mostra todas as formas acima da média, com suas contagens e links para a primeira aparição.';
    $('mean-members-details').open = meanRows.length <= 40;
    renderMeanMembers();
    $('mean-content').hidden = false;
  }
  function renderSummary() {
    const s = data.summary;
    const population = vocabulary.analysis(data,'lowercase');
    const cards = [
      ['Palavras no corpus', number(s.tokens)], ['Formas · sem distinção de caixa', number(s.lowercase_types)],
      ['Agrupamentos lexicais provisórios', number(s.group_types)],
      ['Livros / capítulos / versículos', `${s.books} / ${number(s.chapters)} / ${number(s.verses)}`],
      ['Formas que aparecem uma só vez', `${number(s.lowercase_hapax)} (${decimal(100*s.lowercase_hapax/s.lowercase_types)}% das formas)`],
      ['Grupos que aparecem uma só vez', number(s.group_hapax)],
      ['Média de palavras por versículo', decimal(s.tokens/s.verses, 2)],
      ['Riqueza gráfica · tipos / ocorrências', `${decimal(100*s.lowercase_types/s.tokens, 2)}%`],
      ['Participação das 10 formas mais frequentes', `${decimal(100*population.counts.slice(0,10).reduce((sum,count)=>sum+count,0)/s.tokens, 2)}% das ocorrências`],
      ['Famílias editoriais propostas', `${s.proposed_families} · ${number(s.proposed_tokens)} ocorrências (${decimal(100*s.proposed_tokens/s.tokens)}%)`],
      ['Grupos apenas gráficos · análise lexical pendente', number(s.pending_groups)],
    ];
    $('statistics-summary').innerHTML = cards.map(([label,value])=>`<div class="statistic"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('');
    $('statistics-exact-summary').innerHTML = [['Grafias exatas · sensíveis à caixa',s.exact_types],['Grafias exatas de ocorrência única',s.exact_hapax],['Formas com normalização adicional · não lemas',s.normalized_types]].map(([label,count])=>`<div class="statistic"><span>${esc(label)}</span><strong>${number(count)}</strong></div>`).join('');
    renderMean();
    $('statistics-books').innerHTML = data.books.map((book,i)=>`<tr><th scope="row">${esc(boot.catalog[i].title)}</th><td>${number(book.tokens)}</td><td>${number(book.lowercase_types)}</td><td>${number(book.group_types)}</td><td data-exact-column${$('exact-analysis').checked ? '' : ' hidden'}>${number(book.exact_types)}</td></tr>`).join('');
  }
  async function renderStats() {
    const ticket = ++statsTicket;
    $('statistics-status').textContent = 'Carregando índices locais…'; $('statistics-retry').hidden = true;
    try {
      await load(); if (ticket !== statsTicket) return;
      if (!$('statistics-summary').children.length) renderSummary();
      $('statistics-status').textContent = 'Cobertura: toda a Bíblia. Formas sem distinção de caixa como consulta principal; agrupamento lexical parcial e provisório. Grafias exatas disponíveis na opção avançada. Não é um inventário certificado de lemas, sentidos ou conceitos.';
      const kind = $('index-kind').value, grouped = kind === 'group';
      $('index-status').disabled = !grouped;
      if (!grouped) $('index-status').value = 'all';
      const query = normalized($('index-search').value.trim());
      const numeric = /^#\d+$/.test(query) ? Number(query.slice(1)) : null;
      const filter = $('index-status').value;
      const population = vocabulary.analysis(data,kind), frequency = $('index-frequency').value;
      $('index-frequency-note').textContent = frequency === 'range' && frequencyRange ? `Filtro: ${frequencyRange.label}. ${number(frequencyRange.low)}–${number(frequencyRange.high)} ocorrências por entrada. Os totais e rankings globais não mudam.` : frequency === 'all' ? '' : `Filtro de frequência: ${$('index-frequency').selectedOptions[0].textContent}. Média global deste índice: ${decimal(population.mean,5)}.`;
      let rows = vocabulary.rows(data,kind).filter(row => (filter === 'all' || row.status === filter) && (numeric !== null ? row.id === numeric : normalized(row.label).includes(query) || (grouped && row.forms.some(fid=>normalized(data.forms[fid-1][0]).includes(query)))));
      rows = rows.filter(row => {
        const count = row.positions.length;
        return frequency === 'above' ? count*population.types>population.total : frequency === 'below' ? count*population.types<population.total : frequency === 'hapax' ? count===1 : frequency === 'range' && frequencyRange ? count>=frequencyRange.low && count<=frequencyRange.high : true;
      });
      if ($('index-sort').value === 'count') rows = [...rows].sort((a,b)=>b.positions.length-a.positions.length || a.id-b.id);
      page = Math.max(0, Math.min(page, Math.max(0, Math.ceil(rows.length/40)-1)));
      $('index-caption').textContent = vocabulary.names[kind];
      $('index-word-heading').textContent = grouped ? 'Grupo provisório' : kind === 'lowercase' ? 'Forma' : 'Grafia exata';
      $('index-rows').innerHTML = rows.slice(page*40,(page+1)*40).map(row=>`<tr><td>#${row.id}</td><td lang="la">${esc(row.label)}</td><td>${number(row.positions.length)}</td><td>${link(row.positions[0])}</td><td>${number(vocabulary.bookCount(data,row.positions))} / ${data.books.length}</td><td>${kind === 'exact' ? `Forma #${data.lowercase_ids[row.id-1]} · agrupamento #${row.gid}` : `<details><summary>${quantity(row.forms.length, 'grafia de origem', 'grafias de origem')}</summary><span lang="la">${row.forms.map(fid=>esc(data.forms[fid-1][0])).join(' · ')}</span></details>${grouped ? esc(status(row)) : 'Apenas conversão para minúsculas.'}`}</td></tr>`).join('') || '<tr><td colspan="6">Nenhuma entrada nesta busca.</td></tr>';
      $('index-results').textContent = rows.length ? `${number(page*40+1)}–${number(Math.min((page+1)*40,rows.length))} de ${number(rows.length)} entradas. Números dos índices não são posições no ranking de frequência.` : 'Nenhuma entrada.';
      $('index-previous').disabled = page === 0; $('index-next').disabled = (page+1)*40 >= rows.length;
    } catch (error) { $('statistics-status').textContent = error.message; $('statistics-retry').hidden = false; }
  }
  for (const id of ['index-kind','index-sort','index-status','index-frequency']) $(id).addEventListener('change',()=>{
    if (id === 'index-kind' && $('index-frequency').value === 'range') { $('index-frequency').value='all'; frequencyRange=null; }
    page=0;renderStats();
  });
  document.addEventListener('latinelege:frequency-filter',event=>{
    const {kind,low,high,label} = event.detail;
    if (kind === 'exact' && !$('exact-analysis').checked) return;
    if (!Object.hasOwn(vocabulary.names,kind) || !Number.isFinite(low) || !Number.isFinite(high) || low<1 || high<low) return;
    frequencyRange={low,high,label}; page=0;
    $('index-kind').value=kind; $('index-sort').value='count'; $('index-status').value='all';
    $('index-search').value=''; $('index-frequency').value='range';
    renderStats().then(()=>{ $('index-consult-title').scrollIntoView({block:'start'}); $('index-consult-title').focus({preventScroll:true}); });
  });
  $('exact-analysis').addEventListener('change',()=>{
    const enabled = $('exact-analysis').checked;
    for (const id of ['index-kind','distribution-kind','ranking-kind']) {
      const select = $(id), option = select.querySelector('option[value="exact"]');
      option.hidden = !enabled; option.disabled = !enabled;
      if (!enabled && select.value === 'exact') {
        select.value = 'lowercase';
        select.dispatchEvent(new Event('change'));
      }
    }
    $('statistics-exact-summary').hidden = !enabled;
    document.querySelectorAll('[data-exact-column]').forEach(cell=>{cell.hidden=!enabled;});
  });
  $('index-search').addEventListener('input',()=>{page=0;renderStats();});
  $('index-previous').addEventListener('click',()=>{page--;renderStats();});
  $('index-next').addEventListener('click',()=>{page++;renderStats();});
  $('mean-search').addEventListener('input',()=>{meanPage=0;renderMeanMembers();});
  $('mean-previous').addEventListener('click',()=>{meanPage--;renderMeanMembers();});
  $('mean-next').addEventListener('click',()=>{meanPage++;renderMeanMembers();});
  $('statistics-retry').addEventListener('click',renderStats);
  document.addEventListener('latinelege:view', event=>{closePopup(); if(event.detail==='statistics') renderStats();});
})();
