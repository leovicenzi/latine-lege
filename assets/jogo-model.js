/* Estado de um quebra-cabeça; sem DOM, armazenamento ou inferência linguística. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LatineLegePuzzle = api;
})(globalThis, () => {
  'use strict';
  function create() {
    return {assignments:{}, selected:null, checks:0, assisted:false, revealed:false, solved:false, firstTry:null, wrong:[]};
  }
  function select(state, scene, id) {
    if (state.solved || !scene.pieces.some(p => p.id === id)) return state;
    return {...state, selected:state.selected === id ? null : id};
  }
  function place(state, scene, target) {
    if (state.solved || !state.selected || !scene.slots.some(s => s.id === target)) return state;
    const assignments = {...state.assignments};
    const origin = Object.keys(assignments).find(id => assignments[id] === state.selected);
    const displaced = assignments[target];
    if (origin) delete assignments[origin];
    if (origin && origin !== target && displaced) assignments[origin] = displaced;
    assignments[target] = state.selected;
    return {...state, assignments, selected:null, wrong:[]};
  }
  function ready(state, scene) {
    return scene.slots.every(slot => scene.pieces.some(p => p.id === state.assignments[slot.id]));
  }
  function check(state, scene) {
    if (state.solved || !ready(state, scene)) return state;
    const wrong = scene.slots.filter(slot => state.assignments[slot.id] !== slot.answer).map(slot => slot.id);
    const solved = wrong.length === 0;
    return {...state, checks:state.checks+1, selected:null, wrong, solved,
      firstTry:state.firstTry === null ? solved && !state.assisted : state.firstTry};
  }
  function hint(state) { return state.solved ? state : {...state, assisted:true}; }
  function reveal(state, scene) {
    if (state.solved) return state;
    return {...state, assignments:Object.fromEntries(scene.slots.map(s => [s.id,s.answer])), selected:null,
      assisted:true, revealed:true, solved:true, firstTry:state.firstTry === null ? false : state.firstTry, wrong:[]};
  }
  function shuffle(items, random=Math.random) {
    const shuffled = [...items];
    for (let i=shuffled.length-1; i>0; i--) {
      const j = Math.floor(random()*(i+1));
      [shuffled[i],shuffled[j]] = [shuffled[j],shuffled[i]];
    }
    return shuffled;
  }
  return Object.freeze({create,select,place,ready,check,hint,reveal,shuffle});
});
