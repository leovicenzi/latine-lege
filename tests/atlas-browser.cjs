const assert = require('node:assert/strict'), path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
(async () => {
 const browser = await chromium.launch({headless:true, channel:process.env.PLAYWRIGHT_CHANNEL || undefined});
 try {
  const context = await browser.newContext({offline:true, viewport:{width:1440,height:1050}}), errors=[], external=[];
  context.on('page', p => {p.on('pageerror', e => errors.push(e.message)); p.on('request', r => {if (/^https?:/.test(r.url())) external.push(r.url());});});
  const page = await context.newPage(), root = pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  const url = pathToFileURL(path.resolve(__dirname,'../atlas/index.html')).href;
  await page.goto(root); await page.click('#mark-read');
  // Protótipo arquivado: não há entrada pelo leitor nem publicação no Pages.
  assert.equal(await page.getByRole('link',{name:/Atlas das palavras/}).count(),0);
  const map = await context.newPage(); await map.goto(url); await map.waitForSelector('#atlas-controls:visible');
  assert.equal(await page.locator('#mark-read').getAttribute('aria-pressed'),'true');
  assert.equal(await map.locator('#atlas-year').inputValue(),'400');
  assert.match(await map.locator('#atlas-detail').innerText(),/aquas/);
  assert.equal(await map.locator('#atlas-map .at-node:not([hidden])').count(),5);
  assert.equal(await map.locator('#atlas-map [data-node="aqua-ro"]').isVisible(),false);
  await map.locator('[data-preset="2026"]').click();
  assert.equal(await map.locator('#atlas-map [data-node="aqua-ro"]').isVisible(),true);
  assert.equal(await map.locator('#atlas-map [data-node="aqua-egua"]').isVisible(),false);
  await map.locator('[data-pick="aqua-ro"]').click(); assert.match(await map.locator('#atlas-detail').innerText(),/apă/);
  await map.locator('[data-preset="1120"]').click(); assert.equal(await map.locator('#atlas-map [data-node="aqua-ewe"]').isVisible(),true);
  assert.equal(await map.locator('#atlas-map [data-node="aqua-eaue"]').isVisible(),false);
  await map.locator('#atlas-year').focus(); await map.keyboard.press('ArrowRight'); assert.equal(await map.locator('#atlas-year').inputValue(),'1121');
  await map.click('#atlas-next'); assert.equal(await map.locator('#atlas-year').inputValue(),'1185');
  await map.selectOption('#atlas-family','abyssus'); await map.locator('[data-preset="2026"]').click();
  assert.ok(await map.locator('#atlas-map .at-hypothesis:not([hidden])').count()>0);
  await map.locator('[data-pick="abyssus-pt"]').click(); assert.match(await map.locator('#atlas-detail').innerText(),/intermediário/);
  await map.uncheck('#atlas-history'); assert.equal(await map.locator('#atlas-map .at-history-node:not([hidden])').count(),0);
  await map.selectOption('#atlas-family','lux'); await map.locator('[data-preset="-500"]').click();
  assert.equal(await map.locator('#atlas-map .at-node:not([hidden])').count(),0); assert.match(await map.locator('#atlas-detail').innerText(),/não filho de lux/);
  await map.locator('[data-preset="400"]').first().click();
  await map.locator('#atlas-map [data-node="lux-bible"]').focus(); await map.keyboard.press('Enter');
  assert.match(await map.locator('#atlas-detail blockquote').innerText(),/Dixítque Deus: Fiat lux. Et facta est lux./);
  const reading = map.waitForEvent('popup'); await map.locator('#atlas-detail a').filter({hasText:/Ler Gn/}).click(); const reader = await reading;
  await reader.waitForFunction(() => document.querySelector('#verse-select').value==='3'); assert.equal(await reader.locator('#mark-read').getAttribute('aria-pressed'),'false'); await reader.close();
  await map.selectOption('#atlas-family','aqua'); await map.locator('[data-preset="2026"]').click();
  await map.screenshot({path:'/tmp/ll-atlas-desktop.png',fullPage:true});
  for (const theme of ['light','dark']) {
   await map.selectOption('#theme-select',theme);
   const contrast = await map.locator('.at-legend li').evaluateAll(items => {
    const lum = color => {const rgb=color.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
    return items.map(el=>{const a=lum(getComputedStyle(el).color),b=lum(getComputedStyle(el.closest('.at-map-card')).backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);});
   }); assert.ok(Math.min(...contrast)>=4.5, theme+' legend contrast '+Math.min(...contrast));
  }
  for (const width of [320,375]) {
   await map.setViewportSize({width,height:850});
   assert.ok(await map.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), 'mobile '+width);
   await map.locator('#atlas-catalogue').evaluate(el=>el.open=true);
   await map.locator('#atlas-catalogue details').evaluateAll(ds=>ds.forEach(d=>d.open=true));
   assert.ok(await map.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), 'expanded mobile '+width);
  }
  await map.locator('#atlas-catalogue').evaluate(el=>el.open=false); await map.selectOption('#theme-select','light');
  await map.locator('#atlas-workspace').scrollIntoViewIfNeeded(); await map.screenshot({path:'/tmp/ll-atlas-mobile.png'});
  await map.selectOption('#theme-select','dark'); await map.emulateMedia({media:'print'});
  assert.equal(await map.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
  assert.equal(await map.locator('.at-sea').evaluate(el=>getComputedStyle(el).fill),'rgb(255, 255, 255)');
  await map.emulateMedia({media:'screen'});
  assert.deepEqual(await map.evaluate(()=>Object.keys(localStorage)),['latine-lege-theme']);
  await map.reload(); assert.equal(await map.locator('#atlas-year').inputValue(),'400'); assert.equal(await map.locator('#atlas-family').inputValue(),'aqua');
  const nojs = await browser.newContext({offline:true,javaScriptEnabled:false,viewport:{width:320,height:850}}), staticPage=await nojs.newPage();
  await staticPage.goto(url); assert.equal(await staticPage.locator('#atlas-controls').isVisible(),false);
  await staticPage.locator('#atlas-catalogue>summary').click(); await staticPage.locator('#etapa-aqua-ro>summary').click();
  assert.match(await staticPage.locator('#etapa-aqua-ro').innerText(),/apă/);
  assert.ok(await staticPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const blocked = await browser.newContext({offline:true});
  await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
  const denied=await blocked.newPage(); denied.on('pageerror',e=>errors.push(e.message)); await denied.goto(url);
  await denied.selectOption('#theme-select','dark'); await denied.selectOption('#atlas-family','spiritus');
  await denied.locator('[data-preset="2026"]').click(); assert.match(await denied.locator('#atlas-detail').innerText(),/espírito/);
  assert.deepEqual(external,[]); assert.deepEqual(errors,[]);
  console.log('Atlas: tempo/etapas sem interpolação, famílias, evidência, hipótese, teclado, referências em nova aba, sessão preservada, AA/temas/print, mobile320/375, offline/file, noJS e armazenamento bloqueado: OK.');
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
