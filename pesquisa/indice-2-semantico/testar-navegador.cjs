/* Teste de desenvolvimento; o relatório não depende de Playwright. */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const url = pathToFileURL(path.join(__dirname, 'index.html')).href;
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function bytes(n) {
  const [d, label] = n >= 2 ** 40 ? [2 ** 40, 'TiB'] : n >= 2 ** 30 ? [2 ** 30, 'GiB'] : [2 ** 20, 'MiB'];
  return `${decimal.format(n / d)} ${label}`;
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
  try {
    const context = await browser.newContext({ offline: true, viewport: { width: 1440, height: 1000 } });
    const errors = [], external = [];
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(String(e)));
    page.on('request', request => { if (/^https?:/.test(request.url())) external.push(request.url()); });
    await page.goto(url);
    assert.match(await page.title(), /Do texto ao conceito/);
    assert.equal(await page.locator('#bibliografia .source').count(), 45);
    assert.equal(await page.locator('#zipf-headtail tbody tr').count(), 7);
    assert.equal(await page.locator('#zipf-coverage tbody tr').count(), 5);
    assert.match(await page.locator('#zipf-headtail').textContent(), /46\.055/);
    assert.match(await page.locator('#zipf-coverage').textContent(), /4\.226/);
    assert.match(await page.locator('#zipf-chart path').nth(1).getAttribute('d'), /^M70\.00,40\.00/);
    assert.match(await page.locator('#zipf-chart path').nth(1).getAttribute('d'), /840\.00,290\.00$/);
    assert.equal(await page.locator('#method-table tbody tr:visible').count(), 13);
    assert.equal(await page.locator('#method-count').textContent(), '13 de 13 métodos');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.classList.contains('skip')), true);
    await page.keyboard.press('Enter');
    assert.equal(new URL(page.url()).hash, '#conteudo');

    await page.selectOption('#method-family', 'symbolic');
    assert.equal(await page.locator('#method-table tbody tr:visible').count(), 2);
    await page.fill('#method-search', 'synset');
    assert.equal(await page.locator('#method-table tbody tr:visible').count(), 1);
    await page.fill('#method-search', 'NENHUM-METODO-12345');
    assert.equal(await page.locator('#method-table tbody tr:visible').count(), 0);
    assert.equal(await page.locator('#method-empty').isVisible(), true);
    await page.selectOption('#method-family', 'all');
    await page.fill('#method-search', 'HIERARQUICO');
    assert.equal(await page.locator('#method-table tbody tr:visible').count(), 1);
    await page.fill('#method-search', '');
    await page.locator('#method-search').focus();
    await page.keyboard.type('ruido');
    assert.equal(await page.locator('#method-table tbody tr:visible').count(), 2);
    await page.fill('#method-search', '');
    await page.selectOption('#method-family', 'hybrid');
    assert.equal(await page.locator('#method-table tbody tr:visible').count(), 3);

    // A impressão expande detalhes e métodos; ao terminar restaura a consulta.
    const detailState = await page.locator('details').evaluateAll(els => els.map(el => el.open));
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    assert.equal(await page.locator('details:not([open])').count(), 0);
    assert.equal(await page.locator('#method-table tbody tr:visible').count(), 13);
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    assert.deepEqual(await page.locator('details').evaluateAll(els => els.map(el => el.open)), detailState);
    assert.equal(await page.locator('#method-table tbody tr:visible').count(), 3);
    await page.selectOption('#method-family', 'all');

    // Todas as 30 combinações da calculadora, confrontadas por aritmética independente.
    for (const n of [612431, 51272, 46316]) {
      await page.selectOption('#memory-unit', String(n));
      for (const d of [256, 300, 384, 768, 1024]) {
        await page.selectOption('#memory-dim', String(d));
        for (const size of [4, 2]) {
          await page.selectOption('#memory-precision', String(size));
          assert.equal(await page.locator('#vector-memory').textContent(), bytes(n * d * size));
          assert.equal(await page.locator('#matrix-memory').textContent(), bytes(n * n * 4));
          assert.equal(await page.locator('#graph-memory').textContent(), bytes(n * 32 * 8));
        }
      }
    }
    await page.selectOption('#memory-unit', '612431');
    await page.selectOption('#memory-dim', '768');
    await page.selectOption('#memory-precision', '4');
    assert.equal(await page.locator('#vector-memory').textContent(), '1,75 GiB');
    await page.locator('a.cite[href="#S01"]').first().click();
    assert.equal(new URL(page.url()).hash, '#S01');

    await page.emulateMedia({ colorScheme: 'dark' });
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(17, 28, 24)');
    await page.emulateMedia({ colorScheme: 'light' });
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(250, 248, 243)');
    await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(255, 255, 255)');
    await page.emulateMedia({ media: 'screen', colorScheme: 'light' });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: '/tmp/latine-lege-pesquisa-desktop.png' });

    await page.setViewportSize({ width: 375, height: 812 });
    for (const selector of ['#conteudo', '#modelos', '#clusterizacao', '#custos', '#zipf-pareto', '#fontes']) {
      await page.locator(selector).scrollIntoViewIfNeeded();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, selector);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: '/tmp/latine-lege-pesquisa-mobile.png' });
    await page.locator('.calculator').screenshot({ path: '/tmp/latine-lege-pesquisa-calculadora.png' });
    assert.equal(await page.evaluate(() => localStorage.length), 0);
    assert.equal(await page.evaluate(() => sessionStorage.length), 0);
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);

    const noJS = await browser.newContext({ javaScriptEnabled: false, offline: true, viewport: { width: 375, height: 812 } });
    const fallback = await noJS.newPage();
    await fallback.goto(url);
    assert.equal(await fallback.locator('#bibliografia .source').count(), 45);
    assert.equal(await fallback.locator('#zipf-headtail tbody tr').count(), 7);
    assert.equal(await fallback.locator('#zipf-chart').isVisible(), true);
    assert.equal(await fallback.locator('#method-table tbody tr:visible').count(), 13);
    assert.equal(await fallback.locator('.toolbar:visible').count(), 0);
    assert.equal(await fallback.locator('#vector-memory').textContent(), '1,75 GiB');
    await fallback.locator('details summary').first().click();
    assert.equal(await fallback.locator('details[open]').count(), 1);
    assert.equal(await fallback.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await noJS.close();
    await context.close();
    console.log('Pesquisa: navegador OK — offline, 45 fontes, diagnóstico de frequências, filtros, 30 cálculos, teclado, mobile, temas, impressão e ausência de JS/persistência.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
