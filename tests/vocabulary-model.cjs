// Teste do modelo compartilhado: somente Node, sem DOM, navegador ou pacotes.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'), context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'assets/vocabulary.js'),'utf8'),context);
const vocabulary=context.window.LatineLegeVocabulary;
const data=JSON.parse(fs.readFileSync(path.join(root,'assets/indices-data.js'),'utf8').replace(/^window.LatineLegeIndexes = /,'').replace(/;\n$/,''));
const plain=value=>JSON.parse(JSON.stringify(value));
function validate(source,kind) {
  const rows=vocabulary.rows(source,kind),population=vocabulary.analysis(source,kind);
  const counts=rows.map(row=>row.positions.length),types=counts.length,total=counts.reduce((a,b)=>a+b,0);
  assert.equal(population.total,total);assert.equal(population.types,types);
  assert.equal(population.tiers.reduce((sum,row)=>sum+row.types,0),types);
  assert.equal(population.tiers.reduce((sum,row)=>sum+row.tokens,0),total);
  assert.equal(population.classes.reduce((sum,row)=>sum+row.types,0),types);
  assert.equal(population.classes.reduce((sum,row)=>sum+row.tokens,0),total);
  population.classes.forEach((band,i)=>{
    const members=counts.filter(count=>count>=band.low&&count<=band.high);
    assert.equal(band.types,members.length);assert.equal(band.tokens,members.reduce((a,b)=>a+b,0));
    if(i) assert.equal(band.low,population.classes[i-1].high+1);
  });
  const sorted=[...counts].sort((a,b)=>b-a);
  population.coverage.forEach(row=>{
    let n=0,sum=0;
    while(sum*100<row.target*total)sum+=sorted[n++];
    while(n<types&&sorted[n]===sorted[n-1])sum+=sorted[n++];
    assert.equal(row.types,n);assert.equal(row.tokens,sum);assert.equal(row.frequency,sorted[n-1]);
    assert.equal(rows.filter(entry=>entry.positions.length>=row.frequency).length,n);
  });
  return population;
}
for(const kind of ['exact','lowercase','group'])validate(data,kind);
const exact=vocabulary.analysis(data,'exact');
assert.deepEqual(plain(exact.classes.map(row=>[row.low,row.high,row.types])),[[1,11,46055],[12,96,4519],[97,536,561],[537,1914,110],[1915,6078,21],[6079,15927,4],[15928,44453,2]]);
assert.deepEqual(plain(exact.coverage.map(row=>[row.target,row.types,row.frequency])),[[50,254,269],[80,4226,15],[90,14117,4],[95,26330,2],[99,51272,1]]);
assert.equal(exact.tiers.length,461);
assert.equal(vocabulary.analysis(data,'lowercase').tiers.length,465);
assert.equal(vocabulary.analysis(data,'group').tiers.length,461);
assert.equal(vocabulary.analysis(data,'lowercase').types,46570);
assert.deepEqual(plain(exact.steps.at(-1)),{mean:33163.5,types:2,head:1,accepted:false});
function synthetic(counts) {
  let start=1;
  const forms=counts.map((count,i)=>{const positions=Array.from({length:count},(_,j)=>start+j);start+=count;return ['w'+i,1,positions];});
  return {forms,groups:[{status:'orthographic'}],summary:{tokens:start-1},locations:[[1,0,1,1,start-1]]};
}
for(const counts of [[1],[1,1,1],[2,1],[8,8,1,1],[10,1,1],[100,10,10,1,1,1,1,1],[3,10,3,1]])validate(synthetic(counts),'exact');
assert.equal(validate(synthetic([8,8,1,1]),'exact').classes.length,1);
assert.equal(validate(synthetic([10,1,1]),'exact').classes.length,2);
assert.deepEqual(plain(vocabulary.analysis(synthetic([3,10,3,1]),'exact').sorted.map(row=>row.id)),[2,1,3,4]);
// Presença em livros conferida com mapa independente de todas as posições.
const bookByPosition=new Uint8Array(data.summary.tokens+1);
for(const [start,bi,,,count] of data.locations)bookByPosition.fill(bi,start,start+count);
for(const kind of ['exact','lowercase','group']) {
  const rows=vocabulary.rows(data,kind);
  for(const row of [...rows.slice(0,80),...rows.slice(-80),rows[Math.floor(rows.length/2)]]) {
    assert.equal(vocabulary.bookCount(data,row.positions),new Set(row.positions.map(pos=>bookByPosition[pos])).size);
  }
}
const catalog=JSON.parse(fs.readFileSync(path.join(root,'data/catalogo.json'),'utf8'));
for(const position of [1,4,917,195998,196022,276264,612431]) {
  const [start,bi,chapter,verse]=data.locations.find(row=>row[0]<=position&&position<row[0]+row[4]);
  assert.equal(vocabulary.reference(data,catalog,position).href,`#${encodeURIComponent(catalog[bi].id)}/${chapter}/${verse}/${position-start+1}`);
}
assert.throws(()=>vocabulary.reference(data,catalog,0));
assert.throws(()=>vocabulary.reference(data,catalog,data.summary.tokens+1));
console.log('Modelo dos três índices: partições, médias sucessivas, parada, empates, cobertura, ranks globais, presença em livros e referências: OK.');
