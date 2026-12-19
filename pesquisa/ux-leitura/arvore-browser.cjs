const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const examples = require('./arvores-gn-1-1.json');
const url = pathToFileURL(path.resolve(__dirname,'../../dist/ux-leitura/index.html')).href;

async function figureMatches(figure,sample) {
  assert.equal(await figure.locator('figcaption i').textContent(),sample.surface);
  assert.equal(await figure.locator('.etym-trunk [lang=la]').textContent(),sample.trunk);
  assert.deepEqual(await figure.locator('.etym-canopy strong').allTextContents(),sample.branches.map(x=>x[1]));
  assert.deepEqual(await figure.locator('.etym-roots li strong').allTextContents(),sample.roots.map(x=>x[0]));
  assert.equal(await figure.locator('.root-reconstructed').count(),sample.roots.filter(x=>x[2]==='reconstructed').length);
  if(!sample.roots.length) assert.match(await figure.locator('.etym-roots').textContent(),/em aberto/);
  assert.ok(await figure.locator('.etym-canopy li').evaluateAll(xs=>xs.every(x=>x.scrollWidth<=x.clientWidth+1)));
}
async function check(browser,width,continuous) {
  const page=await browser.newPage({offline:true,viewport:{width,height:740},colorScheme:width===375?'dark':'light'});
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(r.url()));
  const start = continuous ? '#continuo/Genesis/1/1' : '#Genesis/1/1';
  await page.goto(url+start);
  const latin=page.locator(continuous ? '.passage:first-child .latin' : '#latin');
  for (const sample of examples) {
    const trigger = latin.locator('button').nth(sample.word-1);
    await trigger.scrollIntoViewIfNeeded();
    const before = await trigger.boundingBox();
    if (sample.word===1) {
      await trigger.focus();
      await page.keyboard.press('Enter');
    } else await trigger.click(); // Troca direta, sem fechar as fichas intermediárias.
    assert.equal(await latin.locator('[aria-expanded=true]').count(),1);
    assert.equal(await trigger.getAttribute('aria-expanded'),'true');
    assert.equal(await page.locator('dialog[open]').count(),0);
    assert.equal(await page.locator('.etym-figure:visible').count(),1);
    assert.equal(new URL(page.url()).hash,start+'/'+sample.word);
    await figureMatches(page.locator('#word-tree figure'),sample);
    assert.deepEqual(await trigger.boundingBox(),before);
    assert.ok(await page.locator('#tree-paint .bark').evaluate(el=>Number(getComputedStyle(el).opacity)<1));
    assert.equal(await page.locator('#word-tree h4:visible').count(),0);
    const leafBounds = await page.locator('#word-tree .etym-canopy').boundingBox();
    const latinBounds = await latin.boundingBox();
    assert.ok(leafBounds.y+leafBounds.height<=latinBounds.y,'os rótulos da copa não cobrem a linha latina');
    assert.ok(await trigger.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('#tree-overlay'),false);
  assert.equal(await latin.locator('button').last().evaluate(el=>document.activeElement===el),true);
  await page.goto(url+start+'/5');
  await page.waitForSelector('#word-tree figure:visible');
  await figureMatches(page.locator('#word-tree figure'),examples[4]);
  await page.click('#tree-help');
  assert.equal(await page.isVisible('#tree-overlay'),false);
  assert.match(await page.textContent('#tree-context'),/homônimo/);
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.activeElement.textContent==='cælum,');
  await latin.locator('button').nth(4).click();
  // Avançar com ficha ainda aberta não deixa uma árvore fora do seu endereço.
  if (!continuous) await page.click('#next');
  else await page.locator('.passage:nth-child(2) .latin button').first().click();
  assert.equal(await page.isVisible('#word-tree'),false);
  assert.ok(requests.every(request=>request.startsWith('file:')));
  assert.deepEqual(errors,[]);
  await page.close();
}
(async()=>{
  const browser=await chromium.launch();
  try {
    for (const width of [320,375,1280]) for (const mode of [false,true]) await check(browser,width,mode);
    const plain=await browser.newPage({offline:true,javaScriptEnabled:false,viewport:{width:320,height:740}});
    await plain.goto(url);
    for (const [i,sample] of examples.entries()) {
      const details=plain.locator('noscript details').nth(i);
      await details.locator('summary').click();
      await figureMatches(details.locator('figure'),sample);
    }
    await plain.close();
  } finally { await browser.close(); }
  console.log('Sete árvores no clique: posição, troca, Escape, modos, desktop/mobile offline e alternativa sem JS: OK.');
})().catch(error=>{console.error(error);process.exitCode=1;});
