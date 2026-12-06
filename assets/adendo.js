'use strict';
// Apenas melhoria de navegação. Todo conteúdo e respostas usam HTML nativo.
(() => {
  function revealTarget() {
    let id;
    try {id=decodeURIComponent(location.hash.slice(1));}catch(_){return;}
    const target=document.getElementById(id);
    if(!target)return;
    for(let element=target;element;element=element.parentElement)if(element.tagName==='DETAILS')element.open=true;
    target.scrollIntoView({block:'start'});
  }
  window.addEventListener('hashchange',revealTarget);
  revealTarget();
})();
