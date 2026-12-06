// Opcional: Playwright instalado no ambiente, não na página.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({headless:true, channel:process.env.PLAYWRIGHT_CHANNEL || undefined});
  try {
    const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
    const context = await browser.newContext({colorScheme:'light'});
    const page = await context.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    const bg = () => page.locator('body').evaluate(e => getComputedStyle(e).backgroundColor);
    await page.goto(url);
    assert.equal(await page.locator('#theme-select').inputValue(), 'system');
    assert.equal(await bg(), 'rgb(250, 247, 239)');
    await page.emulateMedia({colorScheme:'dark'});
    assert.equal(await bg(), 'rgb(24, 29, 26)');
    await page.selectOption('#theme-select','light');
    await page.reload();
    assert.equal(await page.locator('#theme-select').inputValue(), 'light');
    assert.equal(await bg(), 'rgb(250, 247, 239)');
    await page.emulateMedia({colorScheme:'light'});
    await page.selectOption('#theme-select','dark');
    await page.reload();
    assert.equal(await page.locator('#theme-select').inputValue(), 'dark');
    assert.equal(await bg(), 'rgb(24, 29, 26)');
    for (const theme of ['light','dark']) {
      await page.selectOption('#theme-select', theme);
      const ratios = await page.evaluate(() => {
        const lum = rgb => {
          const v = rgb.match(/\d+/g).slice(0,3).map(Number).map(x => {x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});
          return .2126*v[0]+.7152*v[1]+.0722*v[2];
        };
        return ['body','.support-panel','button#mark-read'].map(s => {const c=getComputedStyle(document.querySelector(s));const a=lum(c.color),b=lum(c.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);});
      });
      assert.ok(ratios.every(n => n>=4.5), `${theme}: ${ratios}`);
    }
    await page.emulateMedia({media:'print',colorScheme:'dark'});
    assert.equal(await bg(), 'rgb(255, 255, 255)');
    await page.emulateMedia({media:'screen',colorScheme:'dark'});
    await page.selectOption('#theme-select','system');
    assert.equal(await bg(), 'rgb(24, 29, 26)');
    assert.equal(await page.evaluate(() => localStorage.getItem('latine-lege-theme')), null);
    await page.reload();
    assert.equal(await page.locator('#theme-select').inputValue(), 'system');
    await page.emulateMedia({colorScheme:'light'});
    assert.equal(await bg(), 'rgb(250, 247, 239)');
    const restrictedContext = await browser.newContext({colorScheme:'dark'});
    await restrictedContext.addInitScript(() => Object.defineProperty(window,'localStorage',{get(){throw new Error('bloqueado');}}));
    const restricted = await restrictedContext.newPage(); restricted.on('pageerror',e=>errors.push(e.message));
    await restricted.goto(url);
    await restricted.selectOption('#theme-select','light');
    assert.equal(await restricted.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(250, 247, 239)');
    await restricted.selectOption('#study-approach','continuous');
    await restricted.click('#mark-read');
    assert.equal(await restricted.locator('#mark-read').getAttribute('aria-pressed'),'true');
    assert.match(await restricted.locator('#app-status').textContent(), /marcado como lido/);
    const noJS = await browser.newContext({javaScriptEnabled:false,colorScheme:'dark'});
    const staticPage = await noJS.newPage(); await staticPage.goto(url);
    assert.equal(await staticPage.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(24, 29, 26)');
    assert.equal(await staticPage.locator('.verse-line').count(),31);
    assert.equal(await staticPage.locator('#main-tabs').isVisible(),false);
    await staticPage.goto(pathToFileURL(path.resolve(__dirname,'../licoes.html')).href);
    await staticPage.locator('#Genesis-1-6 details').first().locator('summary').click();
    assert.equal(await staticPage.locator('#Genesis-1-6 .translation').first().isVisible(),true);
    assert.deepEqual(errors,[]);
    console.log('Temas, persistência, impressão, contraste, armazenamento bloqueado e leitura sem JavaScript: OK.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
