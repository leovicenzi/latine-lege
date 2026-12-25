// Run on the private assembly. Observe real media elements, never mock the clock.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const url = new URL(process.argv[2]);
assert(url.protocol === 'file:' || url.hostname === '127.0.0.1');
const data = JSON.parse(fs.readFileSync(path.join(__dirname,'alinhamento.json'),'utf8'));
const total = data.audio.duracao_ms;
// Expected sequence: [verse, Latin position in the verse, Portuguese groups lit with it].
const expected = [], gaps = [];
{
  const offset = {};
  let previous;
  for (const {v,latim,pt} of data.oracoes) {
    latim.forEach(([,start,end],i)=>{
      offset[v] = (offset[v] ?? 0) + 1;
      expected.push([v,offset[v],pt.filter(([ids])=>[ids].flat().includes(i+1)).map(([,p])=>p).join('|')]);
      if (previous && start - previous >= 150) gaps.push(Math.round((start + previous)/2));
      previous = end;
    });
  }
}
const groups = data.oracoes.reduce((n,c)=>n+c.pt.length,0);
assert.equal(expected.length,103); assert.equal(gaps.length,23); // pauses of at least 150 ms between highlighted words

async function run(browser,width,height) {
  const page = await browser.newPage({viewport:{width,height},hasTouch:width<760,
    colorScheme:width===375?'dark':'light', reducedMotion:'reduce'});
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{ if (m.type()==='warning' || m.type()==='error') errors.push(m.text()); });
  page.on('response',r=>{if(r.status() >= 400) errors.push(r.url());});
  await page.route('**/*',route=>{
    const target = new URL(route.request().url());
    if (url.protocol === target.protocol && target.origin === url.origin) return route.continue();
    errors.push(target.href); return route.abort();
  });
  await page.addInitScript(()=>{
    window.tracks=[];
    window.Audio=new Proxy(Audio,{construct(type,args){ const audio=new type(...args); tracks.push(audio); return audio; }});
    Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}});
  });
  await page.goto(url.href);
  await page.waitForSelector('#escuta-play');
  const tap = selector=> width<760 ? page.tap(selector) : page.click(selector);
  const seek = ms=>page.evaluate(value=>{
    const bar=document.querySelector('#escuta-progress'); bar.value=String(value);bar.dispatchEvent(new Event('input'));
    return [...document.querySelectorAll('.escuta-now')].map(el=>el.textContent);
  },ms);
  await page.waitForFunction(()=>tracks.length===3 && tracks.every(a=>a.readyState>=1));
  assert.deepEqual(await page.evaluate(()=>tracks.map(a=>[a.paused,Math.round(a.duration*1000)])),[[true,total],[true,4023],[true,3892]]);
  assert.equal(await page.locator('.escuta-pt button').count(),groups);
  assert.equal(await page.locator('.escuta-pt').count(),data.oracoes.length);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.equal(await page.locator('.escuta-now').count(),0);
  assert.equal(await page.innerText('#escuta-again'),'Gn 1,1 ↺');
  await page.evaluate(()=>{
    window.record=[]; window.bad=[];
    const $=s=>document.querySelector(s);
    new MutationObserver(()=>{
      const words=document.querySelectorAll('.word.escuta-now'), pts=[...document.querySelectorAll('.escuta-pt .escuta-now')];
      if (!words.length && !pts.length) return;
      if (words.length!==1) { bad.push('palavra'); return; }
      const word=words[0];
      const id=[Number(word.closest('.verse-line').dataset.verse),Number(word.dataset.token)+1,pts.map(p=>p.textContent).join('|')];
      if (JSON.stringify(record.at(-1))===JSON.stringify(id)) return;
      const support=$('#support-panel');
      const min=$('#escuta').getBoundingClientRect().bottom;
      const max=getComputedStyle(support).position==='fixed'?support.getBoundingClientRect().top:innerHeight;
      for(const node of [word,...pts]) {
        const box=node.getBoundingClientRect();
        if (box.top<min-1 || box.bottom>max+1 || box.left<0 || box.right>innerWidth) bad.push([id,box.top,box.bottom,min,max]);
      }
      record.push(id);
    }).observe($('#reader-text'),{attributes:true,attributeFilter:['class'],subtree:true});
  });
  await tap('#escuta-play');
  await page.waitForFunction(()=>tracks[0].ended,null,{timeout:total+20000});
  await page.waitForFunction(()=>!document.querySelector('.escuta-now'));
  const log=await page.evaluate(()=>({record,bad}));
  assert.deepEqual(log.record,expected,`${width}: ${JSON.stringify(log.record)}`);
  assert.deepEqual(log.bad,[],`${width}: ${JSON.stringify(log.bad)}`);
  assert.match(await page.innerText('#read-count'),/^0 de 31/);
  for(const ms of gaps) assert.deepEqual(await seek(ms),[],`pausa ${ms}`);
  // Independent spot checks of the correspondences, not derived from the JSON.
  assert.deepEqual(await seek(6000),['inánis','sem forma']);
  assert.deepEqual(await seek(15800),['Fiat','Seja feita']);
  assert.deepEqual(await seek(17600),['facta','feita.']);
  assert.deepEqual(await seek(18100),['est','foi']);
  await page.press('#escuta-progress','ArrowRight');
  assert.equal(await page.locator('.escuta-pt .escuta-now').innerText(),'a luz');
  assert.deepEqual(await seek(21000),['lucem','a luz']);
  assert.deepEqual(await seek(29500),['factúmque','e','houve']);
  assert.deepEqual(await seek(30000),['est','houve']);
  assert.deepEqual(await seek(37000),['aquárum:','das águas;']);
  assert.deepEqual(await seek(45700),['his,','daquelas']);
  assert.deepEqual(await seek(49500),['ita.','assim']);
  assert.deepEqual(await seek(50500),['Vocavítque','E','chamou']);
  assert.deepEqual(await seek(53200),['et']);
  assert.deepEqual(await seek(56000),['secúndus.','segundo']);
  assert.equal(await page.innerText('#escuta-again'),'Gn 1,8 ↺');
  assert(await page.locator('#escuta-next').isDisabled());
  // Verse navigation: previous, repeat, next; pause keeps the position.
  await page.selectOption('#escuta-rate','0.8');
  await tap('#escuta-prev'); await page.waitForSelector('#verse-7 .escuta-now');
  assert.equal(await page.innerText('#escuta-again'),'Gn 1,7 ↺');
  await tap('#escuta-play');
  const time=await page.evaluate(()=>tracks[0].currentTime);
  assert(time>=39.9 && time<42); await page.waitForTimeout(120);
  assert.deepEqual(await page.evaluate(()=>[tracks[0].currentTime,tracks[0].paused,tracks[0].playbackRate]),[time,true,0.8]);
  await tap('#escuta-again'); await page.waitForFunction(()=>!tracks[0].paused && tracks[0].currentTime < 40.5);
  await tap('#escuta-next'); await page.waitForSelector('#verse-8 .escuta-now');
  await seek(0); assert(await page.locator('#escuta-prev').isDisabled());
  await tap('#escuta-next'); await page.waitForSelector('#verse-2 .escuta-now');
  await page.waitForFunction(t=>tracks[0].currentTime>t+0.04,4.1);
  await tap('#verse-2 .word[data-token="3"]');
  await page.waitForSelector('#tree-overlay .tree-leaf');
  assert(await page.evaluate(()=>tracks[0].paused && !document.querySelector('.escuta-now')));
  await page.keyboard.press('Escape');
  await tap('#verse-6 .escuta-pt button:nth-child(8)');
  await page.waitForSelector('#verse-6 .word.escuta-now[data-token="7"]');
  await tap('#verse-8 .escuta-pt button:nth-child(3)');
  await page.waitForSelector('#verse-8 .word.escuta-now[data-token="0"]');
  await tap('#escuta-h');
  assert(await page.locator('#escuta-test[open]').isVisible());
  assert.equal(await page.locator('.escuta-options button').count(),2);
  for (const i of [1,2]) {
    await tap(`.escuta-options button:nth-child(${i})`);
    await page.waitForFunction(n=>tracks[n].currentTime>0.06 && !tracks[n].paused,i);
    assert.equal(await page.evaluate(()=>tracks.filter(t=>!t.paused).length),1);
  }
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>tracks.every(t=>t.paused));
  await tap('#escuta-play'); await page.waitForSelector('.escuta-now');
  await tap('#tab-review'); await page.waitForFunction(()=>tracks.every(t=>t.paused));
  await tap('#tab-reader');
  await page.selectOption('#reading-mode','glosses'); assert.equal(await page.locator('.escuta-pt').count(),0);
  await page.selectOption('#reading-mode','latin'); assert.equal(await page.locator('.escuta-pt button').count(),groups);
  await page.selectOption('#chapter-select','2'); await page.waitForSelector('#escuta',{state:'hidden'});
  assert.equal(await page.locator('.escuta-pt').count(),0);
  assert.deepEqual(errors,[]);
  await page.close(); console.log(width,height,`${expected.length} palavras, ${groups} trechos, ${gaps.length} pausas, navegação, árvores, comparação: OK`);
}
(async()=>{
  const browser=await chromium.launch();
  try {
    await Promise.all([[320,550],[375,812],[1280,900]].map(size=>run(browser,...size)));
    const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(url.href);
    assert.equal(await plain.locator('.chapter-guide-static details').count(),31);
    assert.equal(await plain.locator('#escuta').count(),0);
    assert(await plain.locator(`audio[controls][src="escuta/${data.audio.arquivo}"]`).isVisible());
    console.log('Sem JS: áudio nativo e 31 apoios disponíveis.');
  } finally { await browser.close(); }
})();
