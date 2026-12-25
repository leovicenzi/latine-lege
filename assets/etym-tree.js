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
  let origin, leaves, stems, lemma, selected, layoutWidth, growthTimer;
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
  function detailFocus() {
    if (detail.scrollHeight>detail.clientHeight) detail.tabIndex = 0;
    else detail.removeAttribute('tabindex');
  }
  function choose(index) {
    selected = index === selected ? -1 : index;
    const leaf = leaves[selected];
    leaves.forEach(({button,link},i)=>{
      button.setAttribute('aria-pressed',String(i===selected));
      button.classList.toggle('through',button===leaf?.base);
      link?.classList.toggle('traced',i===selected);
    });
    describe(detail,leaf);
    detail.scrollTop = 0;
    if (index>=0) detailFocus();
    highlight();
  }
  function describe(container,leaf) {
    const title = document.createElement('strong'), line = document.createElement('span');
    const focus = tree.querySelector('.etym-focus');
    title.textContent = leaf ? leaf.route : focus ? focus.querySelector('strong').textContent : lemma;
    line.textContent = leaf ? leaf.relation : focus ? focus.querySelector('span').textContent : leaves.length ? 'Escolha uma folha para seguir o ramo.' : '';
    container.replaceChildren(title,line);
  }
  // A selected route can wrap more than the initial reading. Measure once at placement,
  // without changing the live status or moving the tree when a leaf is selected.
  function tallestDetail() {
    const probes = [null,...leaves].map(leaf=>{
      const probe = document.createElement('div');
      probe.className = detail.className;
      probe.style.cssText = 'position:absolute;inset:0 0 auto;visibility:hidden;pointer-events:none';
      describe(probe,leaf);
      return probe;
    });
    overlay.append(...probes);
    const height = Math.max(...probes.map(el=>el.offsetHeight));
    probes.forEach(el=>el.remove());
    return height;
  }
  function prepare(li) {
    const steps = li.dataset.path ? li.dataset.path.split('|') : [];
    const next = li.querySelector('.etym-next'), link = next?.querySelector('.etym-link');
    const result = next?.querySelector('strong');
    const tips = [], headword = lemma.split(' · ')[0];
    function tip(node,base) {
      const button = document.createElement('button'), term = node.querySelector('strong');
      const name = term.textContent, code = term.lang.toUpperCase();
      let relation = node.querySelector('span').textContent;
      let route = steps.length ? [headword,...steps,name].join(' → ') : `${headword} · ${name}`;
      // Keep the base first on the path, but put a prefix before it in the explanation.
      const prefix = link?.hasAttribute('data-prefix');
      const addition = link?.textContent.replace(/^\+ /,'');
      if (base) {
        const loan = code!==base.code;
        const from = loan ? `${base.name} (${base.code})` : base.name;
        route = [headword,...steps,from,loan ? `${name} (${code})` : name].join(' → ');
        const formation = prefix ? `${addition} + ${from}` : `${from} + ${addition}`;
        relation = (loan ? `Empréstimo de ${from}` : formation)+' · '+relation;
      } else if (result?.lang===term.lang) {
        relation += `. Com ${prefix ? 'o prefixo ' : ''}${addition}, forma ${result.textContent}.`;
      }
      const i = leaves.length;
      button.type = 'button';
      button.className = 'tree-leaf';
      button.setAttribute('aria-label',[name,relation,...steps].join(' · '));
      const badge = document.createElement('span');
      badge.textContent = code;
      button.append(term,badge);
      button.onclick = ()=>choose(i);
      tips.push(i);
      leaves.push({button,route,relation,base:base?.button,link:base && link});
      return {button,name,code};
    }
    const base = tip(li);
    if (next) {
      const child = tip(next,base);
      li.classList.add('tree-pair');
      li.replaceChildren(base.button,link,child.button);
    } else li.replaceChildren(base.button);
    return {li,steps,tips,paired:!!next};
  }
  // Adjacent tips alternate heights on small screens. Only identical path prefixes fork together.
  function canopy(width) {
    const n = stems.length;
    const stagger = n>1 && width/n < 104;
    // A pair occupies both rows. Only adjacent single leaves may overlap horizontally.
    let slots = 0;
    stems.forEach((leaf,i)=>{
      const overlap = stagger && i>0 && !leaf.paired && !stems[i-1].paired;
      leaf.low = overlap && !stems[i-1].low;
      slots += overlap ? 1 : 2;
      leaf.slot = slots-1;
    });
    const half = width/Math.max(1,slots);
    const size = Math.min(154,half*2-8);
    const branches = new Map();
    let bottom = 0, depth = 0;
    stems.forEach(leaf=>{
      leaf.x = half*leaf.slot;
      px(leaf.li,'leaf-x',leaf.x); px(leaf.li,'leaf-width',size);
      leaf.parent = '';
      leaf.steps.forEach(name=>{
        const id = leaf.parent+'|'+name;
        if (!branches.has(id)) branches.set(id,{name,parent:leaf.parent,tips:[],stems:[]});
        const node = branches.get(id);
        node.tips.push(...leaf.tips);
        node.stems.push(leaf);
        leaf.parent = id;
      });
    });
    // A long term can wrap on narrow screens. Measure after setting all widths.
    const heights = stems.map(leaf=>leaf.li.offsetHeight);
    const offset = Math.max(0,...heights.filter((_,i)=>!stems[i].low && !stems[i].paired))+8;
    stems.forEach((leaf,i)=>{
      leaf.y = 10+(stagger ? (leaf.low ? offset : 0) : (i%2)*9);
      px(leaf.li,'leaf-y',leaf.y);
      leaf.end = leaf.y+heights[i]-3;
      bottom = Math.max(bottom,leaf.end);
    });
    // Long historical labels can occupy the same level (e.g. terra and terrestris).
    const labels = new Map();
    for (const node of branches.values()) {
      node.x = node.stems.reduce((sum,leaf)=>sum+leaf.x,0)/node.stems.length;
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
    stems.forEach(leaf=>{
      const from = branches.get(leaf.parent)||joint;
      // An upright tip keeps a tall branch between, rather than behind, the lower leaves.
      // Turn a direct branch out below the first fork, not through its label.
      const bend = from===joint && branches.size ? Math.max(leaf.end+10,joint.y-36) : leaf.end+10;
      const neck = Math.min(from.y-6,bend+(from.y-bend)*.56);
      path('limb',`M${from.x} ${from.y} C${from.x} ${neck} ${leaf.x} ${neck+10} ${leaf.x} ${bend} L${leaf.x} ${leaf.end}`,2.5,leaf.tips);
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
    const description = column && fixed && top>=start ? tallestDetail() : detail.offsetHeight;
    const total = tree.offsetHeight+description+actions.offsetHeight;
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
    detailFocus();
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
      leaves = [];
      stems = [...tree.querySelectorAll('.etym-canopy li')].map(prepare);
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
