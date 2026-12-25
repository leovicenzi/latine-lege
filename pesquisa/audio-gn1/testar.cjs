// Run on the private assembly. Observe real media elements, never mock the clock.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const url = new URL(process.argv[2]);
assert(url.protocol === 'file:' || url.hostname === '127.0.0.1');
const expected = [
  'No|princípio|criou|Deus|o céu|e|a terra.',
  'A terra,|porém,|estava|sem forma|e|vazia,|e|as trevas|estavam|sobre|a face|do abismo;|e|o Espírito|de Deus|movia-se|sobre|as águas.',
  'E disse|Deus:|Seja feita|a luz.|E|feita.|foi|a luz'
].flatMap((s,v)=>s.split('|').map((phrase,i)=>[v+1,i+1,phrase]));

async function run(browser,width,height) {
  const page = await browser.newPage({viewport:{width,height},hasTouch:width<760,
    colorScheme:width===375?'dark':'light', reducedMotion:'reduce'});
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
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
  await page.waitForFunction(()=>tracks.length===4 && tracks.every(a=>a.readyState>=1));
  assert.deepEqual(await page.evaluate(()=>tracks.map(a=>[a.paused,Math.round(a.duration*1000)])),[[true,19069],[true,4023],[true,3892],[true,3997]]);
  assert.equal(await page.locator('.escuta-pt button').count(),33);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.evaluate(()=>{
    window.record=[]; window.bad=[];
    const $=s=>document.querySelector(s);
    new MutationObserver(()=>{
      const word=$('.word.escuta-now'), pt=$('.escuta-pt .escuta-now');
      if (!word && !pt) return;
      if (!word || !pt || document.querySelectorAll('.escuta-now').length!==2) { bad.push('par'); return; }
      const id=[Number(word.closest('.verse-line').dataset.verse),Number(word.dataset.token)+1,pt.textContent];
      const support=$('#support-panel');
      const min=$('#escuta').getBoundingClientRect().bottom;
      const max=getComputedStyle(support).position==='fixed'?support.getBoundingClientRect().top:innerHeight;
      for(const node of [word,pt]) {
        const box=node.getBoundingClientRect();
        if (box.top<min-1 || box.bottom>max+1 || box.left<0 || box.right>innerWidth) bad.push([id,box.top,box.bottom,min,max]);
      }
      record.push(id);
    }).observe($('#reader-text'),{attributes:true,attributeFilter:['class'],subtree:true});
  });
  await tap('#escuta-play');
  await page.waitForFunction(()=>tracks[0].ended,null,{timeout:28000});
  await page.waitForFunction(()=>!document.querySelector('.escuta-now'));
  const log=await page.evaluate(()=>({record,bad}));
  assert.deepEqual(log.record,expected,`${width}: ${JSON.stringify(log.record)}`);
  assert.deepEqual(log.bad,[],`${width}: ${JSON.stringify(log.bad)}`);
  assert.match(await page.innerText('#read-count'),/^0 de 31/);
  for(const ms of [3800,7200,10300,13500,15400,17000,19000]) assert.deepEqual(await seek(ms),[]);
  assert.deepEqual(await seek(6000),['inánis','sem forma']);
  assert.deepEqual(await seek(15800),['Fiat','Seja feita']);
  assert.deepEqual(await seek(17600),['facta','feita.']);
  assert.deepEqual(await seek(18100),['est','foi']);
  await page.press('#escuta-progress','ArrowRight');
  assert.equal(await page.locator('.escuta-pt .escuta-now').innerText(),'a luz');
  await page.selectOption('#escuta-rate','0.8'); await tap('[data-start="2"]');
  await page.waitForSelector('#verse-2 .escuta-now');
  await tap('#escuta-play');
  const time=await page.evaluate(()=>tracks[0].currentTime);
  assert(time>=4.09 && time<5.7); await page.waitForTimeout(120);
  assert.deepEqual(await page.evaluate(()=>[tracks[0].currentTime,tracks[0].paused,tracks[0].playbackRate]),[time,true,0.8]);
  await tap('#escuta-play'); await page.waitForFunction(t=>tracks[0].currentTime>t+0.04,time);
  await tap('#verse-2 .word[data-token="3"]');
  await page.waitForSelector('#tree-overlay .tree-leaf');
  assert(await page.evaluate(()=>tracks[0].paused && !document.querySelector('.escuta-now')));
  await page.keyboard.press('Escape');
  await tap('#verse-2 .escuta-pt button:nth-child(4)');
  await page.waitForSelector('#verse-2 .word.escuta-now[data-token="3"]');
  await tap('#escuta-h');
  assert(await page.locator('#escuta-test[open]').isVisible());
  for (const i of [1,2,3]) {
    await tap(`.escuta-options button:nth-child(${i})`);
    await page.waitForFunction(n=>tracks[n].currentTime>0.06 && !tracks[n].paused,i);
    assert.equal(await page.evaluate(()=>tracks.filter(t=>!t.paused).length),1);
  }
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>tracks.every(t=>t.paused));
  await tap('[data-start="3"]'); await page.waitForSelector('#verse-3 .escuta-now');
  await tap('#tab-review'); await page.waitForFunction(()=>tracks.every(t=>t.paused));
  await tap('#tab-reader');
  await page.selectOption('#reading-mode','glosses'); assert.equal(await page.locator('.escuta-pt').count(),0);
  await page.selectOption('#reading-mode','latin'); assert.equal(await page.locator('.escuta-pt button').count(),33);
  await page.selectOption('#chapter-select','2'); await page.waitForSelector('#escuta',{state:'hidden'});
  assert.equal(await page.locator('.escuta-pt').count(),0);
  assert.deepEqual(errors,[]);
  await page.close(); console.log(width,height,'33 pares, pausas, busca, árvores, comparação, navegação: OK');
}
(async()=>{
  const browser=await chromium.launch();
  try {
    await Promise.all([[320,550],[375,812],[1280,900]].map(size=>run(browser,...size)));
    const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(url.href);
    assert.equal(await plain.locator('.chapter-guide-static details').count(),31);
    assert.equal(await plain.locator('#escuta').count(),0);
    assert(await plain.locator('audio[controls][src="escuta/genesis.wav"]').isVisible());
    console.log('Sem JS: áudio nativo e 31 apoios disponíveis.');
  } finally { await browser.close(); }
})();
