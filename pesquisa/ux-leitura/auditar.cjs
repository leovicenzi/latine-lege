// Diagnóstico de desenvolvimento: só arquivos locais. Sem telemetria no leitor.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const url = file => pathToFileURL(path.join(root, file)).href;

async function audit(browser, width) {
  const page = await browser.newPage({viewport:{width, height:width > 800 ? 800 : 740}, offline:true});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url('index.html'));
  await page.waitForSelector('#verse-1 .word');
  const top = Math.round((await page.locator('#reader-text').boundingBox()).y);
  const lessons = await page.locator('#bootstrap').evaluate(el => Object.values(JSON.parse(el.textContent).lessons));
  await page.click('#next-verse');
  await page.click('#verse-2 [data-token="14"]');
  await page.waitForSelector('#word-index-info .index-facts');
  const word = await page.evaluate(() => {
    const panel = document.querySelector('#panel-body').getBoundingClientRect();
    const mark = document.querySelector('[data-mark-word]').getBoundingClientRect();
    return {panel:Math.round(panel.height), indexes:document.querySelector('#word-index-info').offsetHeight,
      markVisible:mark.top >= panel.top && mark.bottom <= panel.bottom};
  });
  await page.click('[data-mark-word]');
  await page.click('#tab-review');
  assert.equal(await page.locator('#review-answer').evaluate(d=>d.open),false);
  await page.click('#review-answer summary');
  await page.click('#tab-reader');
  await page.selectOption('#verse-select','8');
  const fallback = await page.locator('#biblioteca-link').getAttribute('href');
  await page.click('#tab-explore');
  await page.waitForSelector('#view-explore');
  await page.click('#tab-statistics');
  await page.waitForSelector('#index-rows tr');
  const stats = await page.locator('#view-statistics').evaluate(el=>[...el.querySelectorAll('h2')].map(h=>h.textContent.trim()));
  await page.goto(url('licoes.html'));
  const repeated = await page.evaluate(lessons => {
    const normalize = x => x.replace(/\s+/g,' ').trim();
    const compare = (el,html) => {const t = document.createElement('template'); t.innerHTML=html;
      return normalize(el.textContent).includes(normalize(t.content.textContent));};
    const sections = [...document.querySelectorAll('main section')];
    return lessons.map(l=>{
      const section = sections.find(e=>e.id===l.id.replaceAll(':','-'));
      return {id:l.id, shared:[l.reading,l.translation,l.scene_html,...l.notes_html].every(x=>compare(section,x)),
        glosses:l.words.filter(w=>compare(section,w.gloss)&&compare(section,w.hint)).length,
        reviews:l.reviews.filter(r=>compare(section,r.question_html)&&compare(section,r.answer_html)).length};
    });
  },lessons);
  const libraries = [];
  for(let n=1;n<=3;n++) {
    await page.goto(url(`adendos/genesis-1-${n}/index.html`));
    libraries.push(await page.evaluate(l=>{
      const main=document.querySelector('main');
      const plain = x=>x.replace(/\s+/g,' ').trim();
      const contains = x=>plain(document.body.textContent).includes(plain(x));
      return {verse:l.reference, height:document.body.scrollHeight, details:document.querySelectorAll('details').length,
        sections:[...main.querySelectorAll('section[id]')].map(el=>el.id),
        exactStrings:{latin:contains(l.words.map(w=>w.surface).join(' ')),ownReading:contains(l.reading),
          matos:contains(l.translation),novelty:contains(l.novelty),hints:l.words.filter(w=>contains(w.hint)).length}};
    },lessons.find(l=>l.verse===n)));
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({width,top,word,fallback,libraries,...(width===1280?{stats,repeated}:{})},null,2));
  await page.close();
}
(async()=>{const browser=await chromium.launch({headless:true});try {
  console.log('Chromium',browser.version());
  for(const width of [1280,375,320]) await audit(browser,width);
} finally {await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
