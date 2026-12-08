/* Filtro visual, não análise morfológica. Nenhuma rede ou persistência. */
(() => {
 'use strict';
 const select=document.getElementById('gm-verb-group');
 if(!select)return;
 const label=select.closest('label');label.hidden=false;
 const table=document.querySelector('.gm-verb-profile');
 const status=document.createElement('p');status.className='gm-note';status.setAttribute('role','status');label.after(status);
 function update(){
  let visible=0;
  for(const row of table.querySelectorAll('[data-gm-group]')){
   row.hidden=select.value!=='all'&&row.dataset.gmGroup!==select.value;
   if(!row.hidden)visible++;
  }
  status.textContent=`${visible} inventários visíveis. O filtro não recalcula nem altera os totais; não é ranking de todos os verbos bíblicos.`;
 }
 select.addEventListener('change',update);update();
})();
