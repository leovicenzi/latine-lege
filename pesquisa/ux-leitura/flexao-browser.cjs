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

async function check(browser,url,destination,isolated) {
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
    await page.click('#mark');
    await page.click('#more summary');
    assert.equal(await page.isVisible('#external-note'),isolated);
    if (!isolated) assert.equal(await page.locator('#flexion-fallback a').getAttribute('href'),publicSite+library+'#flexoes-3');
    const [popup] = await Promise.all([page.waitForEvent('popup'),page.getByRole('link',{name:/^Consultar flexões/}).click()]);
    await popup.waitForFunction(()=>document.getElementById('flexoes-3')?.open);
    assert.equal(popup.url(),destination+'#flexoes-3');
    assert.equal(await popup.evaluate(()=>window.opener),null);
    await popup.close();
    assert.match(await page.textContent('#gloss'),/criou/i);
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
      for(const prefix of ['','continuo/']) {
        const hash = '#'+prefix+'Genesis/1/1/3';
        await check(browser,pathToFileURL(prototype).href+hash,pathToFileURL(path.join(root,library)).href,false);
        const preview = `http://127.0.0.1:${server.address().port}`;
        assert.equal((await fetch(preview+'/'+library)).status,404);
        await check(browser,preview+'/index.html'+hash,publicSite+library,true);
      }
      console.log('Flexões: ficha aberta, nova aba e marca preservada em file:// e na prévia HTTP isolada, nos dois modos.');
    } finally { await browser.close(); }
  } finally { server.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
