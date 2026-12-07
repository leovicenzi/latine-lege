const assert=require('node:assert/strict');
const path=require('node:path');
const{pathToFileURL}=require('node:url');
const{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||undefined});
 try{
  const context=await browser.newContext({offline:true,viewport:{width:1280,height:950}}),errors=[],external=[];
  context.on('page',p=>{p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});});
  const reader=await context.newPage(),readerUrl=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  const url=pathToFileURL(path.resolve(__dirname,'../adendos/genesis-1-3/index.html')).href;
  await reader.goto(readerUrl+'#Genesis/1/3');await reader.waitForFunction(()=>document.querySelector('#verse-select').value==='3');
  assert.match(await reader.locator('#biblioteca-link').getAttribute('href'),/genesis-1-3\/index.html$/);
  await reader.click('#mark-read');const opening=reader.waitForEvent('popup');await reader.click('#biblioteca-link');const page=await opening;
  await page.waitForSelector('#descobertas');
  for(const [selector,count]of [['.ad-edition',22],['.ad-word',8],['.ad-comment',13],['.ad-reception',3],['.ad-etymology',8]])assert.equal(await page.locator(selector).count(),count);
  assert.equal(await page.locator('#comparar-3 details > p:not(.ad-refs)').isVisible(),false);
  await page.locator('#comparar-3 summary').focus();await page.keyboard.press('Enter');assert.match(await page.locator('#comparar-3 details > p:not(.ad-refs)').innerText(),/ordem.*realização/);
  for(const hash of ['#etimologia-3','#etimologia-6','#comentario-ramban','#edicao-figueiredo']){
   await page.goto(url+hash);await page.waitForFunction(id=>document.querySelector(id).open,hash);
   for(const width of [375,320]){await page.setViewportSize({width,height:812});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),hash+' '+width);}
  }
  assert.match(await page.locator('#edicao-figueiredo blockquote').innerText(),/Deos: Faça-se a luz; e foi feita a luz\./);
  await page.goto(url+'#etimologia-4');await page.waitForFunction(()=>document.querySelector('#etimologia-4').open);
  assert.match(await page.locator('#etimologia-4').innerText(),/cognato distante/);
  await page.screenshot({path:'/tmp/latine-lege-gn13-mobile.png'});
  await page.setViewportSize({width:1280,height:950});await page.goto(url);await page.screenshot({path:'/tmp/latine-lege-gn13-desktop.png'});
  assert.equal(await reader.locator('#mark-read').getAttribute('aria-pressed'),'true');
  await page.emulateMedia({colorScheme:'dark'});assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(24, 29, 26)');
  await page.emulateMedia({media:'print'});assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');await page.emulateMedia({media:'screen'});
  await page.getByRole('link',{name:'← Biblioteca de Gn 1,2'}).click();await page.getByRole('link',{name:'Continuar: Biblioteca de Gn 1,3 →'}).click();assert.match(page.url(),/genesis-1-3\/index.html$/);
  const nojs=await browser.newContext({offline:true,javaScriptEnabled:false});const staticPage=await nojs.newPage();await staticPage.goto(url);
  await staticPage.locator('#comentario-beda summary').click();assert.equal(await staticPage.locator('#comentario-beda blockquote').isVisible(),true);
  await staticPage.locator('#comparar-1 summary').click();assert.equal(await staticPage.locator('#comparar-1 details > p:not(.ad-refs)').isVisible(),true);
  await staticPage.goto(pathToFileURL(path.resolve(__dirname,'../licoes.html')).href);assert.equal(await staticPage.locator('a[href="adendos/genesis-1-3/index.html"]').count(),1);
  const blocked=await browser.newContext({offline:true});await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
  const denied=await blocked.newPage();denied.on('pageerror',e=>errors.push(e.message));await denied.goto(url+'#etimologia-1');await denied.waitForFunction(()=>document.querySelector('#etimologia-1').open);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('Gn1,3: 22 traduções/8 posições/13 comentários, etimologia, nova aba e marcas preservadas, offline/file, noJS, teclado, storage bloqueado, mobile320/375, temas/print: OK.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
