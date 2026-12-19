// Comparação local dos dois arranjos, não de aprendizagem.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'../..');
const url = pathToFileURL(path.join(root,'dist/ux-leitura/index.html')).href;
const source = fs.readFileSync(path.join(root,'corpus/vulgate/Genesis.txt'),'utf8')
  .split('\n').slice(0,3).map(line=>line.split('\t')[2]);
const base = '#continuo/Genesis/1/';
const passage = n => `.passage:nth-child(${n})`;
const word = (n,i) => `${passage(n)} .latin button:nth-child(${i})`;
const dei = word(2,15);
async function exposed(page,selector) {
  return page.locator(selector).evaluate(el=>{
    const r=el.getBoundingClientRect();
    return r.height>0 && r.top>=0 && r.bottom<=innerHeight &&
      el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  });
}
async function compare(browser,width) {
  const p = await browser.newPage({offline:true,viewport:{width,height:width===1280?800:740}});
  p.setDefaultTimeout(4000);
  const errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  await p.addInitScript(()=>{
    for(const key of ['localStorage','sessionStorage']) Object.defineProperty(window,key,{get(){throw Error('bloqueado');}});
  });
  await p.goto(url);
  const top = async selector=>Math.round((await p.locator(selector).boundingBox()).y);
  const focal = await top('#latin');
  await p.click('#next');
  await p.click('#latin button:nth-child(15)');
  assert.equal(await exposed(p,'#latin button:nth-child(15)'),false);
  assert.ok(await exposed(p,'#mark'));
  await p.click('#mark');
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>location.hash==='#Genesis/1/2');
  await p.click('#mode');
  assert.equal(new URL(p.url()).hash,base+'2');
  await p.goto(url+base+'1');
  await p.waitForSelector('.passage:first-child > button[aria-current=true]');
  await p.evaluate(()=>window.scrollTo(0,0));
  const continuous = await top('.passage:first-child .latin');
  assert.deepEqual(await p.locator('.passage .latin').allTextContents(),source);
  await p.locator(dei).focus();
  await p.keyboard.press('Enter');
  assert.equal(new URL(p.url()).hash,base+'2/15');
  assert.equal(await p.getAttribute('#mark','aria-pressed'),'true');
  assert.equal(await p.textContent('#encounter strong'),'Deus');
  assert.equal(await p.textContent('#gloss'),'de Deus');
  for (const sel of [dei,'#gloss','#hint','#mark']) assert.ok(await exposed(p,sel),`${width}: ${sel}`);
  assert.equal(await p.evaluate(()=>document.activeElement.id),'inline-title');
  const scroll = await p.evaluate(()=>Math.round(scrollY));
  await p.click('#review');
  assert.equal(await p.locator('#cards details[open]').count(),0);
  await p.keyboard.press('Escape');
  await p.waitForSelector(`${dei}:focus`);
  assert.ok(await p.isVisible('#inline'));
  await p.click('#explore');
  assert.match(await p.getAttribute('#passage-links a:first-child','href'),/genesis-1-2\/index.html#traducoes$/);
  await p.click('#close');
  await p.waitForSelector(`${dei}:focus`);
  await p.keyboard.press('Escape');
  assert.equal(await p.isVisible('#inline'),false);
  assert.ok(await exposed(p,dei));
  await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(()=>document.activeElement.textContent),'ferebátur');
  await p.click(`${passage(3)} > button`);
  await p.click('#translation > summary');
  assert.match(await p.textContent('#reading'),/Seja feita a luz/);
  await p.click('#construction > summary');
  await p.click('#mark-construction');
  await p.click('#dismiss');
  await p.click(word(3,4));
  await p.click('#mark');
  await p.click(word(3,8));
  assert.equal(await p.getAttribute('#mark','aria-pressed'),'false');
  assert.equal(await p.locator('.passage [aria-expanded=true]').count(),1);
  assert.equal(await p.isVisible('#encounter'),false);
  await p.click('#mode');
  assert.equal(await p.textContent('#latin'),source[2]);
  assert.equal(await p.textContent('#count'),'(3)');
  assert.equal(await p.isVisible('#support'),true);
  await p.goto(url+base+'2/15');
  await p.waitForSelector(`${dei}[aria-expanded=true]`);
  await p.reload();
  assert.equal(await p.textContent('#count'),'');
  assert.equal(await p.textContent('#inline-title'),'Dei');
  assert.equal(await p.getAttribute('#full','href'),'../../index.html#Genesis/1/2/15');
  await p.click('#more summary');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.click('#dismiss');
  for (const [v,line] of source.entries()) {
    for (const [i,surface] of line.split(' ').entries()) {
      const sel = word(v+1,i+1);
      await p.locator(sel).scrollIntoViewIfNeeded();
      await p.click(sel);
      assert.equal(new URL(p.url()).hash,`${base}${v+1}/${i+1}`);
      if (v === 0) {
        assert.equal(await p.textContent('#word-tree figcaption i'),surface);
        assert.ok(await p.locator(sel).evaluate(el=>{
          const r=el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }),`${width}: ${surface} deve continuar acessível`);
      } else {
        assert.equal(await p.textContent('#inline-title'),surface);
        for (const item of [sel,'#gloss','#hint','#mark']) assert.ok(await exposed(p,item),`${width}: ${surface} ${item}`);
      }
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
  }
  await p.emulateMedia({media:'print'});
  assert.equal(await p.isVisible('#inline'),false);
  assert.equal(await p.locator('.passage .latin:visible').count(),3);
  assert.deepEqual(errors,[]);
  console.log(`${width}: topo focal ${focal}, sequência ${continuous}; Dei, glosa, pista e marca juntos; scrollY ${scroll}.`);
  await p.close();
}
async function lowViewport(browser) {
  const p = await browser.newPage({offline:true,viewport:{width:320,height:420}});
  await p.goto(url+base+'2');
  for (const size of ['100%','200%']) {
    await p.evaluate(value=>document.documentElement.style.fontSize=value,size);
    const first = word(2,1);
    await p.locator(first).focus();
    await p.keyboard.press('Enter');
    assert.ok(await exposed(p,'#inline-title'),size);
    assert.ok(await exposed(p,'#dismiss'),size);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),size);
    await p.keyboard.press('Escape');
    assert.ok(await exposed(p,first));
    assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Terra');
  }
  await p.close();
  console.log('320×420: título, saída e retorno a Terra com fonte normal e ampliada.');
}
(async()=>{
  const browser = await chromium.launch();
  try {
    await lowViewport(browser);
    for(const width of [1280,375,320]) await compare(browser,width);
  }
  finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
