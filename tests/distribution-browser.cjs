const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||undefined});
  try {
    const root=path.resolve(__dirname,'..'),url=pathToFileURL(path.join(root,'index.html')).href;
    const data=JSON.parse(fs.readFileSync(path.join(root,'assets/indices-data.js'),'utf8').replace(/^window.LatineLegeIndexes = /,'').replace(/;\n$/,''));
    const counts={exact:data.forms.map(row=>row[2].length),lowercase:data.lowercase_groups.map(row=>row.forms.reduce((sum,fid)=>sum+data.forms[fid-1][2].length,0)),group:data.groups.map(row=>row.positions.length)};
    const context=await browser.newContext({viewport:{width:1280,height:950},offline:true});
    const page=await context.newPage(),errors=[],external=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('request',request=>{if(/^https?:/.test(request.url()))external.push(request.url());});
    await page.goto(url);await page.click('#tab-statistics');await page.waitForSelector('#distribution-content:not([hidden])');
    const mean=await page.locator('#mean-equation').textContent();
    const ranking=await page.locator('#ranking-selection-summary').textContent();
    for(const id of ['index-kind','distribution-kind','ranking-kind']) {
      assert.equal(await page.locator(`#${id}`).inputValue(),'lowercase');
      assert.equal(await page.locator(`#${id} option[value="exact"]`).evaluate(node=>node.disabled),true);
      assert.equal(await page.locator(`#${id} option[value="exact"]`).evaluate(node=>node.hidden),true);
    }
    // Independent cumulative coverage fixture; preserve whole ties at each target.
    const initialSorted=[...counts.lowercase].sort((a,b)=>b-a);
    const initialCoverage=[50,80,90,95,99].map(target=>{
      let n=0,sum=0;
      while(sum*100<target*612431)sum+=initialSorted[n++];
      while(n<initialSorted.length&&initialSorted[n]===initialSorted[n-1])sum+=initialSorted[n++];
      return `${n.toLocaleString('pt-BR')} (${(100*n/initialSorted.length).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}%)`;
    });
    assert.deepEqual(await page.locator('#distribution-coverage tr td:first-of-type').allTextContents(),initialCoverage);
    await page.locator('#exact-analysis-details > summary').click();
    await page.check('#exact-analysis');
    assert.equal(await page.locator('#distribution-kind').inputValue(),'lowercase');
    for(const kind of ['exact','lowercase','group']) {
      await page.selectOption('#distribution-kind',kind);
      if(kind==='exact') {
        assert.deepEqual(await page.locator('#distribution-classes th').allTextContents(),['1–11','12–96','97–536','537–1.914','1.915–6.078','6.079–15.927','15.928–44.453']);
        assert.deepEqual(await page.locator('#distribution-coverage tr td:first-of-type').allTextContents(),['254 (0,50%)','4.226 (8,24%)','14.117 (27,53%)','26.330 (51,35%)','51.272 (100,00%)']);
        assert.match(await page.locator('#distribution-pareto').textContent(),/88,52%/);
      }
      const ranges=await page.locator('#distribution-classes th').allTextContents();
      const parsed=ranges.map(value=>value.split('–').map(part=>Number(part.replaceAll('.',''))));
      const displayed=await page.locator('#distribution-classes tr').evaluateAll(nodes=>nodes.map(node=>({types:Number(node.children[1].textContent.split(' ')[0].replaceAll('.','')),tokens:Number(node.children[2].textContent.replaceAll('.',''))})));
      assert.equal(displayed.reduce((sum,row)=>sum+row.types,0),counts[kind].length);
      assert.equal(displayed.reduce((sum,row)=>sum+row.tokens,0),612431);
      parsed.forEach(([low,high],i)=>assert.equal(counts[kind].filter(count=>count>=low&&count<=high).length,displayed[i].types));
      // Botão da faixa aplica índice, intervalo e paginação à lista, sem recalcular o corpus.
      await page.locator('#distribution-classes [data-band="1"]').click();
      await page.waitForFunction(kind=>document.querySelector('#index-kind').value===kind&&document.querySelector('#index-frequency').value==='range',kind);
      assert.equal(await page.evaluate(()=>document.activeElement.id),'index-consult-title');
      assert.match(await page.locator('#index-frequency-note').textContent(),/Os totais e rankings globais não mudam/);
      const expected=displayed[1].types.toLocaleString('pt-BR');
      assert.ok((await page.locator('#index-results').textContent()).includes(`de ${expected} entradas`));
      await page.click('#index-next');assert.match(await page.locator('#index-results').textContent(),/^41–80/);
      await page.fill('#index-search','sem-resultado-123456');
      assert.equal(await page.locator('#index-rows td').getAttribute('colspan'),'6');
      await page.locator('#distribution-coverage [data-coverage="1"]').click();
      const sorted=[...counts[kind]].sort((a,b)=>b-a);let n=0,sum=0;
      while(sum*100<80*612431)sum+=sorted[n++];
      while(n<sorted.length&&sorted[n]===sorted[n-1])sum+=sorted[n++];
      assert.ok((await page.locator('#index-results').textContent()).includes(`de ${n.toLocaleString('pt-BR')} entradas`));
      assert.equal(await page.locator('#index-search').inputValue(),'');
      assert.equal(await page.locator('#index-previous').isDisabled(),true);
      assert.equal(await page.locator('#ranking-selection-summary').textContent(),ranking);
      assert.equal(await page.locator('#mean-equation').textContent(),mean);
      await page.selectOption('#index-frequency','hapax');
      const hapax=counts[kind].filter(count=>count===1).length.toLocaleString('pt-BR');
      assert.ok((await page.locator('#index-results').textContent()).includes(`de ${hapax} entradas`));
      await page.selectOption('#index-frequency','above');
      const above=counts[kind].filter(count=>count*counts[kind].length>612431).length.toLocaleString('pt-BR');
      assert.ok((await page.locator('#index-results').textContent()).includes(`de ${above} entradas`));
    }
    await page.selectOption('#index-kind','lowercase');await page.selectOption('#index-frequency','all');await page.fill('#index-search','#5');
    assert.equal(await page.locator('#index-rows td').nth(1).textContent(),'cælum');
    assert.equal(await page.locator('#index-rows td').nth(2).textContent(),'180');
    await page.locator('#index-rows summary').click();
    assert.match(await page.locator('#index-rows').textContent(),/cælum · Cælum/);
    const bookCount=new Set(data.locations.filter(([start,,,,count])=>data.lowercase_groups[4].forms.some(fid=>data.forms[fid-1][2].some(pos=>pos>=start&&pos<start+count))).map(row=>row[1])).size;
    assert.equal(await page.locator('#index-rows td').nth(4).textContent(),`${bookCount} / 73`);
    await page.selectOption('#distribution-kind','exact');await page.locator('#distribution-classes [data-band="0"]').click();
    await page.selectOption('#index-kind','lowercase');
    assert.equal(await page.locator('#index-frequency').inputValue(),'all');
    assert.match(await page.locator('#index-results').textContent(),/46\.570 entradas/);
    await page.locator('#distribution-zipf').locator('..').locator('..').locator('summary').click();
    assert.ok(await page.locator('#distribution-zipf .distribution-curve').getAttribute('d'));
    assert.match(await page.locator('#distribution-zipf-note').textContent(),/51\.272.*461 níveis/);
    await page.selectOption('#theme-select','dark');await page.emulateMedia({media:'print'});
    assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(255, 255, 255)');
    await page.emulateMedia({media:'screen'});await page.selectOption('#theme-select','system');
    assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),[]);
    const phone=await context.newPage();await phone.setViewportSize({width:375,height:812});phone.on('pageerror',error=>errors.push(error.message));
    await phone.goto(url);await phone.click('#tab-statistics');await phone.waitForSelector('#distribution-content:not([hidden])');
    assert.equal(await phone.locator('#distribution-kind').inputValue(),'lowercase');
    await phone.locator('#exact-analysis-details > summary').click();await phone.check('#exact-analysis');
    for(const kind of ['exact','lowercase','group']) {
      await phone.selectOption('#distribution-kind',kind);
      assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await phone.locator('#distribution-classes [data-band="6"]').click();
    assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const blocked=await browser.newContext({offline:true});
    await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
    const denied=await blocked.newPage();denied.on('pageerror',error=>errors.push(error.message));
    await denied.goto(url);await denied.click('#tab-statistics');await denied.waitForSelector('#distribution-classes tr');
    const nojs=await browser.newPage({javaScriptEnabled:false,offline:true});await nojs.goto(url);
    assert.equal(await nojs.locator('#verse-1').isVisible(),true);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log('Faixas e cobertura: três índices, empates, filtros, presença em livros, paginação, rankings independentes, offline, armazenamento bloqueado, temas, impressão, celular e ausência de JS: OK.');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
