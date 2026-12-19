const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const url = pathToFileURL(path.resolve(__dirname,'../../dist/ux-leitura/index.html')).href;

async function check(browser,width,javaScriptEnabled,colorScheme) {
  const page = await browser.newPage({offline:true,viewport:{width,height:800},javaScriptEnabled,colorScheme});
  const requests=[];
  page.on('request',request=>requests.push(request.url()));
  await page.goto(url);
  const tree = page.locator('#etym-tree');
  const summary = tree.locator(':scope > summary');
  assert.equal(await tree.locator('figure').isVisible(),false);
  await summary.focus();
  await page.keyboard.press('Enter');
  assert.equal(await tree.locator('figure').isVisible(),true);
  assert.deepEqual(await tree.locator('.etym-canopy li strong').allTextContents(),['terra','tierra','terra']);
  assert.deepEqual(await tree.locator('.etym-canopy li strong').evaluateAll(xs=>xs.map(x=>x.lang)),['pt','es','it']);
  assert.equal(await tree.locator('.etym-trunk p[lang=la]').textContent(),'terra');
  assert.deepEqual(await tree.locator('.etym-roots li strong').allTextContents(),['*tersā','*ters-']);
  assert.equal(await tree.locator('.etym-roots li').first().evaluate(el=>getComputedStyle(el).borderTopStyle),'dashed');
  assert.ok(await tree.locator('figure').evaluate(el=>el.scrollWidth<=el.clientWidth && document.documentElement.scrollWidth<=innerWidth));
  assert.ok(await tree.locator('.etym-canopy li').evaluateAll(xs=>xs.every(x=>x.scrollWidth<=x.clientWidth+1)));
  const notes = tree.locator('.etym-context details');
  await notes.locator('summary').click();
  assert.equal(await notes.locator('a[target="_blank"][rel="noopener"]').count(),4);
  assert.ok(requests.every(request=>request.startsWith('file:')));
  if(process.env.LL_ETYM_SCREENSHOT && width===375) await tree.locator('figure').screenshot({path:process.env.LL_ETYM_SCREENSHOT});
  await page.close();
}
(async()=>{
  const browser = await chromium.launch();
  try {
    await check(browser,1280,true,'light');
    await check(browser,375,true,'dark');
    await check(browser,320,false,'light');
  } finally { await browser.close(); }
  console.log('Árvore: três galhos, tronco e reconstruções distintos; teclado, offline e sem JS a 320 px: OK.');
})().catch(error=>{console.error(error);process.exitCode=1;});
