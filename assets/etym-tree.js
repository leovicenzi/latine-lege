'use strict';
// The tree is anchored to an existing token. This module knows neither corpus nor study state.
window.LatineLegeTrees = Object.freeze({create(overlay, lowerPanel) {
  const $ = id => overlay.querySelector('#'+id);
  const treeOverlay = overlay;
  let treeOrigin, paintPending = false, growthTimer;
  function paintTree() {
    if (!treeOrigin) return;
    const r = treeOrigin.getBoundingClientRect();
    const line = (treeOrigin.closest('.verse-words') || treeOrigin.parentElement).getBoundingClientRect();
    const top = line.top-164;
    const yAnchor = r.top+r.height/2-top;
    const yBase = line.bottom-top+6;
    const width = Math.min(385,document.documentElement.clientWidth-12);
    const center = r.left+r.width/2;
    const left = Math.max(6,Math.min(center-width/2,document.documentElement.clientWidth-width-6));
    const x = center-left;
    treeOverlay.style.setProperty('--tree-width',width+'px');
    treeOverlay.style.setProperty('--tree-left',left+'px');
    treeOverlay.style.setProperty('--tree-top',top+'px');
    treeOverlay.style.setProperty('--tree-roots',(yBase+23)+'px');
    treeOverlay.style.setProperty('--tree-height',(yBase+128)+'px');
    const fixedPanel = lowerPanel && getComputedStyle(lowerPanel).position === 'fixed' && lowerPanel.getClientRects().length;
    const limit = fixedPanel ? Math.min(innerHeight,lowerPanel.getBoundingClientRect().top) : innerHeight;
    const below = top+yBase+122 < limit;
    treeOverlay.style.setProperty('--tree-help-top',(below ? yBase+78 : Math.max(8-top,67))+'px');
    treeOverlay.classList.toggle('help-above',!below);
    treeOverlay.style.visibility = r.bottom < 0 || r.top >= innerHeight ? 'hidden' : 'visible';
    const svg = $('tree-paint');
    svg.replaceChildren();
    svg.setAttribute('viewBox',`0 0 ${width} ${yBase+128}`);
    function shape(kind,d,stroke) {
      const path = document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('class',kind);
      path.setAttribute('d',d);
      if (stroke) path.setAttribute('stroke-width',String(stroke));
      if (kind === 'limb') path.setAttribute('pathLength','1');
      svg.append(path);
    }
    const leaves = [...$('word-tree').querySelectorAll('.etym-canopy li')];
    const crown = leaves.length ? (x+width*.5)/2 : x;
    shape('bark',`M${x-16} ${yBase} Q${x-8} ${yAnchor+15} ${x-6} ${yAnchor-9} Q${x} 118 ${crown-3} 106 Q${x+8} 127 ${x+7} ${yAnchor-9} Q${x+8} ${yAnchor+16} ${x+19} ${yBase+2} Q${x} ${yBase-4} ${x-16} ${yBase}Z`);
    const branches = new Map();
    const tips = leaves.map((leaf,i)=>{
      const end = width*(i+.5)/leaves.length;
      const y = 6+(i%2)*7;
      const route = leaf.dataset.path ? leaf.dataset.path.split('|') : [];
      let parent = '';
      route.forEach((name,depth)=>{
        const id = parent+'|'+name;
        if (!branches.has(id)) branches.set(id,{name,parent,depth,ends:[]});
        branches.get(id).ends.push(end);
        parent = id;
      });
      leaf.style.setProperty('--leaf-width',`${Math.min(45,96/leaves.length)}%`);
      leaf.style.setProperty('--leaf-x',`${end*100/width}%`);
      leaf.style.setProperty('--leaf-y',`${y}px`);
      return {end,y,parent};
    });
    const junction = {x:crown,y:128};
    const twig = (from,to,size) => shape('limb',`M${from.x} ${from.y} C${from.x} ${(from.y+to.y)/2} ${to.x} ${(from.y+to.y)/2} ${to.x} ${to.y}`,size);
    if(leaves.length) twig({x,y:yAnchor-5},junction,4.8);
    for (const node of branches.values()) {
      node.x = node.ends.reduce((a,b)=>a+b,0)/node.ends.length;
      node.y = node.depth===0 ? 106 : 81;
      twig(branches.get(node.parent) || junction,node,3.4);
    }
    for (const {end,y,parent} of tips) {
      twig(branches.get(parent) || junction,{x:end,y:y+41},2.6);
      shape('foliage',`M${end-24} ${y+37} Q${end-40} ${y+17} ${end-16} ${y+13} Q${end-5} ${y+2} ${end+10} ${y+13} Q${end+38} ${y+13} ${end+32} ${y+35} Q${end+15} ${y+55} ${end-24} ${y+37}Z`);
    }
    for (const {name,x:tx,y} of branches.values()) {
      const label = document.createElementNS('http://www.w3.org/2000/svg','text');
      label.setAttribute('y',String(y));
      label.setAttribute('class','tree-intermediary');
      label.textContent = name;
      svg.append(label);
      const margin = Math.min(width/2, label.getComputedTextLength()/2+6);
      label.setAttribute('x',String(Math.max(margin,Math.min(width-margin,tx))));
    }
    const roots = $('word-tree').querySelectorAll('.etym-roots li');
    const conjecture = roots.length === 0 || $('word-tree').querySelector('.root-reconstructed,.root-hypothesis');
    const kind = conjecture ? 'root conjecture' : 'root';
    const lateral = $('word-tree').querySelector('.etym-side');
    if (lateral) {
      const fork = width*.40;
      shape(kind,`M${x} ${yBase-3} Q${x} ${yBase+12} ${fork} ${yBase+17} L${width*.25} ${yBase+27}`,3.2);
      shape('root conjecture',`M${fork} ${yBase+17} Q${width*.55} ${yBase+12} ${width*.75} ${yBase+27}`,2.5);
    }
    for (const side of lateral ? [] : [-1,1]) {
      const end = Math.max(4,Math.min(width-4,x+side*76));
      shape(kind,`M${x+5*side} ${yBase-4} Q${x+side*21} ${yBase+9} ${end-side*19} ${yBase+13} Q${end-side*9} ${yBase+12} ${end} ${yBase+24}`,3.2);
      shape(kind,`M${x+12*side} ${yBase+2} Q${x+side*20} ${yBase+18} ${x+side*27} ${yBase+24}`,1.7);
    }
  }
  function queue() {
    if (!treeOrigin || paintPending) return;
    paintPending = true;
    requestAnimationFrame(()=>{ paintPending = false; paintTree(); });
  }
  window.addEventListener('scroll',queue,{passive:true,capture:true});
  window.addEventListener('resize',queue);
  window.visualViewport?.addEventListener('resize',queue);
  return Object.freeze({
    open(trigger,figure) {
      treeOrigin = trigger;
      $('word-tree').replaceChildren(figure.cloneNode(true));
      treeOverlay.hidden = false;
      paintTree();
      clearTimeout(growthTimer);
      treeOverlay.classList.remove('growing');
      void treeOverlay.offsetWidth;
      treeOverlay.classList.add('growing');
      growthTimer = setTimeout(()=>treeOverlay.classList.remove('growing'),550);
    },
    close() {
      treeOrigin = undefined;
      treeOverlay.hidden = true;
    }
  });
}});
