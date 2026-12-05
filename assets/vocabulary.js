'use strict';
(() => {
  // Camada comum de dados, sem rede ou persistência. IDs são sempre por primeira aparição.
  const cache = new WeakMap();
  const names = Object.freeze({exact:'1 · Grafias exatas', lowercase:'2 · Grafias sem distinção de caixa', group:'3 · Agrupamentos lexicais provisórios'});
  function store(data) { if (!cache.has(data)) cache.set(data, {rows:{}, analysis:{}}); return cache.get(data); }
  function rows(data, kind) {
    if (!Object.hasOwn(names, kind)) throw new Error('Índice desconhecido.');
    const saved = store(data).rows;
    if (!saved[kind]) {
      if (kind === 'exact') saved[kind] = data.forms.map(([label,gid,positions],i) => ({id:i+1,label,gid,positions,forms:[i+1],status:data.groups[gid-1].status}));
      else if (kind === 'group') saved[kind] = data.groups.map((group,i) => ({...group,id:i+1}));
      else saved[kind] = data.lowercase_groups.map((group,i) => ({...group,id:i+1,status:'case',positions:group.forms.length===1 ? data.forms[group.forms[0]-1][2] : group.forms.flatMap(fid=>data.forms[fid-1][2]).sort((a,b)=>a-b)}));
    }
    return saved[kind];
  }
  function analysis(data, kind) {
    const saved = store(data).analysis;
    if (!saved[kind]) {
      const sorted = [...rows(data,kind)].sort((a,b)=>b.positions.length-a.positions.length || a.id-b.id);
      const counts = sorted.map(row=>row.positions.length), total = counts.reduce((a,b)=>a+b,0), types = counts.length;
      const distribution = new Map();
      for (const count of counts) distribution.set(count,(distribution.get(count)||0)+1);
      const tiers = [...distribution].map(([frequency,types],i)=>({rank:i+1,frequency,types,tokens:frequency*types}));
      const ranks = new Map(tiers.map(tier=>[tier.frequency,tier.rank]));
      let current = counts, low = 1;
      const classes = [], steps = [];
      while (current.length) {
        const sum = current.reduce((a,b)=>a+b,0), size = current.length;
        const head = current.filter(count=>count*size>sum), tail = current.filter(count=>count*size<=sum);
        const accepted = head.length>0 && head.length*2<size;
        steps.push({mean:sum/size,types:size,head:head.length,accepted});
        if (!accepted) { classes.push({low,high:current[0],types:size,tokens:sum}); break; }
        const high = Math.floor(sum/size);
        classes.push({low,high,types:tail.length,tokens:tail.reduce((a,b)=>a+b,0)});
        current = head; low = high+1;
      }
      const coverage = [50,80,90,95,99].map(target=>{
        let tokens=0,types=0,frequency=0;
        for (const tier of tiers) {
          tokens+=tier.tokens; types+=tier.types; frequency=tier.frequency;
          if (tokens*100>=target*total) break;
        }
        return {target,types,tokens,frequency};
      });
      saved[kind] = {sorted,counts,total,types,mean:total/types,tiers,ranks,classes,steps,coverage};
    }
    return saved[kind];
  }
  function reference(data,catalog,position) {
    let left=0,right=data.locations.length;
    while(left<right) { const mid=(left+right)>>>1; if(data.locations[mid][0]<=position) left=mid+1; else right=mid; }
    const [start,bi,chapter,verse,count] = data.locations[left-1] || [];
    if (!start || position>=start+count) throw new Error('Posição fora do corpus.');
    return {href:`#${encodeURIComponent(catalog[bi].id)}/${chapter}/${verse}/${position-start+1}`,label:`${catalog[bi].title} ${chapter},${verse} · palavra ${position-start+1}`};
  }
  function bookCount(data,positions) {
    const saved=store(data);
    if (!saved.bookCounts) { saved.bookCounts=new WeakMap();saved.bookStarts=data.locations.filter((row,i,array)=>i===0||row[1]!==array[i-1][1]).map(row=>row[0]); }
    if (!saved.bookCounts.has(positions)) {
      const lowerBound=value=>{let left=0,right=positions.length;while(left<right){const mid=(left+right)>>>1;if(positions[mid]<value)left=mid+1;else right=mid;}return left;};
      let count=0;
      saved.bookStarts.forEach((start,i)=>{const index=lowerBound(start),end=saved.bookStarts[i+1]||data.summary.tokens+1;if(index<positions.length&&positions[index]<end)count++;});
      saved.bookCounts.set(positions,count);
    }
    return saved.bookCounts.get(positions);
  }
  window.LatineLegeVocabulary = Object.freeze({names,rows,analysis,reference,bookCount});
})();
