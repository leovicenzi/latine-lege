const assert=require('node:assert/strict'),path=require('node:path');
const{pathToFileURL}=require('node:url');
const{chromium}=require('playwright');
const{assertTableLayout}=require('./layout-browser.cjs');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||undefined});
 try{
  const context=await browser.newContext({offline:true,viewport:{width:1280,height:1000}}),errors=[],external=[];
  context.on('page',p=>{p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});});
  const page=await context.newPage(),url=pathToFileURL(path.resolve(__dirname,'../index.html')).href,standalone=pathToFileURL(path.resolve(__dirname,'../estatisticas/gramatica/index.html')).href;
  await page.goto(url);await page.click('#mark-read');await page.click('#tab-statistics');await page.locator('#grammar-dashboard').scrollIntoViewIfNeeded();
  assert.equal(await page.locator('#grammar-title').isVisible(),true);assert.match(await page.locator('.gm-warning').innerText(),/Nenhum mapa parcial representa/);
  assert.equal(await page.locator('.gm-pair .gm-heat').count(),2);assert.equal(await page.locator('.gm-pair .gm-heat').first().locator('tbody tr').count(),7);
  assert.match(await page.locator('.gm-kpis').innerText(),/612.431/);assert.match(await page.locator('.gm-kpis').innerText(),/170 substantivos · 98 construções decididas/);
  assert.equal(await page.locator('.gm-verb-profile tbody tr:visible').count(),13);assert.equal(await page.locator('.gm-verb-profile .gm-na').count(),12); // Eleven ambiguity cells and fio perfect: missing inventory, not zero.
  assert.match(await page.locator('.gm-context-verbs').innerText(),/creávit/);assert.match(await page.locator('.gm-context-verbs').innerText(),/facta est/);
  assert.equal(await page.locator('.gm-verb-profile .gm-cell-form').count(),175);
  await assertTableLayout(page,'desktop inicial');
  const verbRegion=page.getByRole('region',{name:'Mapa de construções verbais, com rolagem horizontal'});
  await page.setViewportSize({width:375,height:850});
  await verbRegion.focus();await page.keyboard.press('ArrowRight');
  await page.waitForFunction(()=>document.querySelector('.gm-context-verbs').parentElement.scrollLeft>0);
  await verbRegion.evaluate(el=>el.scrollLeft=0);
  await page.setViewportSize({width:1280,height:1000});
  assert.match(await page.locator('.gm-verb-profile').innerText(),/creaverunt\s*\(0\)/);
  await page.selectOption('#gm-verb-group','4');assert.equal(await page.locator('.gm-verb-profile tbody tr:visible').count(),2);assert.match(await page.locator('.gm-control + p').innerText(),/2 inventários visíveis/);
  await page.selectOption('#gm-verb-group','3');assert.equal(await page.locator('.gm-verb-profile tbody tr:visible').count(),3);await page.selectOption('#gm-verb-group','all');
  await page.locator('.gm-pair details').first().locator('summary').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('.gm-occurrences').first().isVisible(),true);
  const opening=page.waitForEvent('popup');await page.locator('#grammar-dashboard a[href="index.html#Genesis/1/2/15"]').click();const reader=await opening;await reader.waitForFunction(()=>document.querySelector('#verse-select').value==='2');assert.match(reader.url(),/#Genesis\/1\/2\/15$/);await reader.close();assert.equal(await page.locator('#mark-read').getAttribute('aria-pressed'),'true');
  assert.match(await page.locator('.gm-warning').innerText(),/Gn 1,1–31/);
  assert.match(await page.locator('.gm-kpis').innerText(),/538 tokens/);
  assert.match(await page.locator('.gm-kpis').innerText(),/\+3 casos \/ \+3 tempos pendentes/);
  assert.equal(await page.locator('.gm-pair .gm-occurrences').first().locator('li').count(),170);
  assert.equal(await page.locator('.gm-pair .gm-occurrences').nth(1).locator('li').count(),98);
  assert.match(await page.locator('.gm-pair .gm-heat').nth(1).locator('thead').innerText(),/Imper. deponente/);
  const decisions=page.locator('.gm-block').filter({has:page.locator('summary',{hasText:'Decisões lexicais, exclusões e revisão pendente'})}).first();
  await decisions.locator('summary').click();
  assert.match(await decisions.innerText(),/presente histórico\/perfeito/);
  assert.match(await decisions.innerText(),/vescéndum/);
  assert.equal(await decisions.locator('a[href="index.html#Genesis/1/28/17"]').count(),1);
  const last=page.waitForEvent('popup');await page.locator('.gm-pair a[href="index.html#Genesis/1/31/16"]').click();const end=await last;await end.waitForFunction(()=>document.querySelector('#verse-select').value==='31');await end.close();
  assert.equal(await page.locator('#mark-read').getAttribute('aria-pressed'),'true');
  await page.screenshot({path:'/tmp/ll-gramatica-desktop.png',fullPage:false});
  for(const width of [320,375,768,1024,1280,1600]){
   await page.setViewportSize({width,height:850});
   await page.locator('#grammar-dashboard details').evaluateAll(ds=>ds.forEach(d=>d.open=true));
   const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('#grammar-dashboard *')].filter(e=>!e.closest('.gm-scroll')&&e.getBoundingClientRect().right>innerWidth).slice(0,12).map(e=>({tag:e.tagName,class:e.className,text:e.textContent.slice(0,100)}))}));
   assert.ok(layout.scroll<=width,'largura '+width+' '+JSON.stringify(layout));
   await assertTableLayout(page,'todos os detalhes abertos, largura '+width);
  }
  for(const font of ['Arial, sans-serif','Georgia, serif']){
   await page.locator('#grammar-dashboard').evaluate((el,font)=>el.style.fontFamily=font,font);
   await page.setViewportSize({width:1024,height:850});await assertTableLayout(page,'fonte '+font);
  }
  await page.locator('#grammar-dashboard').evaluate(el=>el.style.removeProperty('font-family'));
  await page.setViewportSize({width:375,height:850});
  await page.locator('#grammar-dashboard').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/ll-gramatica-mobile.png'});
  for(const theme of ['light','dark']){
   await page.selectOption('#theme-select',theme);
   await assertTableLayout(page,'tema '+theme);
   const contrast=await page.locator('.gm-heat td:not(.gm-h0):not(.gm-na)').evaluateAll(cells=>{
    const lum=c=>{const rgb=c.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
    return cells.map(e=>{const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05);});
   });assert.ok(Math.min(...contrast)>=4.5,theme+' minimum text contrast '+Math.min(...contrast));
  }
  await page.setViewportSize({width:794,height:1123});
  await page.emulateMedia({media:'print'});await assertTableLayout(page,'impressão em largura A4');assert.equal(await page.locator('.gm-heat td').first().evaluate(e=>getComputedStyle(e).color),'rgb(0, 0, 0)');await page.emulateMedia({media:'screen'});
  assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),['latine-lege-theme']);
  await page.goto(standalone);assert.equal(await page.locator('#grammar-title').isVisible(),true);assert.equal(await page.locator('.gm-verb-profile tbody tr:visible').count(),13);
  await page.setViewportSize({width:1280,height:1000});await assertTableLayout(page,'painel independente');await page.screenshot({path:'/tmp/ll-gramatica-painel.png'});
  await page.locator('.gm-context-verbs').locator('..').screenshot({path:'/tmp/ll-gramatica-celulas-corrigidas.png'});
  const nojs=await browser.newContext({offline:true,javaScriptEnabled:false,viewport:{width:320,height:850}}),s=await nojs.newPage();await s.goto(url);await s.getByRole('link',{name:'painel estático de padrões gramaticais'}).click(); // Opens new tab by policy; test it separately below.
  const staticPage=await nojs.newPage();await staticPage.goto(standalone);assert.equal(await staticPage.locator('.gm-verb-profile tbody tr:visible').count(),13);assert.equal(await staticPage.locator('.gm-control').isVisible(),false);const guide=staticPage.locator('.gm-block').filter({has:staticPage.locator('summary',{hasText:'Guia contextual'})}).first();await guide.locator('summary').focus();await staticPage.keyboard.press('Enter');assert.match(await guide.innerText(),/Dativo/);assert.ok(await staticPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await assertTableLayout(staticPage,'sem JavaScript, largura320');
  const blocked=await browser.newContext({offline:true});await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));const denied=await blocked.newPage();denied.on('pageerror',e=>errors.push(e.message));await denied.goto(standalone);await denied.selectOption('#gm-verb-group','4');assert.equal(await denied.locator('.gm-verb-profile tbody tr:visible').count(),2);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('Gramática: populações separadas, mapas/tabelas, inventário filtrável, ambiguidade/NA, contexto em nova aba, leitor preservado, contraste AA, temas/print, mobile320/375, offline/file, noJS e storage bloqueado: OK.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
