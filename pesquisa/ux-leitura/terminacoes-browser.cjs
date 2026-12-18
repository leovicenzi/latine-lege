const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'../..');
const url = pathToFileURL(path.join(root,'dist/ux-leitura/index.html')).href;
const source = readFileSync(path.join(root,'corpus/vulgate/Genesis.txt'),'utf8').split('\n');
const cases = require('./terminacoes.json');

async function check(browser,javaScriptEnabled) {
  const page = await browser.newPage({offline:true,javaScriptEnabled,viewport:{width:320,height:740}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url);
  await page.locator('#transfer > summary').focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('.transfer-card:visible').count(),5);
  for(const card of cases) {
    const panel = page.locator('#transfer-'+card.id);
    const quote = panel.locator('.transfer-latin');
    assert.equal(await quote.textContent(),source[card.verse-1].split('\t')[2]);
    assert.equal(await quote.locator('mark').textContent(),card.surface);
    assert.equal(await panel.locator('.transfer-answer[open]').count(),0);
  }
  const card = page.locator('#transfer-super-terram');
  const [role,clue] = await card.locator('select').all();
  const summary = card.locator('.transfer-answer summary');
  await role.selectOption('2');
  await clue.selectOption('1');
  await summary.click();
  if(javaScriptEnabled) {
    const feedback=card.locator('.transfer-feedback');
    await feedback.waitFor({state:'visible'});
    assert.match(await feedback.textContent(),/papel está certo; a pista escolhida não/);
    await clue.selectOption('3');
    assert.equal(await card.locator('.transfer-answer[open]').count(),0);
    await summary.click();
    await page.waitForFunction(()=>document.querySelector('#transfer-super-terram .transfer-feedback').textContent.includes('duas escolhas'));
    await role.selectOption('1');
    await summary.click();
    await page.waitForFunction(()=>document.querySelector('#transfer-super-terram .transfer-feedback').textContent.includes('A pista é pertinente'));
  }
  assert.match(await card.locator('.transfer-answer p:last-child').innerText(),/não é objeto direto/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.reload();
  assert.equal(await page.locator('.transfer-answer[open]').count(),0);
  if(javaScriptEnabled) assert.equal(await role.inputValue(),'');
  assert.deepEqual(errors,[]);
  await page.close();
}
(async()=>{
  const browser = await chromium.launch();
  try { for(const js of [true,false]) await check(browser,js); }
  finally { await browser.close(); }
  console.log('Transferência: cinco citações, papel/pista separados, respostas ocultas, sem persistência, teclado e 320px com/sem JS.');
})().catch(error=>{console.error(error);process.exitCode=1;});
