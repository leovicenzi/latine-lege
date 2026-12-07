/* Estado transitório do jogo de comparações; sem DOM, rede ou persistência. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LatineLegePuzzle=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 const create=()=>({selected:null,attempts:0,solved:false,firstTry:false,assisted:false,revealed:false,wrong:null});
 const answer=step=>step.options.find(o=>o.correct);
 const ready=(state,step)=>!state.solved&&step.options.some(o=>o.id===state.selected)&&state.selected!==state.wrong;
 function select(state,step,id){if(state.solved||!step.options.some(o=>o.id===id))return state;return{...state,selected:id};}
 function check(state,step){
  if(!ready(state,step))return state;
  const correct=state.selected===answer(step).id;
  return{...state,attempts:state.attempts+1,solved:correct,firstTry:correct&&state.attempts===0&&!state.assisted,wrong:correct?null:state.selected};
 }
 const hint=state=>state.solved?state:{...state,assisted:true};
 function reveal(state,step){if(state.solved)return state;return{...state,selected:answer(step).id,solved:true,assisted:true,revealed:true,firstTry:false,wrong:null};}
 function shuffle(items,random=Math.random){const out=[...items];for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
 return{create,select,ready,check,hint,reveal,shuffle};
});
