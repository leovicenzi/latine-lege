const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||undefined});
  try {
    const errors=[],requests=[];
    const context=await browser.newContext({offline:true,viewport:{width:1280,height:950},reducedMotion:'reduce'});
    context.on('page',p=>{p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));});
    const page=await context.newPage();
    const url=pathToFileURL(path.resolve(__dirname,'../jogo/index.html')).href;
    const data=async p=>JSON.parse(await p.locator('#game-data').textContent());
    async function place(p,piece,slot) {await p.locator(`[data-piece="${piece}"]`).click();await p.locator(`[data-slot="${slot}"]`).click();}
    async function solve(p,scene) {for(const slot of scene.slots)await place(p,slot.answer,slot.id);await p.click('#primary');}
    await page.goto(url);await page.waitForSelector('#start');
    assert.equal(await page.locator('details').count(),0);
    assert.equal(await page.locator('.primary:visible').count(),1);
    assert.equal(await page.locator('#welcome').isVisible(),true);
    await page.locator('#start').focus();await page.keyboard.press('Enter');
    assert.equal(await page.locator('#scene-title').evaluate(e=>e===document.activeElement),true);
    assert.equal(await page.locator('#primary').isDisabled(),true);
    const scenes=(await data(page)).rounds;
    // Selecionar por teclado move o foco à cena; Escape desfaz sem apagar encaixes.
    await page.locator('[data-piece="agente"]').focus();await page.keyboard.press('Enter');
    assert.equal(await page.locator('[data-slot="tempo"]').evaluate(e=>e===document.activeElement),true);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('[data-piece="agente"]').getAttribute('aria-pressed'),'false');
    await page.locator('[data-piece="agente"]').focus();await page.keyboard.press('Enter');
    await page.locator('[data-slot="origem"]').focus();await page.keyboard.press('Enter');
    assert.match(await page.locator('[data-slot="origem"]').innerText(),/Deus/);
    // Uma primeira tentativa errada não vira acerto de primeira no resumo.
    for(let i=0;i<scenes[0].slots.length;i++)await place(page,scenes[0].slots[(i+1)%scenes[0].slots.length].answer,scenes[0].slots[i].id);
    await page.click('#primary');assert.match(await page.locator('#feedback').innerText(),/ainda não corresponde/);
    assert.ok(await page.locator('.slot.wrong').count()>0);
    await solve(page,scenes[0]);assert.equal(await page.locator('.slot.correct').count(),4);
    assert.equal(await page.locator('#primary').textContent(),'Próxima cena →');
    assert.match(await page.locator('#feedback').innerText(),/No princípio criou Deus o céu e a terra/);
    await page.screenshot({path:'/tmp/latine-lege-jogo-desktop-resolvido.png'});
    await page.click('#primary');assert.match(await page.locator('.quote').innerText(),/^Terra autem/);
    await page.click('#help');assert.match(await page.locator('#instruction').innerText(),/erat = estava/);
    await solve(page,scenes[1]);await page.click('#primary');
    assert.match(await page.locator('.quote').innerText(),/^Spíritus Dei/);
    assert.equal(await page.locator('details').count(),0);
    // Biblioteca abre fora do percurso e não altera a cena.
    const popup=page.waitForEvent('popup');await page.getByRole('link',{name:'Biblioteca ↗',exact:true}).click();
    const library=await popup;await library.waitForSelector('#descobertas');assert.equal(await library.locator('.ad-edition').count(),20);await library.close();
    assert.match(await page.locator('#scene-title').innerText(),/Deus ou de Deus/);
    await solve(page,scenes[2]);await page.click('#primary');
    assert.equal(await page.locator('#summary-title').isVisible(),true);
    assert.deepEqual(await page.locator('.results strong').allTextContents(),['Após novas tentativas','Com pista','1ª conferência · sem pista']);
    await page.click('#again');assert.equal(await page.locator('#progress-label').textContent(),'Cena 1 de 3');
    for(let i=0;i<3;i++) {await page.click('#help');await page.click('#help');assert.match(await page.locator('#feedback h2').innerText(),/montada com ajuda/);await page.click('#primary');}
    assert.deepEqual(await page.locator('.results strong').allTextContents(),Array(3).fill('Montada com ajuda'));
    assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),[]);
    await page.selectOption('#theme-select','dark');
    await page.reload();await page.waitForSelector('#start');
    assert.equal(await page.locator('#welcome').isVisible(),true);
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),['latine-lege-theme']);
    const phone=await context.newPage();await phone.setViewportSize({width:375,height:812});await phone.goto(url);await phone.click('#start');
    await phone.selectOption('#theme-select','light');
    for(const scene of scenes) {
      assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await solve(phone,scene);assert.ok(await phone.locator('#primary').isEnabled());await phone.click('#primary');
    }
    assert.ok(await phone.locator('#summary-title').isVisible());
    await phone.setViewportSize({width:320,height:640});await phone.click('#again');
    assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await phone.screenshot({path:'/tmp/latine-lege-jogo-mobile.png',fullPage:true});
    await phone.selectOption('#theme-select','system');
    await phone.emulateMedia({media:'screen',colorScheme:'dark'});assert.equal(await phone.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(23, 31, 27)');
    await phone.emulateMedia({media:'print',colorScheme:'dark'});assert.equal(await phone.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
    await phone.emulateMedia({media:'screen',colorScheme:'dark'});await phone.selectOption('#theme-select','dark');
    await phone.emulateMedia({media:'print',colorScheme:'dark'});assert.equal(await phone.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
    const nojs=await browser.newContext({offline:true,javaScriptEnabled:false});const staticPage=await nojs.newPage();await staticPage.goto(url);
    assert.equal(await staticPage.locator('#start').isVisible(),false);assert.equal(await staticPage.locator('#welcome blockquote').textContent(),'In princípio creávit Deus cælum, et terram.');
    await staticPage.getByRole('link',{name:'versão estática das lições'}).click();assert.match(staticPage.url(),/licoes.html$/);
    const blocked=await browser.newContext({offline:true});
    await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
    const denied=await blocked.newPage();denied.on('pageerror',e=>errors.push(e.message));await denied.goto(url);await denied.click('#start');await denied.selectOption('#theme-select','dark');
    await solve(denied,scenes[0]);assert.equal(await denied.locator('#primary').isEnabled(),true);
    assert.deepEqual(errors,[]);assert.deepEqual(requests.filter(u=>/^https?:/.test(u)),[]);
    assert.deepEqual(requests.filter(u=>/indices-data\.js|assets\/books\//.test(u)),[]);
    console.log('Jogo: percurso linear, 11 encaixes, trocas/erros/pistas/revelação, teclado/foco, nova aba, resumo honesto, reinício, mobile 375/320, offline/file, sem JS, tema, impressão e armazenamento bloqueado: OK.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
