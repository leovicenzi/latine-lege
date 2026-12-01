// Teste opcional de navegador. Requer Playwright e Chromium já instalados.
// Execute: node tests/theme-browser.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
  try {
    const context = await browser.newContext({ colorScheme: 'light' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
    const background = () => page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor);
    const selection = () => page.locator('#theme-select').inputValue();

    await page.goto(url);
    assert.equal(await selection(), 'system');
    assert.equal(await background(), 'rgb(250, 247, 239)');
    await page.emulateMedia({ colorScheme: 'dark' });
    assert.equal(await background(), 'rgb(24, 29, 26)');
    assert.equal(await selection(), 'system');

    await page.selectOption('#theme-select', 'light');
    assert.equal(await background(), 'rgb(250, 247, 239)');
    await page.reload();
    assert.equal(await selection(), 'light');
    assert.equal(await background(), 'rgb(250, 247, 239)');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.selectOption('#theme-select', 'dark');
    assert.equal(await background(), 'rgb(24, 29, 26)');
    await page.reload();
    assert.equal(await selection(), 'dark');
    assert.equal(await background(), 'rgb(24, 29, 26)');

    // Contraste de texto normal em papel, cartões, citações e botões.
    for (const theme of ['light', 'dark']) {
      await page.selectOption('#theme-select', theme);
      const ratios = await page.evaluate(() => {
        const luminance = rgb => {
          const values = rgb.match(/\d+/g).slice(0, 3).map(Number).map(v => {
            v /= 255;
            return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
          });
          return .2126 * values[0] + .7152 * values[1] + .0722 * values[2];
        };
        return ['body', '.token', '.verse', 'button'].map(selector => {
          const style = getComputedStyle(document.querySelector(selector));
          const a = luminance(style.color), b = luminance(style.backgroundColor);
          return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
        });
      });
      assert.ok(ratios.every(ratio => ratio >= 4.5), `${theme}: contraste ${ratios}`);
    }

    await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
    assert.equal(await background(), 'rgb(255, 255, 255)');
    await page.selectOption('#theme-select', 'system', { force: true });
    assert.equal(await background(), 'rgb(255, 255, 255)');
    await page.emulateMedia({ media: 'screen', colorScheme: 'dark' });
    assert.equal(await selection(), 'system');
    assert.equal(await background(), 'rgb(24, 29, 26)');
    assert.equal(await page.evaluate(() => localStorage.getItem('latine-lege-theme')), null);
    await page.reload();
    assert.equal(await selection(), 'system');
    await page.emulateMedia({ colorScheme: 'light' });
    assert.equal(await background(), 'rgb(250, 247, 239)');

    // O conteúdo e o controle nativo de revisão continuam funcionais.
    await page.locator('.review summary').last().click();
    assert.equal(await page.locator('details.review[open]').count(), 1);
    await page.click('#reset-review');
    assert.equal(await page.locator('details.review[open]').count(), 0);
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    const noStorage = await browser.newContext({ colorScheme: 'dark' });
    await noStorage.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('Armazenamento bloqueado'); } });
    });
    const restricted = await noStorage.newPage();
    restricted.on('pageerror', error => errors.push(error.message));
    await restricted.goto(url);
    await restricted.selectOption('#theme-select', 'light');
    assert.equal(await restricted.locator('body').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(250, 247, 239)');
    await restricted.selectOption('#theme-select', 'system');
    assert.equal(await restricted.locator('body').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(24, 29, 26)');

    const noJS = await browser.newContext({ javaScriptEnabled: false, colorScheme: 'dark' });
    const staticPage = await noJS.newPage();
    await staticPage.goto(url);
    assert.equal(await staticPage.locator('body').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(24, 29, 26)');
    assert.equal(await staticPage.locator('#theme-controls').isVisible(), false);
    await staticPage.locator('#matos-soares-3 summary').click();
    assert.equal(await staticPage.locator('#portuguese-verse-3').isVisible(), true);
    assert.deepEqual(errors, []);
    console.log('Temas, sistema ao vivo, persistência, impressão, contraste, revisão, celular, armazenamento bloqueado e modo sem JS: OK.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
