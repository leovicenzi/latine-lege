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
    for(const [verse,count] of [[1,7],[2,18]]){
      const page=await context.newPage();
      const url=pathToFileURL(path.resolve(__dirname,`../adendos/genesis-1-${verse}/index.html`)).href;
      await page.goto(url);
      assert.equal(await page.locator('.ad-etymology').count(),count);
      assert.equal(await page.locator('.ad-etymology[open]').count(),0);
      await page.locator(`.ad-nav a[href="#etimologia"]`).click();
      assert.equal(await page.locator('.ad-etymology[open]').count(),0);
      const word=verse===1?2:16;
      await page.locator(`#palavra-${word} a[href="#etimologia-${word}"]`).click();
      await page.waitForFunction(n=>document.getElementById('etimologia-'+n).open,word);
      assert.match(await page.locator(`#etimologia-${word}`).innerText(),verse===1?/BRESITH[\s\S]*Magis itaque secundum sensum/:/ferīre[\s\S]*não de ferre/);
      await page.locator(`#etimologia-${word} .ad-refs a`).first().click();
      const target=decodeURIComponent(new URL(page.url()).hash.slice(1));
      assert.match(target,/^et-fonte-/);
      assert.equal(await page.locator('#'+target).isVisible(),true);
      assert.equal(await page.locator('.ad-etym-sources').evaluate(e=>e.open),true);
      await page.goto(url+'#etimologia-'+word);
      await page.waitForFunction(n=>document.getElementById('etimologia-'+n).open,word);
      await page.locator(`#etimologia-${word}>summary`).focus();
      await page.keyboard.press('Enter');
      await page.waitForFunction(n=>!document.getElementById('etimologia-'+n).open,word);
      await page.keyboard.press('Enter');
      await page.waitForFunction(n=>document.getElementById('etimologia-'+n).open,word);
      for(const width of [375,320]){
        await page.setViewportSize({width,height:812});
        for(const n of [word,count]){
          await page.goto(url+'#etimologia-'+n);
          await page.waitForFunction(n=>document.getElementById('etimologia-'+n).open,n);
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Gn1,${verse} #${n} mobile${width}`);
        }
      }
      await page.goto(url+'#etimologia-'+word);
      await page.screenshot({path:`/tmp/latine-lege-etimologia-gn1-${verse}.png`});
      await page.emulateMedia({colorScheme:'dark'});
      assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(24, 29, 26)');
      await page.emulateMedia({media:'print'});
      assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
      await page.emulateMedia({media:'screen'});
      assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),[]);
      await page.close();
      const nojs=await browser.newContext({offline:true,javaScriptEnabled:false,viewport:{width:320,height:812}});watch(nojs);
      const staticPage=await nojs.newPage();await staticPage.goto(url);
      await staticPage.locator(`#etimologia-${word}>summary`).click();
      assert.equal(await staticPage.locator(`#etimologia-${word} h3`).first().isVisible(),true);
      await staticPage.locator('.ad-etym-sources>summary').click();
      assert.ok(await staticPage.locator('.ad-etym-sources li').count()>0);
      assert.ok(await staticPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await nojs.close();
      const blocked=await browser.newContext({offline:true});watch(blocked);
      await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
      const denied=await blocked.newPage();await denied.goto(url+'#etimologia-'+word);
      await denied.waitForFunction(n=>document.getElementById('etimologia-'+n).open,word);
      await blocked.close();
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log('Etimologias Gn1,1–2: 25 posições, navegação/links de palavra, hashes profundos, fontes/ancestrais, teclado, mobile320/375, impressão branca, temas, offline/file, sem JS, storage bloqueado e sem persistência: OK.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
