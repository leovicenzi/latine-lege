const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const entries = require('./arvores-gn-1-3.json');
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
  assert.deepEqual(await figure.locator('.etym-canopy strong').allTextContents(),sample.branches.map(x=>x[1]));
  assert.deepEqual(await figure.locator('.etym-roots li strong').allTextContents(),sample.roots.map(x=>x[0]));
  assert.equal(await figure.locator('.root-reconstructed').count(),sample.roots.filter(x=>x[2]==='reconstructed').length);
  assert.equal(await figure.locator('.root-hypothesis').count(),sample.roots.filter(x=>x[2]==='hypothesis').length);
  if(!sample.roots.length) assert.equal(await figure.locator('.etym-roots .etym-unknown').textContent(),sample.gap || 'Origem remota em aberto nesta árvore');
  if(sample.side) {
    assert.equal(await figure.locator('.etym-side strong').textContent(),sample.side[1]);
    assert.match(await figure.locator('.etym-side').textContent(),/cognato/);
    assert.equal(await figure.locator('.etym-canopy [lang=en]').count(),0);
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
        const derivatives = await page.locator('#word-tree .etym-canopy strong').allTextContents();
        assert.ok(derivatives.includes('inanição'));
        assert.match(await page.textContent('#word-tree .etym-note'),/inanição.*inanitio/i);
      }
      if(n===2 && sample.surface==='aquas.') {
        const leaf = lang=>leaves.find(x=>x.lang===lang).rect;
        assert.ok(leaf('pt').x<leaf('es').x && leaf('es').x<leaf('fr').x && leaf('fr').x<leaf('it').x);
        assert.ok(leaf('fr').y<leaf('es').y);
      }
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
  assert.equal(await page.locator('#tree-remissions a:visible[target=_blank][rel=noopener]').count(),1);
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.activeElement.textContent==='facta');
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
    const details=plain.locator('noscript details');
    assert.equal(await details.count(),33);
    for (const [i,sample] of samples.flat().entries()) {
      await details.nth(i).locator('summary').click();
      await figureMatches(details.nth(i).locator('figure'),sample);
      await details.nth(i).locator('summary').click();
    }
    await plain.close();
  } finally { await browser.close(); }
  console.log('33 ocorrências: árvore ancorada, contexto, recolhimento, animação e movimento reduzido, mapa, 320–1280px e alternativa sem JS: OK.');
})().catch(error=>{console.error(error);process.exitCode=1;});
