'use strict';
// Auditoria local de Gn 1. Não confundir coerência entre ficha e painel com acerto filológico.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '../..');
const url = pathToFileURL(path.join(root, 'index.html')).href;
const cards = require('../../editorial/apoio-gn-1/arvores-gn-1.json');
const chapter = readFileSync(path.join(root,'corpus/vulgate/Genesis.txt'),'utf8').split('\n')
  .filter(line=>line.startsWith('1\t')).map(line=>line.split('\t')[2].split(/\s+/));

function expected(verse, words) {
  const lesson = verse<=7 ? require(`../../editorial/licoes/Genesis-1-${verse}.json`) : null;
  const readings = new Map();
  for (const [key,card] of Object.entries(cards)) {
    for (const [v,n,surface,title,reading,withWords] of card.focus) {
      if (v!==verse) continue;
      assert.equal(words[n-1],surface,`${v}:${n}`);
      assert.ok(!readings.has(n),`leitura repetida em ${v}:${n}`);
      readings.set(n,{title,reading,withWords,group:card.contrast || key});
    }
  }
  assert.equal(readings.size,words.length,`Gn 1,${verse}`);
  return words.map((surface,i)=>{
    const n = i+1, {title,reading,withWords,group} = readings.get(n);
    const peers = [], alternatives = new Map();
    for (let j=1; j<=words.length; j++) {
      const other = readings.get(j);
      if (other.title===title && j!==n) peers.push(j);
      if (other.group===group && other.title!==title && !alternatives.has(other.title)) {
        alternatives.set(other.title,j);
      }
    }
    return {surface,title,reading,peers:withWords || peers,targets:[...alternatives.values()],
      gloss:lesson?.words[i].gloss ?? null, review:lesson ? i : null};
  });
}

// Uma página por versículo limita a sequência de mudanças de endereço no navegador.
// Aciona os controles no DOM. Toque, teclado e layout têm testes próprios no leitor.
function exercise(verse) {
  const $ = selector=>document.querySelector(selector);
  const words = [...document.querySelectorAll(`#verse-${verse} .word`)];
  function show(word) {
    word.click();
    const title = $('.tree-detail strong').textContent;
    const reading = $('.tree-detail span').textContent;
    const peers = words.flatMap((el,i)=>el.classList.contains('read-together') ? [i+1] : []);
    $('#tree-help').click();
    return {title,reading,peers};
  }
  function panel() {
    const review = $('#word-content [data-mark-word]');
    return {hash:location.hash,surface:$('#word-heading').textContent,
      title:$('#word-content .etym-focus strong').textContent,
      reading:$('#word-content .etym-focus span').textContent,
      gloss:$('#word-content .word-gloss')?.textContent ?? null,
      review:review ? Number(review.dataset.markWord) : null,
      exploring:!!$('#word-content .etym-topic[open]')};
  }
  return words.map(word=>{
    const tree = show(word), initial = panel();
    const links = [...document.querySelectorAll('#word-content [data-compare-word]')];
    const targets = links.map(button=>Number(button.dataset.compareWord)+1);
    const collapsed = !!$('#word-content .word-reading details:not([open])');
    const visits = targets.map((n,i)=>{
      if (i) show(word);
      $('#word-content .word-reading details:not([open]) > summary')?.click();
      $(`#word-content [data-compare-word="${n-1}"]`).click();
      return panel();
    });
    return {tree,initial,targets,collapsed,visits};
  });
}

(async()=>{
  const browser = await chromium.launch();
  const counts = {leituras:0,comAcompanhantes:0,comComparacoes:0,destinos:0,glosas:0};
  try {
    assert.equal(chapter.length,31);
    for (const [i,words] of chapter.entries()) {
      const v = i+1, rows = expected(v,words);
      const page = await browser.newPage({offline:true,reducedMotion:'reduce'});
      await page.goto(url);
      await page.waitForSelector(`#verse-${v} .word`);
      const seen = await page.evaluate(exercise,v);
      await page.close();
      assert.equal(seen.length,rows.length);
      function panel(n) {
        const {surface,title,reading,gloss,review} = rows[n-1];
        return {hash:`#Genesis/1/${v}/${n}`,surface,title,reading,gloss,review,exploring:false};
      }
      for (const [j,{title,reading,peers,targets,gloss}] of rows.entries()) {
        assert.deepEqual(seen[j],{tree:{title,reading,peers},initial:panel(j+1),targets,
          collapsed:targets.length>2,visits:targets.map(panel)},`Gn 1,${v} · palavra ${j+1}`);
        counts.leituras++;
        if (peers.length) counts.comAcompanhantes++;
        if (targets.length) counts.comComparacoes++;
        counts.destinos+=targets.length;
        if (gloss) counts.glosas++;
      }
    }
    console.log(counts);
  } finally { await browser.close(); }
})();
