const assert=require('node:assert/strict');
const path=require('node:path');
const{pathToFileURL}=require('node:url');
const{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||undefined});
 try{
  const context=await browser.newContext({offline:true,viewport:{width:1280,height:950}}),errors=[],external=[];
  context.on('page',p=>{p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});});
  const page=await context.newPage(),url=pathToFileURL(path.resolve(__dirname,'../jogo/index.html')).href;
  await page.goto(url);const data=await page.locator('#game-data').evaluate(e=>JSON.parse(e.textContent));assert.equal(data.steps.length,14);
  assert.equal(await page.locator('#start').isVisible(),true);assert.equal(await page.locator('#play').isVisible(),false);
  await page.setViewportSize({width:375,height:812});await page.screenshot({path:'/tmp/latine-lege-jogo-v2-abertura.png'});
  await page.locator('#start').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('#step-title').evaluate(e=>e===document.activeElement),true);
  assert.equal(await page.locator('#primary').isDisabled(),true);assert.equal(await page.locator('#feedback').isVisible(),false);
  const first=data.steps[0],wrong=first.options.find(o=>!o.correct),correct=first.options.find(o=>o.correct);
  await page.locator(`[data-choice="${correct.id}"]`).focus();await page.keyboard.press('Enter');assert.equal(await page.locator(`[data-choice="${correct.id}"]`).getAttribute('aria-pressed'),'true');
  await page.keyboard.press('Escape');assert.equal(await page.locator('#primary').isDisabled(),true);
  await page.locator(`[data-choice="${wrong.id}"]`).click();await page.locator('#primary').click();assert.equal(await page.locator('#primary').isDisabled(),true);assert.match(await page.locator('#feedback').innerText(),new RegExp(wrong.feedback.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
  assert.equal(await page.locator('#feedback').evaluate(e=>e===document.activeElement),true);
  await page.locator(`[data-choice="${correct.id}"]`).click();await page.locator('#primary').click();assert.match(await page.locator('#feedback').innerText(),/É essa relação/);
  assert.equal(await page.locator('#primary').innerText(),'Continuar →');
  const opening=page.waitForEvent('popup');await page.locator('#feedback a').click();const library=await opening;await library.waitForSelector('#conteudo');assert.match(library.url(),/genesis-1-1/);assert.equal(await page.locator('.challenge').getAttribute('data-step'),first.id);await library.close();
  await page.locator('#primary').click();
  for(let i=1;i<data.steps.length;i++){
   const s=data.steps[i];assert.equal(await page.locator('.challenge').getAttribute('data-step'),s.id);
   assert.equal(await page.locator('#feedback').isVisible(),false);
   assert.match(await page.locator('#library-link').getAttribute('href'),new RegExp(`genesis-1-${s.verse}/index.html$`));
   const quotes=await page.locator('.quote-card blockquote').allTextContents();assert.deepEqual(quotes,s.quotes.map(q=>q.text));
   for(const width of [320,375]){await page.setViewportSize({width,height:812});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),s.id+' '+width);}
   if(i===1){await page.locator('#help').click();assert.equal(await page.locator('#instruction').innerText(),s.hint);}
   if(i===2){await page.locator('#help').click();await page.locator('#help').click();assert.match(await page.locator('#feedback').innerText(),/Leitura mostrada com ajuda/);}
   else{await page.locator(`[data-choice="${s.options.find(o=>o.correct).id}"]`).click();await page.locator('#primary').click();}
   if(s.id==='deus-dei'){await page.setViewportSize({width:1280,height:950});await page.screenshot({path:'/tmp/latine-lege-jogo-v2-desktop.png'});}
   if(s.id==='facta-est')await page.screenshot({path:'/tmp/latine-lege-jogo-v2-mobile.png'});
   await page.locator('#primary').click();
  }
  assert.equal(await page.locator('.verse-summary').count(),3);assert.equal(await page.locator('.session-results li').count(),14);assert.match(await page.locator('.summary').innerText(),/não uma prova independente/);
  await page.locator('.session-results summary').click();const labels=await page.locator('.session-results strong').allTextContents();assert.deepEqual(labels.slice(0,3),['Após novas tentativas','Com pista','Leitura mostrada']);assert.equal(labels[3],'1ª conferência · sem pista');
  await page.selectOption('#theme-select','dark');assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),['latine-lege-theme']);
  for(const preference of ['dark','system']){
   await page.emulateMedia({media:'screen',colorScheme:'dark'});
   await page.selectOption('#theme-select',preference);await page.emulateMedia({media:'print',colorScheme:'dark'});
   assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
   assert.equal(await page.locator('html').evaluate(e=>getComputedStyle(e).getPropertyValue('--ink').trim()),'#000');
   assert.equal(await page.locator('html').evaluate(e=>getComputedStyle(e).getPropertyValue('--accent').trim()),'#000');
  }
  await page.emulateMedia({media:'screen',colorScheme:'light'});await page.selectOption('#theme-select','dark');
  await page.locator('#again').click();assert.equal(await page.locator('.challenge').getAttribute('data-step'),'criacao');assert.equal(await page.locator('#feedback').isVisible(),false);assert.equal(await page.locator('#progress').getAttribute('value'),'0');
  await page.reload();assert.equal(await page.locator('#welcome').isVisible(),true);assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  const blocked=await browser.newContext({offline:true});await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));const denied=await blocked.newPage();denied.on('pageerror',e=>errors.push(e.message));await denied.goto(url);await denied.click('#start');await denied.click('#help');await denied.click('#help');assert.match(await denied.locator('#feedback').innerText(),/com ajuda/);await denied.selectOption('#theme-select','light');assert.equal(await denied.locator('html').getAttribute('data-theme'),'light');
  const nojs=await browser.newContext({offline:true,javaScriptEnabled:false,viewport:{width:320,height:812}}),staticPage=await nojs.newPage();await staticPage.goto(url);assert.equal(await staticPage.locator('#start').isVisible(),false);await staticPage.getByRole('link',{name:'Ler as comparações sem JavaScript'}).click();assert.equal(await staticPage.locator('article').count(),14);assert.equal(await staticPage.locator('article details p').first().isVisible(),false);await staticPage.locator('article summary').first().focus();await staticPage.keyboard.press('Enter');assert.equal(await staticPage.locator('article details p').first().isVisible(),true);assert.ok(await staticPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('Jogo v2: 14 desafios/3 versículos, latim exato, erros/pistas/revelação, teclado/foco, fontes em outra aba, sequência, reinício, sem persistência, offline/file, mobile320/375, print e alternativa noJS: OK.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
