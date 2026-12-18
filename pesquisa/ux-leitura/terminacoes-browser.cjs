const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'../..');
const url = pathToFileURL(path.join(root,'dist/ux-leitura/index.html')).href;
const source = readFileSync(path.join(root,'corpus/vulgate/Genesis.txt'),'utf8').split('\n');
const cases = require('./terminacoes.json');
const fixture = (page,c) => page.locator('#transfer-'+c.id);
const check = '#transfer-check', next = '#transfer-next', status = '#transfer-feedback';

async function open(page) {
  await page.goto(url);
  await page.locator('#transfer > summary').focus();
  await page.keyboard.press('Enter');
}
async function textIntegrity(card,c) {
  const passage = card.locator('.transfer-latin');
  assert.equal(await passage.textContent(),source[c.verse-1].split('\t')[2]);
  assert.equal(await passage.locator('mark').textContent(),c.surface);
  assert.equal(await passage.locator('mark').evaluate(el=>el.previousSibling?.textContent.trim().split(/\s+/).filter(Boolean).length ?? 0),c.word-1);
}
async function feedback(page,expected) {
  assert.match(await page.textContent(status),expected);
}
async function run(browser,width) {
  const page = await browser.newPage({offline:true,viewport:{width,height:740}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    for(const key of ['localStorage','sessionStorage']) Object.defineProperty(window,key,{get(){throw Error('bloqueado');}});
  });
  await open(page);
  for(const [i,c] of cases.entries()) {
    const card = fixture(page,c);
    await textIntegrity(card,c);
    assert.equal(await page.locator('.transfer-card:visible').count(),1);
    assert.equal(await card.isVisible(),true);
    assert.equal(await card.locator('.transfer-answer').isVisible(),false);
    assert.equal(await page.isVisible(next),false);
    assert.equal(await page.locator('#transfer-progress').getAttribute('value'),String(i));
    const [role,clue] = await card.locator('select').all();
    if(i===0) {
      await page.click(check);
      await feedback(page,/Escolha um papel e uma pista/);
      assert.equal(await role.evaluate(el=>document.activeElement===el),true);
      await role.selectOption(String(c.keys[0]));
      await clue.selectOption(String(c.keys[1]%3+1));
      await page.click(check);
      await feedback(page,/papel está certo/);
      assert.equal(await clue.evaluate(el=>document.activeElement===el),true);
      assert.equal(await page.isVisible(next),false);
      assert.equal(await card.locator('.transfer-answer').isVisible(),false);
      await role.selectOption(String(c.keys[0]%3+1));
      await clue.selectOption(String(c.keys[1]));
      await page.click(check);
      await feedback(page,/pista é pertinente/);
      assert.equal(await page.isVisible(next),false);
      await clue.selectOption(String(c.keys[1]%3+1));
      await page.click(check);
      await feedback(page,/Tente de novo/);
      assert.equal(await page.isVisible(next),false);
      assert.equal(await page.locator('#transfer-progress').getAttribute('value'),'0');
    }
    await role.selectOption(String(c.keys[0]));
    await clue.selectOption(String(c.keys[1]));
    await page.locator(check).focus();
    await page.keyboard.press('Enter');
    await feedback(page,/Fase resolvida/);
    assert.equal(await card.locator('.transfer-answer[open]').count(),1);
    assert.equal(await role.isDisabled(),true);
    assert.equal(await page.locator('#transfer-progress').getAttribute('value'),String(i+1));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.click(next);
    const destination = i+1===cases.length ? page.locator('#transfer-end h3') : fixture(page,cases[i+1]).locator('h3');
    assert.equal(await destination.evaluate(el=>document.activeElement===el),true);
  }
  assert.equal(await page.locator('.transfer-card:visible').count(),0);
  assert.equal(await page.isVisible('#transfer-end'),true);
  await page.click('#transfer-return');
  assert.equal(await page.locator('#transfer[open]').count(),0);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'reference');
  await page.click('#transfer > summary');
  assert.equal(await page.isVisible('#transfer-end'),true);
  await page.click('#transfer-restart');
  assert.equal(await fixture(page,cases[0]).locator('select').first().inputValue(),'');
  assert.equal(await page.locator('#transfer-progress').getAttribute('value'),'0');
  await fixture(page,cases[0]).locator('select').first().selectOption('1');
  await page.reload();
  assert.equal(await fixture(page,cases[0]).locator('select').first().inputValue(),'');
  assert.deepEqual(errors,[]);
  await page.close();
}
async function noJS(browser) {
  const page = await browser.newPage({offline:true,javaScriptEnabled:false,viewport:{width:320,height:740}});
  await open(page);
  assert.equal(await page.locator('.transfer-card:visible').count(),cases.length);
  assert.equal(await page.locator('.transfer-answer[open]').count(),0);
  assert.equal(await page.isVisible('#transfer-controls'),false);
  for(const c of cases) await textIntegrity(fixture(page,c),c);
  await fixture(page,cases.at(-1)).locator('summary').click();
  assert.match(await fixture(page,cases.at(-1)).locator('.transfer-answer p:last-child').innerText(),/nominativo singular/);
  await page.close();
}
(async()=>{
  const browser = await chromium.launch();
  try {
    for(const width of [320,375,1280]) await run(browser,width);
    await noJS(browser);
  } finally { await browser.close(); }
  console.log('Sete fases: bloqueio, feedback separado, citações, foco, reinício e leitura sem JS: OK.');
})().catch(error=>{console.error(error);process.exitCode=1;});
