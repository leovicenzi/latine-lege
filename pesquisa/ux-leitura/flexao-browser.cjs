const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'../..');
const prototype = path.join(root,'dist/ux-leitura/index.html');
const library = 'adendos/genesis-1-1/index.html';
const publicSite = 'https://leovicenzi.github.io/latine-lege/';

async function check(browser,url,destination,isolated,{anchor,label,alternative,gloss}) {
  const context = await browser.newContext({offline:!isolated,viewport:{width:320,height:740}});
  try {
    if (isolated) {
      // Exercise navigation without depending on an internet connection or the current deployment.
      const routes = new Map([[library,'text/html; charset=utf-8'],['assets/adendo.js','text/javascript']]);
      await context.route(publicSite+'**',async route=>{
        const resource = route.request().url().slice(publicSite.length).split(/[?#]/)[0];
        if (!routes.has(resource)) return route.fulfill({status:404});
        await route.fulfill({body:await fs.readFile(path.join(root,resource)),contentType:routes.get(resource)});
      });
    }
    const page = await context.newPage();
    await page.goto(url);
    await page.click('#tree-help');
    await page.click('#mark');
    await page.click('#more summary');
    assert.equal(await page.isVisible('#external-note'),isolated);
    if (!isolated) {
      await page.click('#library-fallback summary');
      const fallback = page.locator('#public-word-links').getByRole('link',{name:alternative});
      assert.equal(await fallback.getAttribute('href'),publicSite+library+'#'+anchor);
    }
    const [popup] = await Promise.all([page.waitForEvent('popup'),page.locator('#word-links').getByRole('link',{name:label}).click()]);
    await popup.waitForFunction(id=>document.getElementById(id)?.open,anchor);
    assert.equal(popup.url(),destination+'#'+anchor);
    assert.equal(await popup.evaluate(()=>window.opener),null);
    await popup.close();
    assert.equal(await page.textContent('#gloss'),gloss);
    assert.equal(await page.getAttribute('#mark','aria-pressed'),'true');
  } finally { await context.close(); }
}
(async()=>{
  const server = createServer(async (req,res)=>{
    if(req.url !== '/index.html') { res.writeHead(404).end(); return; }
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(await fs.readFile(prototype));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    const browser = await chromium.launch();
    try {
      const cases = [
        {position:3,anchor:'flexoes-3',label:/^Consultar flexões/,alternative:/^Flexões/,gloss:'criou'},
        {position:1,anchor:'etimologia-1',label:/^Investigar a etimologia/,alternative:/^Etimologia/,gloss:'em'}
      ];
      const preview = `http://127.0.0.1:${server.address().port}`;
      assert.equal((await fetch(preview+'/'+library)).status,404);
      for(const prefix of ['','continuo/']) for(const sample of cases) {
        const hash = '#'+prefix+'Genesis/1/1/'+sample.position;
        await check(browser,pathToFileURL(prototype).href+hash,pathToFileURL(path.join(root,library)).href,false,sample);
        await check(browser,preview+'/index.html'+hash,publicSite+library,true,sample);
      }
      console.log('Flexões e etimologia: fichas abertas, nova aba e marca preservada em file:// e na prévia HTTP isolada; endereços novos e legados.');
    } finally { await browser.close(); }
  } finally { server.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
