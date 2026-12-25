const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const entries = require('../../editorial/apoio-gn-1/arvores-gn-1.json');
const root = path.resolve(__dirname,'../..');
const read = f=>JSON.parse(fs.readFileSync(path.join(root,'editorial/adendos',f+'.json'),'utf8')).verses;
const verses = {...read('genesis-etimologias'),...read('genesis-1-3-etimologias')};
const samples = [1,2,3].map(n=>verses[`genesis-1-${n}`].words);
const url = pathToFileURL(path.join(root,'dist/ux-leitura/index.html')).href;

async function figureMatches(figure,position) {
  const sample = entries[position.entry];
  assert.equal(await figure.locator('figcaption i').textContent(),position.surface);
  assert.equal(await figure.locator('.etym-trunk [lang=la]').textContent(),sample.trunk);
  assert.equal(await figure.locator('.etym-role').textContent(),position.return_to);
  const terms = sample.branches.flatMap(b=>Array.isArray(b) ? [b] : [b.base,b.derived || b.loan]);
  assert.deepEqual(await figure.locator('.etym-canopy strong').allTextContents(),terms.map(x=>x[1]));
  assert.deepEqual(await figure.locator('.etym-roots li strong').allTextContents(),sample.roots.map(x=>x[0]));
  assert.equal(await figure.locator('.root-reconstructed').count(),sample.roots.filter(x=>x[2]==='reconstructed').length);
  assert.equal(await figure.locator('.root-hypothesis').count(),sample.roots.filter(x=>x[2]==='hypothesis').length);
  if(!sample.roots.length) assert.equal(await figure.locator('.etym-roots .etym-unknown').textContent(),sample.gap || 'Origem remota em aberto nesta árvore');
  if(sample.side) {
    assert.equal(await figure.locator('.etym-side strong').textContent(),sample.side[1]);
    assert.match(await figure.locator('.etym-side').textContent(),/cognato/);
    const english = await figure.locator('.etym-canopy strong[lang=en]').allTextContents();
    assert.deepEqual(english,terms.filter(([lang])=>lang==='en').map(([,word])=>word));
    assert.ok(!english.includes(sample.side[1]),'O cognato lateral não descende da palavra latina.');
  }
  assert.deepEqual(await figure.locator('.etym-sources a').evaluateAll(xs=>xs.map(x=>x.getAttribute('href'))),(sample.sources || []).map(x=>x[1]));
  if(!sample.branches.length) assert.match(await figure.locator('.etym-canopy').textContent(),/Sem descendente/);
  assert.ok(await figure.locator('.etym-canopy li').evaluateAll(xs=>xs.every(x=>x.scrollWidth<=x.clientWidth+1)));
}
async function check(browser,width,reducedMotion) {
  const page=await browser.newPage({offline:true,viewport:{width,height:740},colorScheme:width===375?'dark':'light',reducedMotion});
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(r.url()));
  const start = '#Genesis/1/';
  await page.goto(url+start+'1');
  for (const [i,words] of samples.entries()) {
    const n=i+1;
    const latin=page.locator(`.passage:nth-child(${n}) .latin`);
    for (const sample of words) {
      const trigger = latin.locator('button').nth(sample.word-1);
      await trigger.scrollIntoViewIfNeeded();
      if(sample.word===1) await trigger.focus({preventScroll:true});
      const before = await trigger.boundingBox();
      if (sample.word===1) await page.keyboard.press('Enter');
      else await trigger.click();
      if(n===1 && sample.word===1) {
        const limb = page.locator('#tree-paint .limb').first();
        const animation = await limb.evaluate(el=>getComputedStyle(el).animationName);
        assert.equal(animation,reducedMotion==='reduce'?'none':'etym-grow');
      }
      assert.equal(await page.locator('.latin [aria-expanded=true]').count(),1);
      assert.equal(await trigger.getAttribute('aria-expanded'),'true');
      assert.equal(await page.locator('dialog[open]').count(),0);
      assert.equal(await page.locator('.etym-figure:visible').count(),1);
      assert.equal(new URL(page.url()).hash,`${start}${n}/${sample.word}`);
      await figureMatches(page.locator('#word-tree figure'),sample);
      assert.deepEqual(await trigger.boundingBox(),before);
      assert.ok(await page.locator('#tree-paint .bark').evaluate(el=>Number(getComputedStyle(el).opacity)<1));
      assert.equal(await page.locator('#word-tree h4:visible').count(),0);
      const leafBounds = await page.locator('#word-tree .etym-canopy').boundingBox();
      const latinBounds = await latin.boundingBox();
      assert.ok(leafBounds.y+leafBounds.height<=latinBounds.y,`${width}, ${n}/${sample.word}: etiquetas não cobrem o latim`);
      const leaves = await page.locator('#word-tree .etym-canopy li').evaluateAll(xs=>xs.map(el=>({lang:el.querySelector('strong').lang,rect:el.getBoundingClientRect().toJSON()})));
      assert.ok(leaves.every(({rect})=>rect.bottom<=latinBounds.y));
      if(n===2 && sample.surface==='inánis') {
        assert.deepEqual(await page.locator('.tree-intermediary').allTextContents(),['inānīre','inānītiō','exinānīre','inānitās']);
        const derivatives = await page.locator('#word-tree .etym-canopy strong').allTextContents();
        assert.ok(derivatives.includes('inanição'));
        assert.match(await page.textContent('#word-tree .etym-note'),/inanição.*inanitio/i);
      }
      if(sample.entry==='terra') {
        assert.equal((await page.locator('.tree-intermediary').allTextContents()).filter(t=>t==='terra · galego-português').length,1);
        const shared = await page.locator('#word-tree li[data-path="terra · galego-português"] strong').evaluateAll(terms=>terms.map(x=>x.lang));
        assert.deepEqual(shared,['pt','gl']);
      }
      assert.equal(await page.locator('#tree-paint .coast,#tree-paint .tree-hub').count(),0);
      assert.ok(leaves.every(({rect})=>rect.width>0));
      assert.ok(await trigger.evaluate(el=>{
        const r=el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    if(n===1) await page.getByRole('button',{name:/Recolher árvore/}).click();
    else if(n===2) await latin.locator('button').last().click();
    else await page.keyboard.press('Escape');
    assert.equal(await page.isVisible('#tree-overlay'),false);
    assert.equal(await latin.locator('button').last().evaluate(el=>document.activeElement===el),true);
  }
  await page.goto(url+start+'3/6');
  await page.waitForSelector('#word-tree figure:visible');
  await figureMatches(page.locator('#word-tree figure'),samples[2][5]);
  await page.click('#tree-help');
  assert.equal(await page.isVisible('#tree-overlay'),false);
  assert.match(await page.textContent('#tree-context'),/perfeito passivo/);
  assert.equal(await page.locator('#tree-remissions .etym-sources a:visible[target=_blank][rel=noopener]').count(),entries.facio.sources.length);
  assert.equal(await page.locator('#tree-remissions .etym-topic').count(),entries.facio.explore.length);
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.activeElement.textContent==='facta');
  await page.goto(url+start+'31');
  const last = page.locator('.passage:nth-child(31) .latin button');
  await last.filter({hasText:/^dies$/}).click();
  assert.equal(await page.textContent('#word-tree .etym-trunk p'),'diēs');
  await page.keyboard.press('Escape');
  await last.filter({hasText:/^valde$/}).click();
  assert.equal(await page.textContent('#word-tree .etym-trunk p'),'valdē');
  assert.match(await page.textContent('#word-tree .etym-canopy'),/Sem descendente/);
  assert.match(await page.textContent('#word-tree .etym-focus'),/modifica bona/);
  await page.keyboard.press('Escape');
  assert.ok(requests.every(request=>request.startsWith('file:')));
  assert.deepEqual(errors,[]);
  await page.close();
}
(async()=>{
  const browser=await chromium.launch();
  try {
    for (const width of [320,375,1280]) await check(browser,width,width===375?'reduce':'no-preference');
    const plain=await browser.newPage({offline:true,javaScriptEnabled:false,viewport:{width:320,height:740}});
    await plain.goto(url);
    const details=plain.locator('noscript section > details:has(> figure.etym-figure)');
    assert.equal(await details.count(),538);
    assert.equal(await details.filter({has:plain.locator('.etym-topic a')}).count(),538);
    assert.equal(await details.locator('.etym-topic[open]').count(),0);
    assert.match(await details.last().locator(':scope > summary').textContent(),/sextus\./);
    const linked = await details.locator('.etym-canopy li:has(.etym-next)').evaluateAll(items=>items.map(li=>[
      li.querySelector('strong').textContent,li.querySelector('.etym-link').textContent,li.querySelector('.etym-next strong').textContent
    ]));
    assert.deepEqual([...new Set(linked.map(row=>row.join(' ')))].sort(),[
      'lenho -oso lenhoso','gênero -ico genérico','maior -ia maioria','semente -eiro sementeiro',
      'sino -eta sineta','verde -ura verdura','genre empréstimo genre','juxtaposer empréstimo juxtapose',
      'video empréstimo vídeo','bonus empréstimo bônus','pipistrello empréstimo pipistrelle',
      'mar -isco marisco','erva -açal ervaçal','că + ce căci','adágio -ário adagiário',
      'vácuo -olo vacúolo','face empréstimo face','facciata empréstimo fachada',
      'abismo -ar abismar','abisso -al abissal','congregacional -ismo congregacionalismo',
      'local -izar localizar','lieu + tenant lieutenant','aparecer des- desaparecer','árido -ez aridez'
    ].sort());
    for (const [i,sample] of samples.flat().entries()) {
      const summary = details.nth(i).locator(':scope > summary');
      await summary.click();
      await figureMatches(details.nth(i).locator('figure'),sample);
      if (sample.surface==='facta') {
        const topic = details.nth(i).locator('.etym-topic').first();
        await topic.locator('summary').click();
        assert.match(await topic.innerText(),/supleção/);
      }
      await summary.click();
    }
    await plain.close();
  } finally { await browser.close(); }
  console.log('Árvore ancorada, nós intermediários compartilhados, fim do capítulo, ficha sem galho, movimento reduzido e alternativa sem JS: OK.');
})().catch(error=>{console.error(error);process.exitCode=1;});
