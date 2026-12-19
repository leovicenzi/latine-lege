const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL,fileURLToPath} = require('node:url');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'../..');
const url = pathToFileURL(path.join(root,'dist/ux-leitura/index.html')).href;
const source = fs.readFileSync(path.join(root,'corpus/vulgate/Genesis.txt'),'utf8').split('\n').slice(0,3).map(line=>line.split('\t')[2]);
const lesson = n=>JSON.parse(fs.readFileSync(path.join(root,`editorial/licoes/Genesis-1-${n}.json`),'utf8'));
const noOverflow = async page=>assert.ok(await page.evaluate(()=>
  document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)));
async function follow(page,selector,hash) {
  const anchor = page.locator(selector);
  assert.equal(await anchor.getAttribute('target'),'_blank');
  assert.equal(await anchor.getAttribute('rel'),'noopener');
  const [external] = await Promise.all([page.waitForEvent('popup'),anchor.click()]);
  await external.waitForLoadState('domcontentloaded');
  assert.equal(new URL(external.url()).hash,hash);
  assert.equal(await external.evaluate(()=>window.opener===null),true);
  if (hash.startsWith('#Genesis/')) {
    await external.waitForSelector('#verse-4[data-active="true"]');
  } else {
    assert.equal(await external.locator(hash).count(),1);
  }
  await external.close();
}
async function run(browser,width) {
  const page = await browser.newPage({offline:true,viewport:{width,height:width>800?800:740},colorScheme:width===375?'dark':'light'});
  page.setDefaultTimeout(6000);
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(r.url()));
  await page.addInitScript(()=>{for(const key of ['localStorage','sessionStorage']) Object.defineProperty(window,key,{get(){throw Error('bloqueado');}});});
  await page.goto(url);
  const top = Math.round((await page.locator('#latin').boundingBox()).y);
  assert.ok(top<250);
  assert.equal(await page.textContent('#latin'),source[0]);
  assert.equal(await page.locator('details[open]').count(),0);
  await noOverflow(page);
  await page.click('#review');
  assert.match(await page.textContent('#cards'),/Selecione uma palavra/);
  await page.keyboard.press('Escape');
  await page.click('#translation > summary');
  assert.equal(await page.textContent('#reading'),lesson(1).reading);
  assert.equal(await page.isVisible('#matos'),false);
  await page.click('#translation details summary');
  assert.equal(await page.textContent('#matos'),lesson(1).translation);
  assert.match(await page.textContent('#citation'),/Matos Soares · Gn 1,1/);
  await page.click('#next');
  assert.equal(await page.textContent('#latin'),source[1]);
  assert.equal(await page.locator('details[open]').count(),0);
  const dei = page.locator('#latin button').nth(14);
  await dei.focus(); await page.keyboard.press('Enter');
  assert.equal(new URL(page.url()).hash,'#Genesis/1/2/15');
  await page.click('#tree-help');
  assert.equal(await page.textContent('#gloss'),lesson(2).words[14].gloss);
  assert.equal(await page.textContent('#encounter strong'),'Deus');
  assert.equal(await page.textContent('#encounter span'),source[0]);
  assert.ok(await page.locator('#mark').evaluate(el=>{
    const r=el.getBoundingClientRect(), d=el.closest('dialog').getBoundingClientRect();
    return r.top>=d.top && r.bottom<=d.bottom && r.bottom<=innerHeight;
  }));
  await noOverflow(page);
  await page.click('#mark');
  await page.click('#more summary');
  await follow(page,'#word-links a:first-child','#etimologia-15');
  assert.equal(await page.isVisible('#word'),true);
  assert.equal(await page.getAttribute('#mark','aria-pressed'),'true');
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>location.hash==='#Genesis/1/2');
  assert.equal(await dei.evaluate(el=>document.activeElement===el),true);
  await page.click('#construction > summary');
  assert.equal(await page.isVisible('#scene'),true);
  await page.click('#mark-construction');
  await page.click('#review');
  assert.equal(await page.locator('#cards article').count(),2);
  assert.equal(await page.locator('#cards details[open]').count(),0);
  assert.equal(await page.locator('#cards article:first-of-type span[lang=la]').textContent(),source[1]);
  assert.equal(await page.locator('#cards article:first-of-type strong').textContent(),'Dei');
  await page.locator('#cards summary').first().click();
  assert.match(await page.textContent('#cards'),/de Deus/);
  await page.click('#close');
  await page.click('#review');
  assert.equal(await page.locator('#cards details[open]').count(),0);
  await page.click('#close');
  await page.click('#next');
  assert.equal(await page.textContent('#latin'),source[2]);
  await page.click('#explore');
  await follow(page,'#passage-links a:nth-child(2)','#comentarios');
  assert.equal(await page.textContent('#heading'),'Explorar · Gn 1,3');
  await page.click('#close');
  await noOverflow(page);
  await follow(page,'#continue','#Genesis/1/4');
  await page.click('#previous');
  assert.equal(await page.textContent('#count'),'(2)');
  await page.reload();
  assert.equal(await page.textContent('#count'),'');
  assert.equal(await page.textContent('#latin'),source[1]);
  await page.goto(url+'#Genesis/1/2/15');
  await page.click('#tree-help');
  await page.waitForSelector('#panel[open]');
  assert.equal(await page.textContent('#heading'),'Dei');
  await page.click('#close');
  await page.emulateMedia({media:'print'});
  assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(255, 255, 255)');
  assert.deepEqual(errors,[]);
  assert.ok(requests.every(r=>r.startsWith('file:')&&!r.includes('indices-data.js')));
  console.log(`${width}px: latim y=${top}, marca de Dei visível sem rolar, retorno e revisão OK.`);
  await page.close();
}
async function allLinks(browser) {
  const page = await browser.newPage({offline:true});
  await page.goto(url);
  for(let n=1;n<=3;n++) {
    await page.click('#explore');
    const destinations = await page.locator('#passage-links a').evaluateAll(xs=>xs.map(a=>a.href));
    assert.equal(destinations.length,4);
    for(const href of destinations) {
      const dst = new URL(href);
      assert.ok(dst.pathname.endsWith(`/adendos/genesis-1-${n}/index.html`));
      assert.ok(fs.readFileSync(fileURLToPath(dst),'utf8').includes(`id="${dst.hash.slice(1)}"`),href);
    }
    await page.click('#close');
    const latin = page.locator('#latin button');
    const words=lesson(n).words;
    assert.equal(await latin.count(),words.length);
    for(let i=0;i<words.length;i++) {
      await latin.nth(i).click();
      await page.click('#tree-help');
      assert.equal(await page.textContent('#gloss'),words[i].gloss);
      assert.equal(await page.textContent('#hint'),words[i].hint);
      const links = await page.locator('#word-links a').evaluateAll(xs=>xs.map(a=>a.href));
      const last = new URL(links.pop());
      assert.equal(last.hash,`#Genesis/1/${n}/${i+1}`);
      assert.equal(links.length,n===1?3:2);
      for(const u of links) {
        const dst = new URL(u);
        assert.ok(dst.pathname.endsWith(`/adendos/genesis-1-${n}/index.html`));
        assert.ok(fs.readFileSync(fileURLToPath(dst),'utf8').includes(`id="${dst.hash.slice(1)}"`),dst.href);
      }
      await page.click('#close');
      await page.waitForFunction(()=>location.hash.split('/').length===3);
    }
    await page.evaluate(()=>document.querySelectorAll('#reader details').forEach(d=>d.open=true));
    await noOverflow(page);
    if(n<3) await page.click('#next');
  }
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  await page.close();
}
(async()=>{
  const browser = await chromium.launch({headless:true});
  try {
    for(const width of [1280,375,320]) await run(browser,width);
    await allLinks(browser);
    const plain = await browser.newPage({offline:true,javaScriptEnabled:false,viewport:{width:320,height:740}});
    await plain.goto(url);
    assert.deepEqual(await plain.locator('noscript .latin').allTextContents(),source);
    assert.equal(await plain.locator('button:visible').count(),0);
    await plain.getByRole('link',{name:'Consultar as lições sem JavaScript na cópia local'}).click();
    assert.equal(await plain.locator('main section').count(),7);
    assert.equal(await plain.locator('details.review[open]').count(),0);
    console.log('33 palavras, destinos das bibliotecas, sem persistência e modo sem JS: OK.');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
