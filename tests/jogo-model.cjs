const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const model=require('../assets/jogo-model.js');
const steps=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/jogo-contextual.json'),'utf8')).steps;
for(const step of steps){
 const initial=model.create(),correct=step.options.find(o=>o.correct),wrong=step.options.find(o=>!o.correct);
 assert.equal(model.ready(initial,step),false);assert.deepEqual(model.check(initial,step),initial);
 assert.equal(model.select(initial,step,'invalid'),initial);
 let state=model.select(initial,step,correct.id);assert.equal(model.ready(state,step),true);assert.equal(initial.selected,null);
 state=model.check(state,step);assert.equal(state.solved,true);assert.equal(state.firstTry,true);assert.equal(state.attempts,1);
 assert.equal(model.select(state,step,wrong.id),state);assert.equal(model.check(state,step),state);assert.equal(model.reveal(state,step),state);
 let retry=model.check(model.select(initial,step,wrong.id),step);assert.equal(retry.solved,false);assert.equal(retry.wrong,wrong.id);assert.equal(retry.attempts,1);
 assert.equal(model.ready(retry,step),false);assert.equal(model.check(retry,step),retry);
 retry=model.check(model.select(retry,step,correct.id),step);assert.equal(retry.solved,true);assert.equal(retry.firstTry,false);assert.equal(retry.attempts,2);
 let hinted=model.check(model.select(model.hint(initial),step,correct.id),step);assert.equal(hinted.assisted,true);assert.equal(hinted.firstTry,false);assert.equal(hinted.revealed,false);
 const revealed=model.reveal(initial,step);assert.equal(revealed.solved,true);assert.equal(revealed.revealed,true);assert.equal(revealed.assisted,true);assert.equal(revealed.firstTry,false);assert.equal(revealed.attempts,0);assert.equal(revealed.selected,correct.id);
 assert.deepEqual(new Set(model.shuffle(step.options,()=>0)),new Set(step.options));assert.deepEqual(initial,model.create());
}
console.log('Modelo: 14 comparações, seleção explícita, feedback, tentativas, pista/revelação honestas, estados imutáveis e sem persistência: OK.');
