'use strict';
// The SVG is decorative. Paths and qualifications are read from the editorial figure.
window.LatineLegeTrees = Object.freeze({create(overlay, lowerPanel) {
  const $ = id => overlay.querySelector('#'+id);
  const svg = $('tree-paint'), tree = $('word-tree'), actions = $('tree-actions');
  const stage = document.createElement('div'), detail = document.createElement('div');
  stage.className = 'tree-stage';
  detail.className = 'tree-detail';
  detail.setAttribute('role','status');
  overlay.prepend(stage);
  stage.append(svg,tree);
  stage.after(detail);
  let origin, leaves, lemma, selected, layoutWidth, growthTimer;
  const clamp = (n,min,max) => Math.max(min,Math.min(n,max));
  const px = (el,name,n) => el.style.setProperty('--'+name,n+'px');
  function draw(tag,kind,attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg',tag);
    el.setAttribute('class',kind);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
    svg.append(el);
    return el;
  }
  function path(kind,d,size,ids) {
    const p = draw('path',kind,{d,'stroke-width':size});
    if (ids) {
      p.setAttribute('pathLength','1');
      p.dataset.tips = ids.join(' ');
    }
  }
  function highlight() {
    for (const el of svg.querySelectorAll('[data-tips]')) {
      el.classList.toggle('traced',el.dataset.tips.split(' ').includes(String(selected)));
    }
  }
  function choose(index) {
    selected = index === selected ? -1 : index;
    leaves.forEach(({button},i)=>button.setAttribute('aria-pressed',String(i===selected)));
    const leaf = leaves[selected];
    const title = document.createElement('strong'), line = document.createElement('span');
    const focus = tree.querySelector('.etym-focus');
    title.textContent = leaf ? leaf.route : focus ? focus.querySelector('strong').textContent : lemma;
    line.textContent = leaf ? leaf.relation : focus ? focus.querySelector('span').textContent : leaves.length ? 'Escolha uma folha para seguir o ramo.' : '';
    detail.replaceChildren(title,line);
    highlight();
  }
  function prepare(li,i) {
    const button = document.createElement('button'), term = li.querySelector('strong');
    const relation = li.querySelector('span').textContent;
    const steps = li.dataset.path ? li.dataset.path.split('|') : [];
    button.type = 'button';
    button.className = 'tree-leaf';
    button.setAttribute('aria-label',[term.textContent,relation,...steps].join(' · '));
    const language = document.createElement('span');
    language.textContent = term.lang.toUpperCase();
    button.append(term,language);
    li.replaceChildren(button);
    button.onclick = ()=>choose(i);
    const headword = lemma.split(' · ')[0];
    const route = steps.length ? [headword,...steps,term.textContent].join(' → ') : `${headword} · ${term.textContent}`;
    return {li,button,route,relation,steps};
  }
  // Adjacent tips alternate heights on small screens. Only identical path prefixes fork together.
  function canopy(width) {
    const n = leaves.length;
    const stagger = n>1 && width/n < 104;
    const lane = width/Math.max(1,n);
    const size = Math.min(154,stagger ? (width-8-4*Math.floor(n/2))*2/(n+1) : lane-8);
    const edge = Math.max(lane/2,size/2+4);
    const branches = new Map();
    let bottom = 0, depth = 0;
    leaves.forEach((leaf,i)=>{
      leaf.x = n===1 ? width/2 : edge+(width-2*edge)*i/(n-1);
      px(leaf.li,'leaf-x',leaf.x); px(leaf.li,'leaf-width',size);
      leaf.parent = '';
      leaf.steps.forEach(name=>{
        const id = leaf.parent+'|'+name;
        if (!branches.has(id)) branches.set(id,{name,parent:leaf.parent,tips:[]});
        branches.get(id).tips.push(i);
        leaf.parent = id;
      });
    });
    // A long term can wrap on narrow screens. Measure after setting all widths.
    const heights = leaves.map(leaf=>leaf.li.offsetHeight);
    const offset = stagger ? Math.max(...heights.filter((_,i)=>i%2===0))+8 : 9;
    leaves.forEach((leaf,i)=>{
      leaf.y = 10+(i%2)*offset;
      px(leaf.li,'leaf-y',leaf.y);
      leaf.end = leaf.y+heights[i]-3;
      bottom = Math.max(bottom,leaf.end);
    });
    // Long historical labels can occupy the same level (e.g. terra and terrestris).
    const labels = new Map();
    for (const node of branches.values()) {
      node.x = node.tips.reduce((sum,i)=>sum+leaves[i].x,0)/node.tips.length;
      const probe = draw('text','tree-intermediary',{});
      probe.textContent = node.name;
      const half = probe.getComputedTextLength()/2+5;
      probe.remove();
      node.labelX = clamp(node.x,half,width-half);
      node.row = (branches.get(node.parent)?.row ?? -1)+1;
      while ((labels.get(node.row) ?? 0) > node.labelX-half) node.row++;
      labels.set(node.row,node.labelX+half);
      depth = Math.max(depth,node.row+1);
    }
    const rowHeight = width<360 ? 25 : 28;
    const height = n ? bottom+66+depth*rowHeight : 66;
    px(tree,'crown-height',height);
    return {height,branches,rowHeight};
  }
  function paint(width,x,base,crown) {
    svg.replaceChildren();
    const joint = {x:(x+width/2)/2,y:crown.height-24};
    const stem = crown.height+19;
    path('bark',`M${x-22} ${base+3} Q${x-5} ${base-8} ${x-7} ${stem} Q${x-9} ${stem-24} ${joint.x-3} ${joint.y} Q${x+7} ${stem-18} ${x+7} ${stem} Q${x+6} ${base-7} ${x+24} ${base+4} Q${x} ${base-4} ${x-22} ${base+3}Z`,0);
    function twig(a,b,size,tips) {
      const mid = (a.y+b.y)/2;
      path('limb',`M${a.x} ${a.y} C${a.x} ${mid-5} ${b.x} ${mid+6} ${b.x} ${b.y}`,size,tips);
    }
    const {branches} = crown;
    if (leaves.length) twig({x,y:stem-12},joint,5,leaves.map((_,i)=>i));
    for (const node of branches.values()) {
      node.y = joint.y-32-node.row*crown.rowHeight;
      twig(branches.get(node.parent)||joint,node,3.4,node.tips);
    }
    leaves.forEach((leaf,i)=>{
      const from = branches.get(leaf.parent)||joint;
      // An upright tip keeps a tall branch between, rather than behind, the lower leaves.
      const neck = Math.min(from.y-6,leaf.end+(from.y-leaf.end)*.58);
      path('limb',`M${from.x} ${from.y} C${from.x} ${neck} ${leaf.x} ${neck+12} ${leaf.x} ${leaf.end+10} L${leaf.x} ${leaf.end}`,2.5,[i]);
      const dir = leaf.x<width/2 ? -1 : 1;
      path('foliage',`M${leaf.x} ${leaf.end+14} q${dir*3} -11 ${dir*16} -10 q${-dir*4} 11 ${-dir*16} 10`,0);
    });
    for (const node of branches.values()) {
      const label = draw('text','tree-intermediary',{y:node.y+4});
      label.textContent = node.name;
      label.dataset.tips = node.tips.join(' ');
      label.setAttribute('x',node.labelX);
    }
    const roots = [...tree.querySelectorAll('.etym-roots li')];
    const sideBranch = tree.querySelector('.etym-side');
    const midpoint = el=>el.getBoundingClientRect().left+el.offsetWidth/2-tree.getBoundingClientRect().left;
    if (sideBranch) {
      // The parallel form joins the reconstructed root, not the Latin trunk.
      const root = midpoint(roots[0]), side = midpoint(sideBranch);
      path('root conjecture cognate',`M${root} ${base+28} Q${(root+side)/2} ${base-2} ${side} ${base+28}`,2.4);
    }
    roots.forEach(el=>{
      const end = midpoint(el);
      const uncertain = el.matches('.root-reconstructed,.root-hypothesis');
      path(uncertain?'root conjecture':'root',`M${x} ${base-3} C${x} ${base+13} ${end} ${base+7} ${end} ${base+28}`,3);
    });
    if (roots.length) for (const side of [-1,1]) {
      const end = clamp(x+side*65,6,width-6);
      path('root hair',`M${x+side*6} ${base} Q${x+side*14} ${base+9} ${end} ${base+19} M${x+side*16} ${base+8} l${side*7} 10`,1.6);
    }
    highlight();
  }
  function place() {
    if (!origin) return;
    const r = origin.getBoundingClientRect();
    const viewport = document.documentElement.clientWidth;
    const column = origin.closest('.chapter-column')?.getBoundingClientRect();
    const width = Math.min(720,viewport-12,column ? column.width+20 : Infinity);
    const center = r.left+r.width/2;
    const left = clamp(center-width/2,Math.max(6,(column?.left||0)-10),Math.min(viewport-6,(column?.right||viewport)+10)-width);
    const x = center-left;
    const fixed = lowerPanel && getComputedStyle(lowerPanel).position==='fixed' && lowerPanel.getClientRects().length;
    const limit = fixed ? Math.min(innerHeight,lowerPanel.getBoundingClientRect().top) : innerHeight;
    const tabs = document.getElementById('main-tabs')?.getBoundingClientRect();
    const start = tabs && tabs.top<=1 ? tabs.bottom : 0;
    layoutWidth = viewport;
    px(overlay,'tree-width',width); px(overlay,'tree-left',left+window.scrollX);
    px(tree,'stem-x',clamp(x,Math.min(100,width/2),width-100));
    const line = column ? r : origin.parentElement.getBoundingClientRect();
    const crown = canopy(width);
    const base = crown.height+line.height;
    px(tree,'tree-roots',base+28);
    px(tree,'tree-height',base+28+tree.querySelector('.etym-roots').offsetHeight);
    paint(width,x,base,crown);
    const top = line.top-crown.height;
    const above = r.top-start > limit-r.bottom;
    const room = Math.max(0,above ? r.top-start : limit-r.bottom);
    overlay.classList.toggle('short-tree',Boolean(column && room<250));
    const total = tree.offsetHeight+detail.offsetHeight+actions.offsetHeight;
    // At a viewport edge use the larger free side, never scroll the reader to fit the drawing.
    const dock = column && (top<start || top+total>limit);
    // In the research reader the entire verse stays exposed for comparison.
    actions.classList.toggle('above-verse',!column && top+total>limit);
    px(actions,'action-top',Math.max(0,start-top,crown.height-actions.offsetHeight));
    overlay.classList.toggle('docked',Boolean(dock));
    if (!dock) stage.scrollTop = 0;
    // Use document coordinates once. The browser scrolls the word and tree together.
    // Translate by the actual height so a longer selected route still ends above the word.
    overlay.classList.toggle('dock-above',Boolean(dock && above));
    px(overlay,'tree-top',window.scrollY+(dock ? (above ? r.top : r.bottom) : top));
    px(overlay,'tree-room',room);
  }
  // The reader's overlay lives after the entire chapter, not next to the trigger in tab order.
  document.addEventListener('keydown',event=>{
    if (!origin || event.key!=='Tab' || event.defaultPrevented || !lowerPanel) return;
    const first = leaves[0]?.button || $('tree-close');
    if (event.target===origin && !event.shiftKey) {
      event.preventDefault(); first.focus();
    } else if (event.target===first && event.shiftKey) {
      event.preventDefault(); origin.focus({preventScroll:true});
    } else if (event.target===$('tree-help') && !event.shiftKey) {
      origin.focus({preventScroll:true});
    }
  });
  // Mobile browser bars resize the viewport vertically during a swipe, without reflowing Latin.
  window.addEventListener('resize',()=>{
    if (origin && document.documentElement.clientWidth!==layoutWidth) place();
  });
  return Object.freeze({
    open(trigger,figure) {
      origin = trigger;
      tree.replaceChildren(figure.cloneNode(true));
      lemma = tree.querySelector('.etym-trunk p').textContent;
      leaves = [...tree.querySelectorAll('.etym-canopy li')].map(prepare);
      detail.classList.toggle('long-route',leaves.some(leaf=>leaf.route.length>30));
      tree.querySelector('.etym-trunk').dataset.surface = origin.textContent;
      overlay.hidden = false;
      stage.scrollTop = 0;
      choose(-1);
      place();
      clearTimeout(growthTimer);
      overlay.classList.remove('growing');
      void overlay.offsetWidth;
      overlay.classList.add('growing');
      growthTimer = setTimeout(()=>overlay.classList.remove('growing'),550);
    },
    close() {
      origin = undefined;
      overlay.hidden = true;
    }
  });
}});
