const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const model = require('../assets/jogo-model.js');
const scenes = JSON.parse(fs.readFileSync(path.join(__dirname,'../data/jogo-contextual.json'),'utf8')).rounds;
function put(state,scene,piece,slot) { return model.place(model.select(state,scene,piece),scene,slot); }
function solve(state,scene) { for(const s of scene.slots) state=put(state,scene,s.answer,s.id); return model.check(state,scene); }
for(const scene of scenes) {
  const initial=model.create(),before=JSON.stringify(initial);
  assert.equal(model.ready(initial,scene),false);
  assert.equal(model.check(initial,scene),initial);
  assert.equal(model.select(initial,scene,'invalid'),initial);
  assert.equal(model.place(initial,scene,'invalid'),initial);
  const solved=solve(initial,scene);
  assert.equal(JSON.stringify(initial),before);
  assert.equal(solved.solved,true);assert.equal(solved.firstTry,true);assert.equal(solved.checks,1);
  assert.equal(model.check(solved,scene),solved);
  assert.equal(model.hint(solved),solved);
  assert.equal(model.reveal(solved,scene),solved);
  assert.equal(model.select(solved,scene,scene.pieces[0].id),solved);
  const hinted=solve(model.hint(initial),scene);
  assert.equal(hinted.solved,true);assert.equal(hinted.firstTry,false);assert.equal(hinted.assisted,true);
  const revealed=model.reveal(initial,scene);
  assert.equal(revealed.solved,true);assert.equal(revealed.revealed,true);assert.equal(revealed.assisted,true);
  assert.equal(revealed.firstTry,false);assert.equal(revealed.checks,0);
  let wrong=initial;
  scene.slots.forEach((s,i)=>{wrong=put(wrong,scene,scene.slots[(i+1)%scene.slots.length].answer,s.id);});
  wrong=model.check(wrong,scene);
  assert.equal(wrong.solved,false);assert.equal(wrong.firstTry,false);
  assert.equal(wrong.wrong.length,scene.slots.length);
  const retry=solve(wrong,scene);
  assert.equal(retry.solved,true);assert.equal(retry.firstTry,false);assert.equal(retry.checks,2);
  let swapped=put(initial,scene,scene.pieces[0].id,scene.slots[0].id);
  swapped=put(swapped,scene,scene.pieces[1].id,scene.slots[1].id);
  swapped=put(swapped,scene,scene.pieces[0].id,scene.slots[1].id);
  assert.equal(swapped.assignments[scene.slots[0].id],scene.pieces[1].id);
  assert.equal(swapped.assignments[scene.slots[1].id],scene.pieces[0].id);
  assert.equal(Object.values(swapped.assignments).length,new Set(Object.values(swapped.assignments)).size);
  // Muitas sequências de movimentos, inclusive sobre um destino já ocupado.
  let moving=initial;
  for(let i=0;i<1000;i++) {
    moving=put(moving,scene,scene.pieces[i%scene.pieces.length].id,scene.slots[Math.floor(i/3)%scene.slots.length].id);
    assert.equal(Object.values(moving.assignments).length,new Set(Object.values(moving.assignments)).size);
    assert.ok(Object.values(moving.assignments).every(id=>scene.pieces.some(p=>p.id===id)));
  }
  assert.equal(solve(moving,scene).solved,true);
  assert.deepEqual(model.shuffle(scene.pieces,()=>0).map(p=>p.id).sort(),scene.pieces.map(p=>p.id).sort());
}
console.log('Jogo: estado puro, encaixes, troca sem duplicação, respostas editoriais, tentativas, pista, revelação, avanço sem falsa primeira tentativa e embaralhamento: OK.');
