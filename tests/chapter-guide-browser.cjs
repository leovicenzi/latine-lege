const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const url = pathToFileURL(path.join(root,'index.html')).href;
const corpus = fs.readFileSync(path.join(root,'corpus/vulgate/Genesis.txt'),'utf8')
  .split('\n').slice(0,31).map(line=>line.split('\t')[2]);

async function exercise(browser,width) {
  const page = await browser.newPage({offline:true,viewport:{width,height:width<400?812:900},hasTouch:width<400,reducedMotion:'reduce'});
  page.setDefaultTimeout(6000);
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(r.url()));
  await page.goto(url);
  await page.waitForSelector('#view-reader[data-guide]');
  assert.equal(await page.locator('#book-select option').count(),73);
  assert.deepEqual(await page.locator('.verse-words').allTextContents(),corpus);
  assert.equal(await page.isVisible('#previous-verse'),false);
  assert.equal(await page.isVisible('#next-verse'),false);
  const surfaces = corpus.map(verse=>verse.split(/\s+/));
  assert.deepEqual(await page.locator('#reader-text .verse-words').evaluateAll(verses=>verses.map(verse=>
    Array.from(verse.querySelectorAll('.word[data-tree]'),word=>word.textContent))),surfaces);
  assert.deepEqual(await page.locator('#word-trees').evaluate(template=>Array.from(template.content.children,verse=>
    Array.from(verse.children,card=>card.querySelector('figcaption i')?.textContent))),surfaces);
  assert.ok(await page.locator('#word-trees').evaluate(template=>[...template.content.querySelectorAll('figure')].every(card=>
    card.querySelector('.etym-topic a') && !card.querySelector('.etym-topic[open]'))),'cada ocorrência oferece aprofundamento opcional');
  const particles = await page.locator('#word-trees').evaluate(template=>Array.from(template.content.children,verse=>
    Array.from(verse.children,card=>{
      const local = card.querySelector('.etym-focus[data-read-with]');
      return local && [local.dataset.contrast,local.querySelector('strong').textContent,local.querySelector('span').textContent];
    })));
  for (const [key,count] of [['et',79],['in',16]]) {
    const local = particles.flat().filter(row=>row?.[0]===key);
    assert.equal(local.length,count);
    assert.equal(new Set(local.map(row=>row[2])).size,count,'cada ocorrência recebe sua própria leitura');
    for (const [v,verse] of surfaces.entries()) {
      const captions = verse.flatMap((surface,i)=>surface.toLowerCase()===key ? [particles[v][i][1]] : []);
      assert.equal(captions.length,new Set(captions).size,'comparações distintas dentro de cada versículo');
    }
  }
  const focused = await page.locator('#word-trees').evaluate(template=>[...template.content.querySelectorAll('figure')]
    .map(card=>[card.querySelector('.etym-trunk p').textContent,card.querySelector('.etym-focus span')?.textContent]));
  assert.ok(focused.every(([,text])=>text?.trim()),'cada posição de Gn 1 tem leitura local');
  for (const [trunk,count] of [['sum · esse',29],['faciō · facere',22],['quī · quae · quod',11],
    ['suus · sua · suum',11],['iūxtā · juxta',3],['secundum · preposição',3],
    ['super',9],['ut',6],['aiō',3]]) {
    const readings = focused.filter(([name])=>name===trunk).map(([,text])=>text);
    assert.equal(readings.length,count);
    assert.ok(readings.every(Boolean));
    assert.equal(new Set(readings).size,count);
  }
  assert.equal(await page.locator('#show-trees').isChecked(),false);
  await page.check('#show-trees');
  const marked = page.locator('#verse-8 .word[data-token="4"]');
  assert.equal(await marked.evaluate(el=>getComputedStyle(el).textDecorationStyle),'dotted');
  assert.equal(await page.locator('#verse-31 .word').last().evaluate(el=>getComputedStyle(el).textDecorationStyle),'dotted');
  await page.uncheck('#show-trees');
  for (const [i,trunk] of [[5,'faciō · facere'],[6,'sum · esse'],[7,'vesper'],[9,'māne']]) {
    await page.locator(`#verse-8 [data-token="${i}"]`).evaluate(el=>{ el.scrollIntoView({block:'center'}); el.click(); });
    assert.equal(await page.locator('#word-tree .etym-trunk p').textContent(),trunk);
    await page.keyboard.press('Escape');
  }
  for (const [v,explanation] of [[1,/acusativo singular/],[3,/perfeito passivo/],[8,/recebe o nome/],[9,/O et junta duas ordens/],[31,/mais-que-perfeito/]]) {
    const button = page.locator(`#verse-${v} .verse-number`);
    assert.equal(await button.getAttribute('aria-expanded'),'false');
    await button.scrollIntoViewIfNeeded();
    await button.focus();
    await page.keyboard.press('Enter');
    const help = page.locator(`#verse-${v} #inline-guide`);
    assert.match(await help.locator('.sentence-guide').innerText(),explanation);
    assert.ok((await help.locator('.translation').textContent()).length>20);
    assert.equal(await button.getAttribute('aria-expanded'),'true');
    assert.equal(new URL(page.url()).hash,`#Genesis/1/${v}`);
    assert.equal(await page.isVisible('#biblioteca-link'),v<=3);
    await page.keyboard.press('Escape');
    assert.equal(await help.count(),0);
    assert.equal(await button.evaluate(el=>document.activeElement===el),true);
  }
  await page.evaluate(()=>window.scrollTo(0,0));
  for (const [v,i,surface,via,term] of [[5,0,'Appellavítque','appellitāre|apelidar','apelido'],[6,6,'médio','mediānus','moyen']]) {
    const word = page.locator(`#verse-${v} [data-token="${i}"]`);
    assert.equal(await word.textContent(),surface);
    if(width<400) await word.tap(); else await word.click();
    assert.equal(await page.locator(`#word-tree li[data-path="${via}"]`).filter({hasText:term}).count(),1);
    assert.equal(new URL(page.url()).hash,`#Genesis/1/${v}/${i+1}`);
    if(width<400) await page.locator('#tree-close').tap();
    else {
      // Keep the pointer off unrelated words as the next scroll moves them past it.
      await page.mouse.move(1,1);
      await page.keyboard.press('Escape');
    }
    assert.equal(await page.isVisible('#tree-overlay'),false);
  }
  const inanis = page.locator('#verse-2 [data-token="3"]');
  // Avoid measuring the browser scroll needed to escape the sticky navigation bar.
  await inanis.evaluate(el=>el.scrollIntoView({block:'center'}));
  const before = await inanis.boundingBox();
  await inanis.click();
  assert.equal(await page.isVisible('#tree-overlay'),true);
  assert.deepEqual(await inanis.boundingBox(),before);
  assert.equal(new URL(page.url()).hash,'#Genesis/1/2/4');
  assert.deepEqual(await page.locator('#tree-paint .tree-intermediary').allTextContents(),['inānīre','inānītiō','exinānīre','inānitās']);
  assert.ok(await inanis.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
  assert.equal(requests.some(r=>r.includes('indices-data.js')),false);
  await inanis.focus();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.querySelector('strong')?.textContent),'inane');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('.tree-intermediary.traced').count(),0);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  assert.equal(await page.locator('.tree-detail strong').textContent(),'inānis → inānīre → inānītiō → inanição');
  assert.equal(await page.locator('.tree-intermediary.traced').count(),2);
  assert.equal(await page.locator('.tree-leaf[aria-pressed=true]').count(),1);
  assert.deepEqual(await inanis.boundingBox(),before);
  await page.click('#tree-help');
  assert.match(await page.locator('#word-content .word-gloss').textContent(),/forma/);
  await page.click('[data-mark-word]');
  await page.click('#tab-review');
  assert.match(await page.locator('#review-card').textContent(),/inánis/);
  await page.click('#tab-reader');
  await page.selectOption('#chapter-select','2');
  await page.waitForFunction(()=>document.querySelector('#chapter-title').textContent==='Gênesis · 2');
  assert.equal(await page.isVisible('#tree-overlay'),false);
  assert.equal(await page.locator('#reader-text .word[data-tree]').count(),0);
  assert.equal(await page.isVisible('#biblioteca-link'),false);
  await page.selectOption('#book-select','Exodus');
  await page.waitForFunction(()=>document.querySelector('#chapter-title').textContent==='Êxodo · 1');
  assert.equal(await page.isVisible('#previous-verse'),true);
  await page.goto(url+'#Genesis/1/31/16');
  await page.waitForFunction(()=>document.activeElement?.dataset.token==='15');
  assert.equal(await page.locator('#verse-31 .verse-words').textContent(),corpus[30]);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  assert.ok(requests.every(r=>r.startsWith('file:')));
  await page.close();
}
async function compareReadings(browser,width) {
  const page = await browser.newPage({offline:true,viewport:{width,height:width===320?680:812},reducedMotion:'reduce',hasTouch:true});
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  async function open(verse,word,offset=0) {
    const trigger = page.locator(`#verse-${verse} [data-token="${word-1}"]`);
    await trigger.evaluate((el,dy)=>{
      el.scrollIntoView({block:'center'});
      if (dy) window.scrollBy(0,-dy);
    },offset);
    const before = await trigger.boundingBox();
    await trigger.tap();
    assert.deepEqual(await trigger.boundingBox(),before);
    return page.locator('.tree-detail').innerText();
  }
  assert.match(await open(3,3),/Ordem · Fiat lux/);
  assert.deepEqual(await page.locator('.read-together').allTextContents(),['lux.']);
  assert.deepEqual(await page.locator('#word-tree .etym-canopy strong').allTextContents(),['fiat','fiat','fiat','fiat','fi']);
  assert.equal(await page.locator('#word-tree .etym-side strong').textContent(),'be');
  assert.equal(await page.locator('#tree-paint .cognate').count(),1);
  await page.locator('.tree-leaf:has([lang=en])').tap();
  assert.match(await page.locator('.tree-detail').innerText(),/inglês · empréstimo · ordem ou decreto/);
  await page.tap('#tree-help');
  assert.equal(await page.locator('.read-together').count(),0);
  const panel = page.locator('#word-content');
  const italian = panel.locator('.etym-topic').filter({hasText:'Italiano:'});
  await italian.locator('summary').tap();
  assert.match(await italian.innerText(),/in un fiat/);
  assert.equal(await italian.locator('a[target=_blank][rel=noopener]').count(),1);
  assert.equal(await panel.locator('[data-compare-word]').count(),1,'Dixítque is not the comparison for Fiat');
  await panel.locator('[data-compare-word]').filter({hasText:'Realização'}).tap();
  assert.equal(new URL(page.url()).hash,'#Genesis/1/3/6');
  assert.equal(await page.locator('#word-heading').textContent(),'facta');
  assert.match(await panel.locator('.etym-focus').innerText(),/Realização/);
  assert.equal(await panel.locator('.etym-topic[open]').count(),0);
  const doublets = panel.locator('.etym-topic').filter({hasText:'Feita, um feito'});
  await doublets.locator('summary').tap();
  assert.match(await doublets.innerText(),/via culta/);
  await panel.locator('[data-compare-word]').filter({hasText:'Ordem'}).tap();
  assert.equal(new URL(page.url()).hash,'#Genesis/1/3/3');
  if (width<400) await page.tap('#toggle-support');
  assert.match(await open(3,6),/facta est lux/);
  assert.equal(await page.locator('#tree-overlay.docked').count(),0,'the centered facta tree fits above the support panel');
  assert.deepEqual(await page.locator('.read-together').allTextContents(),['est','lux.']);
  await page.locator('.tree-leaf').filter({hasText:'feito'}).tap();
  assert.match(await page.locator('.tree-detail').innerText(),/factum → feito · galego-português → feito/);
  await page.keyboard.press('Escape');
  assert.match(await open(3,7),/auxiliar/);
  await page.keyboard.press('Escape');
  assert.match(await open(14,4),/plural luminária/);
  await page.keyboard.press('Escape');
  assert.match(await open(30,17),/não o auxiliar/);
  await page.keyboard.press('Escape');
  for (const [v,i,reading] of [[4,5,/que era boa/],[26,23,/que se move/],
      [7,7,/debaixo/],[7,13,/acima/],[7,12,/ab his/],
      [11,9,/acusativo/],[11,19,/nominativo/],[12,18,/outro nome/],
      [14,11,/singular/],[14,21,/plural/],[14,5,/sujeito neutro plural/],[16,4,/objeto/],
      [16,7,/maius/],[16,13,/não precisa ser pequeno/],[17,3,/stellas/],
      [18,4,/dativo/],[18,9,/acusativo/],[26,11,/ser humano/],
      [20,6,/zoologia moderna/],[21,3,/forma grega/],[22,12,/terceira pessoa/],[24,4,/singular/],
      [28,20,/ainda não decidiu/],[30,18,/sujeito de est/],[26,24,/move-se/],
      [8,12,/segundo dia/],[12,19,/preposição/],[9,15,/parte seca/],[10,4,/acusativo/],
      [11,2,/tempo de ait/],[11,11,/árvore viva/],[12,2,/produziu/],[12,17,/neutro/],
      [26,20,/dativo/],[27,10,/de quem/],[29,18,/plural|várias árvores/],
      [26,12,/dativo plural/],[28,17,/dativo ou ablativo/],[28,24,/Dativo ou ablativo/],
      [30,3,/dativo plural/],[30,23,/Gerúndio/],[31,8,/modifica bona/],[31,17,/Ordinal/]]) {
    assert.match(await open(v,i),reading);
    await page.keyboard.press('Escape');
  }
  for (const [verse,start,end,companions,reading] of [
    [9,4,14,['aquæ,','in','locum','unum:'],/singular e na voz ativa/],
    [9,14,4,['árida.'],/plural e na voz passiva/],
    [10,4,6,['vocávit','Terram,'],/objeto de appellávit/],
    [10,6,4,['aquárum','appellávit','Mária.'],/objeto de vocávit/],
    [10,2,8,['Deus','áridam','Terram,'],/ajuntamentos de águas/],
    [10,8,2,['Deus','congregationésque','aquárum','Mária.'],/A parte seca recebe/],
    [3,4,8,['Fiat'],/continua como sujeito/],
    [3,8,4,['facta','est'],/sujeito de Fiat/],
    [4,4,10,['vidit','Deus','bona:'],/separa a luz/],
    [4,10,4,['divísit','a','ténebris.'],/objeto de vidit/],
    [2,10,17,['ténebræ','erant','fáciem','abýssi:'],/Espírito de Deus/],
    [7,15,9,['his,','quæ','erant','firmaméntum.'],/debaixo do firmamento/],
    [20,11,13,['volátile','terram','sub','firmaménto','cæli.'],/duas referências/],
    [20,13,11,['firmaménto'],/no acusativo/],
    [16,8,14,['lumináre','majus,','præésset','diéi:'],/luzeiro menor/],
    [16,14,8,['lumináre','minus,','præésset','nocti:'],/luzeiro maior/],
    [30,10,16,['univérsis','movéntur'],/ablativo plural/],
    [30,16,10,['univérsis','in','est','ánima','vivens,'],/nominativo plural/],
    [21,16,22,['in','spécies'],/não significa que haja uma só ave/i],
    [24,10,19,['in','génere'],/acusativo feminino plural/],
    [25,8,17,['juxta','spécies'],/ablativo depois de in/],
    [2,3,9,['Terra','inánis','vácua,'],/plural erant acompanha/],
    [14,6,16,['firmaménto','cæli,'],/série no acusativo/],
    [29,17,25,['ligna','semetípsis','seméntem'],/indica sua função/],
    [30,12,15,['movéntur','terra,'],/Quibus retoma/],
    [18,4,9,['diéi','nocti,'],/objetos no acusativo/],
    [27,6,9,['ad','suam:'],/Dei esclarece/],
    [28,13,16,['eam,'],/deponente/],
    [29,5,24,['dedi','herbam'],/Dativo de interesse/],
    [30,26,17,['factum','ita.'],/Há vida/]
  ]) {
    await open(verse,start);
    assert.deepEqual(await page.locator('.read-together').allTextContents(),companions);
    await page.tap('#tree-help');
    await panel.locator('[data-compare-word]').tap();
    assert.equal(new URL(page.url()).hash,`#Genesis/1/${verse}/${end}`);
    assert.match(await panel.locator('.etym-focus').innerText(),reading);
    if (width<400) await page.tap('#toggle-support');
  }
  for (const [v,n,peers] of [
    [9,11,['Congregéntur','aquæ,','in','unum:']],[9,15,['appáreat']],
    [10,3,['vocávit','Terram,','appellávit','Mária.']],[10,5,['vocávit','áridam']],
    [10,7,['congregationésque']],[10,9,['congregationésque','aquárum','appellávit']],
    [1,2,['In']],[1,4,['creávit','cælum,','terram.']],[1,5,['creávit','et','terram.']],[1,7,['creávit','cælum,','et']],
    [2,1,['autem','erat','inánis','vácua,']],[2,6,['Terra','erat','inánis','et']],
    [2,11,['super','abýssi:']],[2,12,['super','fáciem']],[2,14,['Dei','ferebátur']],
    [2,15,['Spíritus','ferebátur']],[2,18,['ferebátur','super']],[3,2,['Dixítque','Fiat','lux.']],
    [4,3,['vidit','lucem','et','divísit','lucem']],[5,2,['Appellavítque','Diem,']],
    [6,8,['in','médio']],[6,11,['dívidat','ab','aquis.']],[6,13,['dívidat','aquas','ab']],
    [7,3,['fecit','firmaméntum,','divisítque','aquas,']],[7,6,['divisítque','quæ','erant','sub','firmaménto,']],
    [2,17,['Spíritus','Dei','ferebátur','aquas.']],[11,23,['Gérminet','terra','terram.']],
    [17,9,['in','firmaménto','cæli,','lucérent','terram,']],[22,13,['avésque','multiplicéntur','terram.']],
    [28,27,['repléte','terram,','quæ','movéntur','terram.']],[29,10,['herbam','afferéntem','semen','terram,']],
    [11,2,['Gérminet','terra']],[26,2,['Faciámus','Hóminem']],[28,5,['Benedixítque','illis','Deus,','Créscite']],
    [15,1,['lúceant','et','illúminent','terram.']],[17,7,['pósuit','eas','lucérent','super','terram,']],
    [29,22,['dedi','herbam','ligna','sint','vobis','in','escam:']],
    [30,20,['animántibus','vólucri','univérsis','hábeant','ad','vescéndum.']],
    [7,7,['aquas,','erant','sub','firmaménto,']],[7,13,['his,','erant','super','firmaméntum.']],
    [9,6,['aquæ,','sub','cælo','sunt,']],[11,18,['lignum','semen','sit']],
    [21,11,['ánimam','prodúxerant','aquæ']],[21,13,['quam','prodúxerant']],
    [26,23,['réptili,','movétur']],[28,25,['animántibus,','movéntur','super','terram.']],
    [29,15,['ligna','habent','seméntem']],[31,4,['Deus','cuncta','fécerat:']],
    [11,15,['genus','suum,']],[11,17,['juxta','genus']],[12,9,['genus','suum,']],
    [12,19,['spéciem','suam.']],[21,20,['genus','suum.']],[24,17,['spécies','suas.']],
    [25,6,['spécies','suas,']],[29,21,['seméntem','géneris']],
    [1,6,['cælum,','terram.']],[2,5,['inánis','vácua,']],
    [3,5,['Fiat','lux.','facta','est','lux.']],[14,9,['Fiant','luminária','dívidant']],
    [20,9,['Prodúcant','réptile','volátile']],[28,19,['píscibus','maris,','volatílibus','cæli,']]]) {
    await open(v,n);
    assert.deepEqual(await page.locator('.read-together').allTextContents(),peers);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.read-together').count(),0);
  }
  for (const [v,start,end,peers,text] of [
    [7,8,14,['aquas,','quæ','sub','firmaménto,'],/acima do firmamento/],
    [11,8,13,['herbam','semen,'],/acusativo singular neutro/],
    [12,13,7,['lignúmque','fructum,','habens','seméntem'],/prótulit/],
    [31,12,7,['factum'],/todas as coisas/]
  ]) {
    await open(v,start);
    assert.deepEqual(await page.locator('.read-together').allTextContents(),peers);
    await page.tap('#tree-help');
    const more = panel.locator('.word-reading details > summary');
    if (await more.count()) await more.tap();
    await panel.locator(`[data-compare-word="${end-1}"]`).tap();
    assert.equal(new URL(page.url()).hash,`#Genesis/1/${v}/${end}`);
    assert.match(await panel.locator('.etym-focus').innerText(),text);
    if (width<400) await page.tap('#toggle-support');
  }
  for (const [v,n] of [[5,7],[8,6],[13,2],[19,2],[23,2],[31,11]]) {
    for (const i of [n,n+1]) {
      assert.match(await open(v,i),/Passagem do dia/);
      assert.deepEqual(await page.locator('.read-together').allTextContents(),[i===n?'est':v===5?'factúmque':'factum']);
      await page.keyboard.press('Escape');
    }
  }
  // The three readings share a lemma, but not a case or a review card.
  for (const [start,end,role,gloss] of [[8,11,/acusativo plural/,'águas'],[11,13,/ablativo plural/,'águas.'],[13,8,/genitivo plural/,'(das) águas:']]) {
    await open(6,start);
    await page.tap('#tree-help');
    assert.equal(await panel.locator('[data-compare-word]').count(),2);
    await panel.locator(`[data-compare-word="${end-1}"]`).tap();
    assert.equal(new URL(page.url()).hash,`#Genesis/1/6/${end}`);
    assert.match(await panel.locator('.word-reading .etym-focus').innerText(),role);
    assert.equal(await panel.locator('.word-gloss').textContent(),gloss);
    assert.equal(await panel.locator('[data-mark-word]').getAttribute('data-mark-word'),String(end-1));
    if (width<400) await page.tap('#toggle-support');
  }
  for (const [v,n,question,answer,source] of [
    [9,4,'A mesma palavra junto ao poço',/donec ómnia pécora congregéntur/,'https://alatius.com/ls/index.php?met=up&ord=grex'],
    [9,11,'Que lugar ocupa um lieutenant?',/lugar-tenente/,'https://www.cnrtl.fr/etymologie/lieutenant'],
    [9,14,'Quem são os apparitóres',/Saul enviou agentes/,'https://alatius.com/ls/index.php?met=up&ord=apparitor'],
    [10,4,'E se o nome for uma mão?',/habébat manum áridam/,'https://alatius.com/ls/index.php?met=up&ord=aridus'],
    [10,6,'A congregação precisa ser de pessoas?',/congregátio taurórum/,'https://www.cnrtl.fr/etymologie/congr%C3%A9gation'],
    [2,6,'Lugar vago e resposta vaga',/vagus et prófugus eris/,'https://dicionario.priberam.org/vago'],
    [2,6,'Uma terra ou vários recipientes?',/vasa sua vácua/,'https://alatius.com/ls/index.php?met=up&ord=vacuus'],
    [2,11,'A frente de uma casa',/facciata/,'https://www.treccani.it/vocabolario/facciata/'],
    [2,12,'Por que o m não aparece',/\*abysmus/,'https://www.cnrtl.fr/etymologie/ab%C3%AEme'],
    [2,12,'Por que abissal',/abisso com -al/,'https://dicionario.priberam.org/abissal'],
    [28,5,'Um adágio é algo que se diz?',/De Vaan rejeita/,'https://en.wiktionary.org/wiki/adagium#Latin'],
    [26,2,'Por que não decidir pelo final -it?',/presente usado no lugar do perfeito/,'https://en.wiktionary.org/wiki/ait#Latin'],
    [29,22,'Do ut des: quem dá a quem?',/facio ut des/,'https://droitromain.univ-grenoble-alpes.fr/Corpus/d-19.htm#19.5.5'],
    [30,20,'Ut responde a',/Marta, assim que ouviu/,'https://dcc.dickinson.edu/grammar/latin/temporal-clauses'],
    [20,11,'Que verbo se esconde em superávit?',/‘sobrou’/,'https://dicionario.priberam.org/super%C3%A1vite'],
    [22,13,'O que sobra quando',/superáverat de fragméntis/,'https://alatius.com/ls/index.php?met=up&ord=supero'],
    [30,16,'O que quibus tem a ver com dinheiro?',/Thénardier/,'https://fr.wikisource.org/wiki/Les_Mis%C3%A9rables/Tome_2/Livre_3/02#147'],
    [11,18,'E o italiano conquibus?',/nummis/,'https://www.treccani.it/vocabolario/conquibus/'],
    [29,21,'Géneris sui já quer dizer',/não diz que as sementes são raras/,'https://dicionario.priberam.org/sui%20generis'],
    [2,9,'Eram em latim também é plural?',/hospes eram/,'https://en.wiktionary.org/wiki/eram#Latin'],
    [7,8,'Da essência de uma coisa à gasolina',/essence de pétrole/,'https://www.cnrtl.fr/etymologie/essence'],
    [11,13,'De ‘coisas a fazer’ a fazenda',/\*facenda/,'https://dicionario.priberam.org/fazenda']
  ]) {
    await open(v,n);
    await page.tap('#tree-help');
    const topic = panel.locator('.etym-topic').filter({has:page.locator('summary').filter({hasText:question})});
    await topic.locator('summary').tap();
    assert.match(await topic.innerText(),answer);
    assert.equal(await topic.locator(`a[href="${source}"][target=_blank][rel=noopener]`).count(),1);
    if (width<400) await page.tap('#toggle-support');
  }
  await open(1,1);
  await page.tap('#tree-help');
  const tax = panel.locator('.etym-topic').filter({hasText:'Como o que foi posto virou imposto?'});
  await tax.locator('summary').tap();
  assert.match(await tax.innerText(),/galego-português/);
  assert.equal(await tax.locator('a').filter({hasText:'Wiktionary · imposto'}).getAttribute('href'),
    'https://en.wiktionary.org/wiki/imposto#Portuguese');
  if (width<400) await page.tap('#toggle-support');
  assert.match(await open(28,7),/dois imperativos/);
  await page.tap('#tree-help');
  const comparisons = panel.locator('.word-reading details:has(.etym-compare)');
  assert.equal(await comparisons.locator('button').count(),6);
  assert.equal(await comparisons.locator('button').first().isVisible(),false);
  await comparisons.locator('summary').tap();
  await comparisons.locator('button').filter({hasText:'et univérsis animántibus'}).tap();
  assert.equal(new URL(page.url()).hash,'#Genesis/1/28/22');
  assert.match(await panel.locator('.etym-focus').innerText(),/não resolve o caso/);
  assert.equal(await comparisons.getAttribute('open'),null);
  const glyph = panel.locator('.etym-topic').filter({hasText:'Dá para enxergar et no sinal &?'});
  await glyph.locator('summary').tap();
  assert.match(await glyph.innerText(),/and per se and/);
  assert.equal(await glyph.locator('a').filter({hasText:'origem gráfica'}).getAttribute('href'),
    'https://en.wiktionary.org/wiki/%26#Glyph_origin');
  if (width<400) await page.tap('#toggle-support');
  for (const [verse,word,term,route] of [
    [9,4,'congregate','congregō → congregaten → congregate'],
    [9,11,'localizar','locus → locālis → local → localizar'],
    [9,11,'lieutenant','locus → lieu → lieutenant'],
    [9,14,'aparição','appāreō → appāritiō → aparição'],
    [9,15,'aridez','āridus → árido → aridez'],
    [10,4,'aridité','āridus → āriditās → aridité'],
    [10,6,'congregacionalismo','congregātiō → congregacional → congregacionalismo'],
    [2,6,'vacúolo','vacuus → vácuo → vacúolo'],
    [2,6,'evacuar','vacuus → vacuāre → ēvacuāre → evacuar'],
    [2,11,'fachada','faciēs → faccia → facciata (IT) → fachada (PT)'],
    [2,12,'abismar','abyssus → *abysmus → abismo → abismar'],
    [2,12,'abissal','abyssus → abisso → abissal'],
    [2,12,'abîme','abyssus → *abismus → abisme (fr. ant.) → abîme'],
    [26,2,'adagiário','aiō → ? adagium → adágio → adagiário'],
    [29,22,'do ut des','ut → dō ut dēs (lat.) → do ut des'],
    [30,20,'utique','ut → uti + -que → utique'],
    [30,16,'quibus','quī → quibus (lat.) → quibus'],
    [29,21,'sui generis','suus → suī generis (lat.) → sui generis'],
    [25,8,'son','suus → son (fr. ant.) → son (fr. médio) → son'],
    [11,17,'seu','suus → seu (g.-pt.) → seu'],
    [2,3,'essência','sum → essentia → essência'],
    [2,9,'essence','sum → essentia → essence'],
    [5,8,'futuro','sum → futūrus → futuro'],
    [2,7,'etcétera','et → et cētera → etcétera'],
    [14,18,'eccetera','et → et cētera → eccetera'],
    [6,6,'imposto','in → impōnere → impositus → imposto'],
    [29,25,'impôt','in → impōnere → impositum → impôt'],
    [2,16,'traslado','ferō → trānsferre → trānslātus → traslado'],
    [8,1,'advogado','vocō → advocāre → advocātus → advogado'],
    [10,9,'marisco','mare → mar (g.-pt.) → mar → marisco'],
    [11,5,'ervaçal','herba → erva → ervaçal'],
    [11,5,'herbário','herba → herbārius → herbārium → herbário'],
    [14,12,'diciassette','atque → decem ac septem → diciassette'],
    [18,4,'diciannove','atque → decem ac novem → diciannove'],
    [20,2,'etiamsī','etiam → etiam + sī → etiamsī'],
    [24,2,'tu quoque','quoque → tū quoque (lat.) → tu quoque'],
    [30,3,'inanimāns','animāns → in- + animāns → inanimāns'],
    [30,27,'itidem','ita → ita + -dem → itidem']
  ]) {
    await open(verse,word);
    await page.locator('.tree-leaf').filter({hasText:term}).tap();
    assert.equal(await page.locator('.tree-detail strong').textContent(),route);
    await page.keyboard.press('Escape');
  }
  await open(11,12);
  assert.deepEqual(await page.locator('.tree-leaf strong').evaluateAll(terms=>terms.map(t=>[t.lang,t.textContent])),[
    ['pt','pomífero'],['es','pomífero'],['fr','pomifère'],['it','pomifero'],['en','pomiferous']
  ]);
  for (const [lang,description] of [['pt',/português · que produz frutos/],['es',/espanhol · literário/]]) {
    await page.locator(`.tree-leaf:has([lang=${lang}])`).tap();
    assert.match(await page.locator('.tree-detail span').innerText(),description);
    assert.equal(await page.locator('.tree-leaf[aria-pressed=true] strong').getAttribute('lang'),lang);
  }
  await page.keyboard.press('Escape');
  await open(21,9);
  await page.tap('#tree-help');
  const numerals = panel.locator('.etym-topic').filter({hasText:'Onde se esconde'});
  await numerals.locator('summary').tap();
  assert.match(await numerals.innerText(),/decem octo, sem ac/);
  assert.equal(await numerals.locator('a').filter({hasText:'Treccani · diciassette'}).getAttribute('href'),
    'https://www.treccani.it/vocabolario/diciassette/');
  if (width<400) await page.tap('#toggle-support');
  for (const verse of [6,20,24]) {
    await open(verse,2);
    assert.deepEqual(await page.locator('.read-together').allTextContents(),['Dixit','Deus:']);
    await page.keyboard.press('Escape');
  }
  for (const [v,n] of [[4,5],[10,13],[12,25],[18,14],[21,26],[25,21]]) {
    await open(v,n);
    assert.deepEqual(await page.locator('.read-together').allTextContents(),['esset',v===4?'bona:':v===25?'bonum,':'bonum.']);
    const ro = page.locator('#word-tree .tree-pair');
    assert.deepEqual(await ro.locator('strong').allTextContents(),['că','căci']);
    await ro.locator('.tree-leaf').first().tap();
    assert.match(await page.locator('.tree-detail span').textContent(),/Com ce, forma căci/);
    await ro.locator('.tree-leaf').last().tap();
    assert.equal(await ro.locator('.etym-link.traced').textContent(),'+ ce');
    assert.equal(await ro.locator('[aria-pressed=true]').count(),1);
    assert.equal(await page.locator('.tree-detail strong').textContent(),'quod → că → căci');
    assert.match(await page.locator('.tree-detail span').textContent(),/^că \+ ce · romeno/);
    await page.keyboard.press('Escape');
  }
  await open(26,23);
  assert.equal(await page.locator('.tree-leaf [lang=ro]').count(),0);
  await page.keyboard.press('Escape');
  await open(2,2);
  assert.deepEqual(await page.locator('.tree-intermediary').allTextContents(),['Tu autem… (lat.)']);
  for (const [lang,term,description] of [['ca','tuàutem',/catalão · dialetal/],['fr','tu autem',/francês · expressão antiga/]]) {
    await page.locator(`.tree-leaf:has([lang=${lang}])`).tap();
    assert.equal(await page.locator('.tree-detail strong').textContent(),`autem → Tu autem… (lat.) → ${term}`);
    assert.match(await page.locator('.tree-detail').innerText(),description);
    assert.equal(await page.locator('.tree-intermediary.traced').count(),1);
  }
  await page.keyboard.press('Escape');
  assert.match(await open(12,17),/lignum, neutro/);
  assert.deepEqual(await page.locator('.tree-leaf strong[lang=sc]').allTextContents(),['uniskis','unukis']);
  assert.equal(await page.locator('.tree-intermediary').count(),0);
  await page.locator('.tree-leaf').filter({hasText:'unukis'}).tap();
  assert.match(await page.locator('.tree-detail').innerText(),/sardo · logudorês antigo/);
  await page.tap('#tree-help');
  const logudorese = panel.locator('.etym-topic').filter({hasText:'Onde reaparece o composto?'});
  await logudorese.locator('summary').tap();
  assert.equal(await logudorese.locator('a').filter({hasText:'6968'}).getAttribute('href'),
    'https://archive.org/download/romanischesetymo00meyeuoft/page/522.jpg');
  if (width<400) await page.tap('#toggle-support');
  for (const [verse,word] of [[11,21],[29,18],[21,10],[31,8]]) {
    await open(verse,word);
    assert.equal(await page.locator('.tree-leaf').count(),0,'um parente da base não é descendente da forma inteira');
    await page.keyboard.press('Escape');
  }
  assert.match(await open(5,5),/acusativo plural/);
  await page.locator('.tree-leaf').filter({hasText:'trevas'}).tap();
  assert.equal(await page.locator('.tree-detail strong').textContent(),'tenebrae → tenebrās → tẽevras → trevas');
  await page.tap('#tree-help');
  const trevas = panel.locator('.etym-topic').filter({hasText:'De tenebrās a trevas'});
  await trevas.locator('summary').tap();
  assert.match(await trevas.innerText(),/galego-português tẽevras/);
  assert.equal(await trevas.locator('a').filter({hasText:'Wiktionary · tẽevras'}).getAttribute('href'),
    'https://en.wiktionary.org/wiki/t%E1%BA%BDevras#Old_Galician-Portuguese');
  await panel.locator('[data-compare-word]').tap();
  assert.equal(new URL(page.url()).hash,'#Genesis/1/5/6');
  assert.match(await panel.locator('.etym-focus').innerText(),/acusativo singular/);
  assert.equal(await panel.locator('.etym-topic[open]').count(),0);
  if (width<400) await page.tap('#toggle-support');
  await open(4,2);
  assert.equal(await page.locator('#word-tree .etym-side strong').textContent(),'wise');
  await page.locator('.tree-leaf').filter({hasText:'vídeo'}).tap();
  assert.equal(await page.locator('.tree-detail strong').textContent(),'videō → video (EN) → vídeo (PT)');
  await page.tap('#tree-help');
  const video = panel.locator('.etym-topic').filter({hasText:'Um vídeo é'});
  assert.equal(await panel.locator('.etym-topic[open]').count(),0);
  await video.locator('summary').tap();
  assert.match(await video.innerText(),/audio como modelo/);
  assert.deepEqual(await video.locator('a[target=_blank][rel=noopener]').allTextContents(),[
    'Wiktionary · videō e perfeito','American Heritage · video','Priberam · vídeo'
  ]);
  await panel.locator('[data-compare-word]').tap();
  assert.equal(new URL(page.url()).hash,'#Genesis/1/4/9');
  assert.match(await panel.locator('.etym-focus').innerText(),/separou a luz/);
  assert.equal(await panel.locator('.etym-topic[open]').count(),0);
  if (width<400) await page.tap('#toggle-support');
  await open(7,10);
  await page.tap('#tree-help');
  await panel.locator('[data-compare-word]').filter({hasText:'Acima'}).tap();
  assert.equal(new URL(page.url()).hash,'#Genesis/1/7/16');
  assert.match(await panel.locator('.etym-focus').innerText(),/Super com acusativo/);
  if (width<400) await page.tap('#toggle-support');
  await open(5,9,12);
  const docked = await page.locator('#tree-overlay.docked').count();
  await page.locator('.tree-leaf').filter({hasText:'pipistrelle'}).tap();
  assert.equal(await page.locator('#tree-overlay.docked').count(),docked);
  assert.equal(await page.locator('.tree-detail strong').textContent(),'vesper → vespertīliō → vipistrello → pipistrello (IT) → pipistrelle (FR)');
  assert.equal(await page.locator('.tree-intermediary.traced').count(),2);
  // A long selected path must not push even the bottom of either action under the fixed panel.
  assert.ok(await page.locator('#tree-actions button').evaluateAll(buttons=>buttons.every(button=>{
    const r = button.getBoundingClientRect();
    return button.contains(document.elementFromPoint(r.left+r.width/2,r.bottom-3));
  })),`controles após selecionar pipistrelle em ${width}px`);
  await page.tap('#tree-help');
  await panel.locator('[data-compare-word]').tap();
  assert.equal(new URL(page.url()).hash,'#Genesis/1/5/11');
  assert.match(await panel.locator('.etym-focus').innerText(),/dies unus/);
  if (width<400) await page.tap('#toggle-support');
  assert.match(await open(4,7),/feminino singular/);
  await page.keyboard.press('Escape');
  assert.match(await open(31,9),/neutro plural/);
  assert.deepEqual(await page.locator('.read-together').allTextContents(),['erant','valde']);
  await page.keyboard.press('Escape');
  await open(11,11);
  const pair = page.locator('#word-tree .tree-pair');
  const base = pair.locator('button').first(), child = pair.locator('button').last();
  assert.deepEqual(await pair.locator('strong').allTextContents(),['lenho','lenhoso']);
  assert.deepEqual(await page.locator('.tree-intermediary').allTextContents(),['ligna']);
  assert.equal(await pair.locator('.etym-link').textContent(),'-oso');
  assert.ok((await child.boundingBox()).y < (await base.boundingBox()).y);
  await base.tap();
  assert.match(await page.locator('.tree-detail').innerText(),/Com -oso, forma lenhoso/);
  if (width===1280) {
    await base.focus();
    await page.keyboard.press('Tab');
    assert.ok(await child.evaluate(el=>el===document.activeElement));
    await page.keyboard.press('Enter');
  } else await child.tap();
  assert.equal(await page.locator('.tree-detail strong').textContent(),'lignum → lenho → lenhoso');
  assert.match(await page.locator('.tree-detail span').textContent(),/lenho \+ -oso/);
  assert.equal(await pair.locator('.through,.etym-link.traced').count(),2);
  assert.equal(await page.locator('.tree-intermediary.traced').count(),0);
  assert.equal(await base.getAttribute('aria-pressed'),'false');
  assert.equal(await child.getAttribute('aria-pressed'),'true');
  await child.tap();
  assert.equal(await pair.locator('.through,.traced,[aria-pressed=true]').count(),0);
  assert.match(await page.locator('.tree-detail').innerText(),/árvore viva/);
  await page.keyboard.press('Escape');
  await open(9,14);
  assert.deepEqual(await pair.locator('strong').allTextContents(),['aparecer','desaparecer']);
  assert.equal(await pair.locator('.etym-link[data-prefix]').textContent(),'des-');
  await base.tap();
  assert.match(await page.locator('.tree-detail span').textContent(),/Com o prefixo des-, forma desaparecer/);
  if (width===1280) {
    await base.focus();
    await page.keyboard.press('Tab');
    assert.ok(await child.evaluate(el=>el===document.activeElement));
    await page.keyboard.press('Space');
  } else await child.tap();
  assert.equal(await page.locator('.tree-detail strong').textContent(),
    'appāreō → appārēscere → aparecer (g.-pt.) → aparecer → desaparecer');
  assert.match(await page.locator('.tree-detail span').textContent(),/^des- \+ aparecer · português/);
  assert.equal(await pair.locator('.through,.etym-link.traced').count(),2);
  assert.equal(await pair.locator('[aria-pressed=true]').count(),1);
  await page.keyboard.press('Escape');
  await open(2,11);
  const faces = pair.filter({has:page.locator('strong[lang=fr]')});
  await faces.locator('button:has([lang=pt])').tap();
  assert.equal(await page.locator('.tree-detail strong').textContent(),'faciēs → facia → face (FR) → face (PT)');
  assert.equal(await faces.locator('.through strong').getAttribute('lang'),'fr');
  assert.equal(await page.locator('.tree-pair .etym-link.traced').count(),1);
  await page.keyboard.press('Escape');
  await open(11,16);
  await pair.locator('button:has([lang=en])').tap();
  assert.equal(await page.locator('.tree-detail strong').textContent(),'genus → genre (FR) → genre (EN)');
  assert.equal(await pair.locator('.etym-link.traced').textContent(),'empréstimo');
  await page.keyboard.press('Escape');
  await open(22,6);
  await page.tap('#tree-help');
  await panel.locator('[data-compare-word]').filter({hasText:'avésque'}).tap();
  assert.equal(new URL(page.url()).hash,'#Genesis/1/22/11');
  if (width<400) await page.tap('#toggle-support');
  await open(21,7);
  assert.deepEqual(await page.locator('.read-together').allTextContents(),['omnem','vivéntem','atque','motábilem,']);
  await page.keyboard.press('Escape');
  await open(15,2);
  await page.tap('#tree-help');
  await panel.locator('[data-compare-word]').tap();
  assert.equal(new URL(page.url()).hash,'#Genesis/1/15/7');
  assert.match(await panel.locator('.etym-focus').innerText(),/recebe a luz/);
  if (width<400) await page.tap('#toggle-support');
  await open(11,15);
  await page.tap('#tree-help');
  assert.match(await panel.locator('.word-reading .etym-focus').innerText(),/Que fruto a árvore produz\?.*Juxta rege o acusativo genus suum/);
  if (width<400) await page.tap('#toggle-support');
  await open(11,23);
  await page.tap('#tree-help');
  assert.match(await panel.locator('.word-reading .etym-focus').innerText(),/não é o objeto de Gérminet/);
  if (width<400) await page.tap('#toggle-support');
  // All positions outside the seven lessons now have focus. Exercise the local hint
  // with a temporary focus-free copy, without weakening any editorial reading.
  const original = await page.evaluateHandle(()=>{
    const card = document.getElementById('word-trees').content.children[10].children[22];
    const copy = card.cloneNode(true);
    copy.querySelector('.etym-focus').remove();
    card.replaceWith(copy);
    return card;
  });
  await open(11,23);
  await page.tap('#tree-help');
  await original.evaluate(card=>document.getElementById('word-trees').content.children[10].children[22].replaceWith(card));
  await original.dispose();
  assert.equal(await panel.locator('.word-reading .etym-focus').count(),0);
  assert.match(await panel.locator('.word-reading').innerText(),/onde deve brotar a vegetação/);
  assert.doesNotMatch(await panel.innerText(),/Não há glosa revisada/);
  if (width<400) await page.tap('#toggle-support');
  await open(12,9);
  await page.tap('#tree-help');
  await panel.locator('[data-compare-word]').tap();
  assert.equal(new URL(page.url()).hash,'#Genesis/1/12/19');
  assert.match(await panel.locator('.etym-focus').innerText(),/conforme a sua espécie/);
  if (width<400) await page.tap('#toggle-support');
  await open(12,8);
  await page.tap('#tree-help');
  await panel.locator('[data-compare-word]').tap();
  assert.equal(new URL(page.url()).hash,'#Genesis/1/12/18');
  assert.match(await panel.locator('.etym-focus').innerText(),/outro nome/);
  if (width<400) await page.tap('#toggle-support');
  for (const [v,n] of [[7,20],[9,19],[11,28],[15,12],[24,22],[30,27]]) {
    await open(v,n);
    assert.deepEqual(await page.locator('.read-together').allTextContents(),[v===24?'Factúmque':'factum','est']);
    assert.deepEqual(await page.locator('#word-tree .tree-leaf [lang=la]').allTextContents(),['itaque','itidem']);
    await page.keyboard.press('Escape');
  }
  assert.deepEqual(errors,[]);
  await page.close();
}
async function treeLayout(browser) {
  const page = await browser.newPage({offline:true,hasTouch:true,reducedMotion:'reduce',colorScheme:'dark'});
  page.setDefaultTimeout(6000);
  await page.goto(url);
  await page.waitForSelector('[data-tree]');
  for (const [width,height] of [[320,550],[320,740],[375,740],[420,740],[520,740],[1280,740]]) {
    await page.setViewportSize({width,height});
    const issues = await page.evaluate(()=>{
      const seen = new Set(), problems = [];
      const overlay = document.querySelector('#tree-overlay');
      const close = overlay.querySelector('#tree-close');
      for (const word of document.querySelectorAll('.word[data-tree]')) {
        word.scrollIntoView({block:'center'});
        word.click();
        const box = close.getBoundingClientRect();
        if (!close.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))) problems.push('controle: '+word.textContent);
        const key = overlay.querySelector('.etym-trunk p').textContent;
        if (overlay.matches('.docked')) {
          const stage = overlay.querySelector('.tree-stage').getBoundingClientRect();
          const leaves = [...overlay.querySelectorAll('.tree-leaf')];
          if (leaves.length && !leaves.some(button=>{
            const r = button.getBoundingClientRect();
            return Math.min(stage.bottom,r.bottom)-Math.max(stage.top,r.top)>=44;
          })) problems.push('nenhuma folha alcançável: '+location.hash);
          const detail = overlay.querySelector('.tree-detail');
          if (detail.scrollHeight>detail.clientHeight && detail.tabIndex!==0) problems.push('texto sem foco: '+location.hash);
        }
        const expected = overlay.querySelector('.etym-focus')?.dataset.readWith;
        if (expected) {
          const marked = [...word.closest('.verse-words').querySelectorAll('.read-together')];
          if (marked.map(el=>Number(el.dataset.token)+1).join(' ')!==expected) problems.push('leitura: '+location.hash);
        }
        if (!seen.has(key)) {
          seen.add(key);
          const rects = [];
          const names = [...overlay.querySelectorAll('.tree-leaf strong')].map(el=>el.textContent);
          for (const label of overlay.querySelectorAll('.tree-intermediary')) {
            if (names.includes(label.textContent)) problems.push('intermediário sem distinção da folha: '+key);
          }
          for (const el of overlay.querySelectorAll('.tree-leaf,.tree-intermediary,.etym-link')) {
            const r = el.getBoundingClientRect();
            if (r.left<0 || r.right>innerWidth || el.scrollWidth>el.clientWidth+1) problems.push('largura: '+key);
            if (rects.some(s=>r.right>s.left && r.left<s.right && r.bottom>s.top && r.top<s.bottom)) problems.push('colisão: '+key);
            rects.push(r);
          }
        }
        close.click();
      }
      return problems;
    });
    assert.deepEqual(issues,[],`árvores em ${width}×${height}: ${issues.join(', ')}`);
  }
  // A long local reading used to leave only 15px of canopy above quam.
  await page.setViewportSize({width:320,height:550});
  const quam = page.locator('#verse-21 [data-token="10"]');
  await quam.evaluate(el=>el.scrollIntoView({block:'center'}));
  const initial = await quam.boundingBox();
  await quam.tap();
  const reading = page.locator('#tree-overlay .tree-detail');
  const quorum = page.locator('.tree-leaf').filter({hasText:'quórum'});
  const position = await quorum.boundingBox();
  await reading.focus();
  await page.keyboard.press('End');
  await page.waitForFunction(()=>document.querySelector('.tree-detail').scrollTop>0);
  await quorum.tap();
  assert.match(await reading.innerText(),/quōrum → quórum/);
  assert.equal(await reading.evaluate(el=>el.scrollTop),0);
  assert.deepEqual(await quam.boundingBox(),initial);
  assert.deepEqual(await quorum.boundingBox(),position);
  await quorum.tap();
  assert.match(await reading.innerText(),/O que as águas tinham produzido/);
  assert.equal(await reading.evaluate(el=>el.scrollTop),0);
  assert.deepEqual(await quam.boundingBox(),initial);
  await page.tap('#tree-close');
  // Cross the old docking thresholds in both directions, including the short-screen case.
  const word = page.locator('#verse-5 [data-token="0"]');
  for (const [width,height] of [[375,812],[320,550],[1280,900]]) {
    await page.setViewportSize({width,height});
    await word.evaluate(el=>el.scrollIntoView({block:'center'}));
    await word.tap();
    const offsets = await word.evaluate(async el=>{
      const tree = document.getElementById('tree-overlay'), start = scrollY;
      const samples = [];
      for (const dy of [0,90,185,225,100,0,-95,-180,-225,0]) {
        window.scrollTo(0,start+dy);
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        samples.push(tree.getBoundingClientRect().top-el.getBoundingClientRect().top);
      }
      return samples;
    });
    assert.ok(Math.max(...offsets)-Math.min(...offsets)<1,`árvore saltou em ${width}px: ${offsets}`);
    await page.setViewportSize({width,height:height-75});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const distance = (await page.locator('#tree-overlay').boundingBox()).y-(await word.boundingBox()).y;
    assert.ok(Math.abs(distance-offsets[0])<1,`mudança só de altura deslocou a árvore em ${width}px`);
    await page.keyboard.press('Escape');
  }
  await page.setViewportSize({width:375,height:550});
  await word.evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-242));
  const before = await word.boundingBox();
  await word.tap();
  await page.locator('.tree-leaf').filter({hasText:'apelido'}).tap();
  assert.match(await page.locator('.tree-detail').textContent(),/appellitāre → apelidar → apelido/);
  const detail = await page.locator('.tree-detail').boundingBox();
  assert.ok(detail.y+detail.height<=(await page.locator('#tree-close').boundingBox()).y+1);
  assert.deepEqual(await word.boundingBox(),before);
  await page.locator('#tree-close').tap();
  assert.equal(await page.isVisible('#tree-overlay'),false);
  await page.close();
}
(async()=>{
  const browser = await chromium.launch();
  try {
    for(const width of [1280,375,320]) await exercise(browser,width);
    await treeLayout(browser);
    for (const width of [320,375,1280]) await compareReadings(browser,width);
    const plain = await browser.newPage({offline:true,javaScriptEnabled:false,viewport:{width:320,height:740}});
    await plain.goto(url);
    assert.equal(await plain.locator('.chapter-guide-static details').count(),31);
    await plain.locator('.chapter-guide-static details').last().locator('summary').click();
    assert.match(await plain.locator('.chapter-guide-static details[open]').textContent(),/sexto dia/);
  } finally { await browser.close(); }
  console.log('Leitor integrado: 31 apoios, 538 árvores, posição, consulta sem hover, capítulos posteriores e versão sem JS: OK.');
})().catch(error=>{console.error(error);process.exitCode=1;});
