const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL,fileURLToPath} = require('node:url');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'../..');
const url = pathToFileURL(path.join(root,'dist/ux-leitura/index.html')).href;
const source = fs.readFileSync(path.join(root,'corpus/vulgate/Genesis.txt'),'utf8').split('\n').slice(0,31).map(line=>line.split('\t')[2]);
const lesson = n=>JSON.parse(fs.readFileSync(path.join(root,`editorial/licoes/Genesis-1-${n}.json`),'utf8'));
const passage = n=>`.passage:nth-child(${n})`;
const word = (n,i)=>`${passage(n)} .latin button:nth-child(${i})`;
const examples = require('../../editorial/apoio-gn-1/construcoes-gn-1-7.json');
const later = require('../../editorial/apoio-gn-1/capitulo-gn-1.json');
const noOverflow = async page=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));

async function follow(page,selector,hash) {
  const link = page.locator(selector);
  assert.equal(await link.getAttribute('target'),'_blank');
  assert.equal(await link.getAttribute('rel'),'noopener');
  const [tab] = await Promise.all([page.waitForEvent('popup'),link.click()]);
  await tab.waitForLoadState('domcontentloaded');
  assert.equal(new URL(tab.url()).hash,hash);
  assert.equal(await tab.evaluate(()=>window.opener),null);
  if (hash.startsWith('#Genesis/')) await tab.waitForSelector('#verse-1[data-active="true"]');
  else assert.equal(await tab.locator(hash).count(),1);
  await tab.close();
}
async function run(browser,width) {
  const page = await browser.newPage({offline:true,viewport:{width,height:width===1280?800:740},colorScheme:width===375?'dark':'light'});
  page.setDefaultTimeout(6000);
  const errors=[], requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(r.url()));
  await page.addInitScript(()=>{for(const key of ['localStorage','sessionStorage']) Object.defineProperty(window,key,{get(){throw Error('bloqueado');}});});
  await page.goto(url);
  assert.deepEqual(await page.locator('.passage .latin').allTextContents(),source);
  assert.equal(await page.locator('#previous,#next,#mode').count(),0);
  assert.equal(await page.isVisible('#inline'),false);
  await noOverflow(page);
  for (let n=1;n<=31;n++) {
    const number = page.getByRole('button',{name:`${n}: tradução e gramática de Gn 1,${n}`,exact:true});
    await number.focus();
    await page.keyboard.press('Enter');
    assert.equal(await number.getAttribute('aria-expanded'),'true');
    const reading = n<=7 ? lesson(n).reading : later[n-8][1];
    const grammar = n<=7 ? examples[n-1] : later[n-8][2];
    assert.equal(await page.textContent('#reading'),reading);
    assert.deepEqual(await page.locator('#sentence-guide dt').allTextContents(),grammar.map(row=>row[0]));
    assert.deepEqual(await page.locator('#sentence-guide dd').allTextContents(),grammar.map(row=>row[1]));
    assert.equal(await page.isVisible('#matos'),false);
    if(n<=7) {
      await page.getByText('Tradução de Matos Soares',{exact:true}).click();
      assert.equal(await page.textContent('#matos'),lesson(n).translation);
    } else assert.equal(await page.isVisible('#matos-detail'),false);
    await noOverflow(page);
    if(n===2) await page.click('#mark-construction');
    await page.keyboard.press('Escape');
    assert.equal(await page.isVisible('#inline'),false);
    assert.equal(await number.evaluate(el=>document.activeElement===el),true);
  }
  await page.click(word(2,15));
  assert.equal(new URL(page.url()).hash,'#Genesis/1/2/15');
  await page.click('#tree-help');
  assert.equal(await page.textContent('#gloss'),lesson(2).words[14].gloss);
  assert.equal(await page.textContent('#encounter strong'),'Deus');
  await page.click('#mark');
  await page.click('#more summary');
  await follow(page,'#word-links a:first-child','#etimologia-15');
  assert.equal(await page.getAttribute('#mark','aria-pressed'),'true');
  await page.keyboard.press('Escape');
  await page.waitForSelector(word(2,15)+':focus');
  await page.click('#review');
  assert.equal(await page.locator('#cards article').count(),2);
  assert.equal(await page.locator('#cards details[open]').count(),0);
  await page.locator('#cards summary').last().click();
  assert.match(await page.textContent('#cards'),/de Deus/);
  await page.click('#close');
  await page.click('#explore');
  await follow(page,'#passage-links a:nth-child(2)','#comentarios');
  await page.click('#close');
  await follow(page,'#continue','#Genesis/2/1');
  await page.reload();
  assert.equal(await page.textContent('#count'),'');
  // Endereços antigos continuam abrindo a ocorrência, na apresentação única.
  await page.goto(url+'#continuo/Genesis/1/3/8');
  await page.waitForSelector('#tree-overlay:not([hidden])');
  assert.equal(await page.textContent('#word-tree figcaption i'),'lux.');
  assert.equal(new URL(page.url()).hash,'#Genesis/1/3/8');
  await page.click('#tree-close');
  await page.emulateMedia({media:'print'});
  assert.equal(await page.locator('.passage .latin:visible').count(),31);
  assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(255, 255, 255)');
  assert.deepEqual(errors,[]);
  assert.ok(requests.every(r=>r.startsWith('file:')&&!r.includes('indices-data.js')));
  console.log(`${width}px: sequência, números, tradução, flexões, revisão e retorno: OK.`);
  await page.close();
}
async function allLinks(browser) {
  const page = await browser.newPage({offline:true});
  await page.goto(url);
  for(let n=1;n<=3;n++) {
    const words=lesson(n).words;
    for(let i=0;i<words.length;i++) {
      await page.click(word(n,i+1));
      await page.click('#tree-help');
      assert.equal(await page.textContent('#gloss'),words[i].gloss);
      assert.equal(await page.textContent('#hint'),words[i].hint);
      const links = await page.locator('#word-links a').evaluateAll(xs=>xs.map(a=>a.href));
      assert.equal(new URL(links.pop()).hash,`#Genesis/1/${n}/${i+1}`);
      assert.equal(links.length,n===1?3:2);
      for(const href of links) {
        const dst = new URL(href);
        assert.ok(dst.pathname.endsWith(`/adendos/genesis-1-${n}/index.html`));
        assert.ok(fs.readFileSync(fileURLToPath(dst),'utf8').includes(`id="${dst.hash.slice(1)}"`),dst.href);
      }
      await page.click('#close');
      await page.waitForSelector(word(n,i+1)+':focus');
    }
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
    await plain.locator('noscript .static-construction').last().locator('summary').click();
    assert.match(await plain.locator('noscript .static-construction[open]').textContent(),/sexto dia/);
    await plain.getByRole('link',{name:'Consultar as lições sem JavaScript na cópia local'}).click();
    assert.equal(await plain.locator('main section').count(),7);
    console.log('33 fichas: glosas, destinos e modo sem JS: OK.');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
