const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||undefined});
  try{
    const errors=[],external=[];
    const watch=context=>context.on('page',page=>{
      page.on('pageerror',error=>errors.push(error.message));
      page.on('request',request=>{if(/^https?:/.test(request.url()))external.push(request.url());});
    });
    const context=await browser.newContext({offline:true,viewport:{width:1280,height:950}});watch(context);
    const url=pathToFileURL(path.resolve(__dirname,'../adendos/genesis-1-1/index.html')).href;
    const reader=await context.newPage();await reader.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href+'#Genesis/1/1');
    await reader.waitForFunction(()=>document.querySelector('#book-select').value==='Genesis');await reader.click('#mark-read');
    const opened=reader.waitForEvent('popup');await reader.click('#biblioteca-link');const page=await opened;
    await page.waitForSelector('#flexoes');
    assert.equal(await page.locator('.ad-flexion').count(),7);
    assert.equal(await page.locator('.ad-flexion[open]').count(),0);
    await page.locator('.ad-nav a[href="#flexoes"]').click();
    assert.equal(await page.locator('.ad-flexion[open]').count(),0);
    await page.locator('#palavra-3 a[href="#flexoes-3"]').click();
    await page.waitForFunction(()=>document.getElementById('flexoes-3').open);
    assert.match(await page.locator('#flexoes-3 .ad-flex-totals').innerText(),/^89 ocorrências/);
    assert.equal(await page.locator('#flexoes-3>.ad-flex-table tbody tr').count(),15);
    assert.deepEqual(await page.locator('#flexao-creavit td').allTextContents(),['37','1','38']);
    await page.locator('#flexao-creavit summary').click();
    const spellings=await page.locator('#flexao-creavit details').innerText();
    for(const fragment of ['creávit 34','Creávit 3','Creavítque 1'])assert.ok(spellings.includes(fragment));
    const first=page.waitForEvent('popup');await page.locator('#flexao-creavit details a').first().click();const precise=await first;
    await precise.waitForFunction(()=>document.activeElement?.dataset.token==='2');
    assert.match(await precise.locator('.word:focus').innerText(),/creávit/);await precise.close();
    assert.equal(await reader.locator('#mark-read').getAttribute('aria-pressed'),'true');
    await page.goto(url+'#flexao-creator');
    await page.waitForFunction(()=>document.getElementById('flexoes-3').open&&document.querySelector('#flexoes-3>.ad-flex-zero').open);
    assert.deepEqual(await page.locator('#flexao-creator td').allTextContents(),['0','0','0']);
    await page.locator('#flexao-creator summary').click();
    assert.match(await page.locator('#flexao-creator .ad-caution').innerText(),/6 tokens homógrafos excluídos/);
    await page.locator('#flexoes-3>summary').focus();await page.keyboard.press('Enter');
    await page.waitForFunction(()=>!document.getElementById('flexoes-3').open);
    await page.keyboard.press('Enter');await page.waitForFunction(()=>document.getElementById('flexoes-3').open);
    await page.locator('#flexoes-3>.ad-refs a').first().click();
    assert.equal(await page.locator('#et-fonte-lat-creo').isVisible(),true);
    await page.goto(url+'#flexoes-7');await page.waitForFunction(()=>document.getElementById('flexoes-7').open);
    await page.locator('#flexoes-7>details:not(.ad-flex-zero)>summary').click();
    const unicode=page.waitForEvent('popup');await page.locator('#flexoes-7 ol a').filter({hasText:'Tobiæ'}).click();const tobias=await unicode;
    await tobias.waitForFunction(()=>document.querySelector('#book-select').value==='Tobiæ');
    assert.match(await tobias.locator('.word:focus').innerText(),/terræ/);await tobias.close();
    for(const width of [375,320]){
      await page.setViewportSize({width,height:812});
      for(const hash of ['#flexao-creavit','#flexao-creator','#flexao-terra','#flexao-principium']){
        await page.goto(url+hash);
        await page.waitForFunction(id=>document.querySelector(id).closest('.ad-flexion').open,hash);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),hash+' '+width);
      }
    }
    await page.goto(url+'#flexao-creavit');const table=page.locator('#flexoes-3>.ad-flex-table');
    await table.focus();await page.keyboard.press('ArrowRight');
    assert.ok(await table.evaluate(e=>e.scrollWidth<=e.clientWidth),'Contagens móveis visíveis sem rolagem horizontal');
    await page.screenshot({path:'/tmp/latine-lege-flexoes-mobile.png'});
    await page.setViewportSize({width:1280,height:950});await page.goto(url+'#flexao-creavit');
    await page.screenshot({path:'/tmp/latine-lege-flexoes-desktop.png'});
    await page.emulateMedia({colorScheme:'dark'});
    assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(24, 29, 26)');
    await page.emulateMedia({media:'print'});
    assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
    await page.emulateMedia({media:'screen'});
    assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),[]);
    const nojs=await browser.newContext({offline:true,javaScriptEnabled:false,viewport:{width:320,height:812}});watch(nojs);
    const staticPage=await nojs.newPage();await staticPage.goto(url);
    await staticPage.locator('#flexoes-3>summary').click();
    assert.equal(await staticPage.locator('#flexao-creavit').isVisible(),true);
    await staticPage.locator('#flexoes-3>.ad-flex-zero>summary').click();
    await staticPage.locator('#flexao-creator summary').click();
    assert.equal(await staticPage.locator('#flexao-creator .ad-caution').isVisible(),true);
    assert.ok(await staticPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const blocked=await browser.newContext({offline:true});watch(blocked);
    await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
    const denied=await blocked.newPage();await denied.goto(url+'#flexao-principi');
    await denied.waitForFunction(()=>document.getElementById('flexoes-2').open&&document.querySelector('#flexoes-2>.ad-flex-zero').open);
    await denied.locator('#flexao-principi summary').click();
    assert.match(await denied.locator('#flexao-principi .ad-caution').innerText(),/15 tokens/);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log('Flexões Gn1,1: sete fichas, 40 formas atestadas, zeros/homógrafos, -que, colchetes, referências precisas/nova aba, leitor preservado, teclado, tabelas móveis320/375 sem rolagem horizontal, offline/file, sem JS, storage bloqueado, temas e impressão: OK.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
