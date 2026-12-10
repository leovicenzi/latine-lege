const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

// A page can fit the viewport while individual cells paint over their neighbours.
// Measure every rendered text line, not just the scrollWidth of the document.
async function assertTableLayout(page, label, selector = 'table') {
 const overflow = await page.locator(selector).evaluateAll(tables => {
  const failures = [];
  for (const table of tables) for (const cell of table.querySelectorAll('th,td')) {
   if (!cell.getClientRects().length) continue;
   const box = cell.getBoundingClientRect();
   const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
   while (walker.nextNode()) {
    const text = walker.currentNode;
    if (!text.textContent.trim()) continue;
    const range = document.createRange(); range.selectNodeContents(text);
    for (const rect of range.getClientRects()) {
     if (rect.width > 0 && (rect.left < box.left - 1 || rect.right > box.right + 1)) {
      failures.push({table:table.className, text:text.textContent.slice(0,120), cell:Math.round(box.width), textWidth:Math.round(rect.width)});
      break;
     }
    }
   }
  }
  return failures.slice(0,15);
 });
 assert.deepEqual(overflow, [], label + ': texto fora da própria célula');
 assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + ': rolagem deve ficar dentro da tabela/mapa');
}

async function main() {
 const browser = await chromium.launch({headless:true, channel:process.env.PLAYWRIGHT_CHANNEL || undefined});
 try {
  const context = await browser.newContext({offline:true}), errors = [];
  const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message));
  for (const file of ['index.html','estatisticas/gramatica/index.html','adendos/genesis-1-1/index.html','adendos/genesis-1-2/index.html','adendos/genesis-1-3/index.html','atlas/index.html']) {
   await page.goto(pathToFileURL(path.resolve(__dirname,'..',file)).href);
   if (file === 'index.html') await page.click('#tab-statistics');
   await page.locator('details').evaluateAll(ds => ds.forEach(d => {d.open = true;}));
   for (const width of [320,375,768,1280]) {
    await page.setViewportSize({width,height:900});
    await assertTableLayout(page, file + ' · largura ' + width);
   }
  }
  assert.deepEqual(errors, []);
  console.log('Diagramação: texto contido em cada célula e rolagem local; leitor/Estatísticas, painel independente, três bibliotecas e atlas, detalhes abertos, larguras320/375/768/1280: OK.');
 } finally { await browser.close(); }
}

module.exports = {assertTableLayout};
if (require.main === module) main().catch(error => {console.error(error); process.exitCode = 1;});
