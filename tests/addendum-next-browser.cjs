const assert=require('node:assert/strict');
const path=require('node:path');
const{pathToFileURL}=require('node:url');
const{chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||undefined});
  try{
    const context=await browser.newContext({offline:true,viewport:{width:1280,height:950}});
    const errors=[],external=[];
    context.on('page',page=>{
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});
    });
    const reader=await context.newPage();
    const readerUrl=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
    const url=pathToFileURL(path.resolve(__dirname,'../adendos/genesis-1-2/index.html')).href;
    await reader.goto(readerUrl+'#Genesis/1/2');
    await reader.waitForFunction(()=>document.querySelector('#verse-select').value==='2');
    assert.match(await reader.locator('#biblioteca-link').getAttribute('href'),/genesis-1-2\/index.html$/);
    assert.match(await reader.locator('#biblioteca-link').textContent(),/Gn 1,2/);
    await reader.click('#mark-read');
    const popup=reader.waitForEvent('popup');await reader.click('#biblioteca-link');const page=await popup;
    await page.waitForSelector('#descobertas');
    assert.equal(await page.locator('.ad-edition').count(),22);
    assert.equal(await page.locator('.ad-comment').count(),13);
    assert.equal(await page.locator('.ad-word').count(),18);
    assert.equal(await page.locator('.ad-reception').count(),3);
    assert.match(await page.locator('.ad-header blockquote').textContent(),/ténebræ erant/);
    assert.equal(await page.locator('#comparar-5 details p').first().isVisible(),false);
    await page.locator('#comparar-5 summary').focus();await page.keyboard.press('Enter');
    assert.match(await page.locator('#comparar-5 details p').first().innerText(),/mighty wind/);
    await page.goto(url+'#edicao-nabre');
    await page.waitForFunction(()=>document.getElementById('edicao-nabre').open);
    assert.match(await page.locator('#edicao-nabre blockquote').innerText(),/^and .*mighty wind.*—$/);
    assert.equal(await page.locator('#edicao-nabre').evaluate(e=>e.parentElement.open),true);
    await page.goto(url+'#comentario-beda');await page.waitForFunction(()=>document.getElementById('comentario-beda').open);
    assert.match(await page.locator('#comentario-beda blockquote').innerText(),/superferebatur/);
    await page.locator('#comentario-beda .ad-refs a').click();
    assert.equal(await page.locator('#fonte-bede16').isVisible(),true);
    await page.goto(url+'#palavra-16');await page.locator('#palavra-16 summary').click();
    assert.match(await page.locator('#palavra-16').innerText(),/movia-Se/);
    await page.screenshot({path:'/tmp/latine-lege-gn12-desktop.png'});
    assert.equal(await reader.locator('#mark-read').getAttribute('aria-pressed'),'true');
    await page.goto(url);await page.getByRole('link',{name:'← Biblioteca de Gn 1,1'}).click();
    await page.getByRole('link',{name:'Continuar: Biblioteca de Gn 1,2 →'}).click();
    assert.match(page.url(),/genesis-1-2\/index.html$/);
    await page.setViewportSize({width:375,height:812});
    for(const hash of ['#edicao-wycliffe','#edicao-ro-ortodoxa','#comentario-rashi','#palavra-18']){
      await page.goto(url+hash);
      if(hash.startsWith('#palavra'))await page.locator(hash+' summary').click();
      else await page.waitForFunction(id=>document.querySelector(id).open,hash);
      for(const width of [375,320]){
        await page.setViewportSize({width,height:812});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),hash+' '+width);
      }
    }
    await page.goto(url);await page.setViewportSize({width:375,height:812});
    await page.screenshot({path:'/tmp/latine-lege-gn12-mobile.png'});
    await page.emulateMedia({colorScheme:'dark'});
    assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(24, 29, 26)');
    await page.emulateMedia({media:'print'});
    assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
    await page.emulateMedia({media:'screen'});
    await page.evaluate(()=>localStorage.setItem('latine-lege-theme','light'));await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
    assert.deepEqual(await reader.evaluate(()=>Object.keys(localStorage)),['latine-lege-theme']);
    await reader.selectOption('#verse-select','1');
    assert.match(await reader.locator('#biblioteca-link').getAttribute('href'),/genesis-1-1\/index.html$/);
    const nojs=await browser.newContext({offline:true,javaScriptEnabled:false});const staticPage=await nojs.newPage();
    await staticPage.goto(url);assert.equal(await staticPage.locator('.ad-word').count(),18);
    await staticPage.locator('#comentario-jeronimo summary').click();
    assert.equal(await staticPage.locator('#comentario-jeronimo blockquote').isVisible(),true);
    await staticPage.locator('#comparar-1 summary').click();
    assert.equal(await staticPage.locator('#comparar-1 details p').first().isVisible(),true);
    await staticPage.goto(pathToFileURL(path.resolve(__dirname,'../licoes.html')).href);
    assert.equal(await staticPage.locator('a[href="adendos/genesis-1-2/index.html"]').count(),1);
    const blocked=await browser.newContext({offline:true});
    await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
    const denied=await blocked.newPage();denied.on('pageerror',e=>errors.push(e.message));
    await denied.goto(url+'#edicao-figueiredo');await denied.waitForFunction(()=>document.getElementById('edicao-figueiredo').open);
    assert.match(await denied.locator('#edicao-figueiredo blockquote').innerText(),/vãa.*cobrião.*agoas/);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log('Biblioteca Gn 1,2: contexto no leitor, nova aba preservando marcas, 22 traduções/18 palavras/13 comentários, respostas ocultas, teclado, hashes, offline/file, sem JS, storage bloqueado, mobile320/375, temas e impressão: OK.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
