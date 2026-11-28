const field=document.querySelector('#topic'),count=document.querySelector('#result-count'),papers=[...document.querySelectorAll('.paper')];
const order=document.querySelector('#paper-order'), grid=document.querySelector('.paper-grid');
document.querySelector('#topic-label').hidden=false;
document.querySelector('#order-label').hidden=false;
function filter(){let n=0;for(const p of papers){p.hidden=Boolean(field.value)&&p.dataset.topic!==field.value;if(!p.hidden)n++;}count.textContent=n+(n===1?' paper':' papers');}
function sortPapers(){
 const ranked=order.value==='cited'?[...papers].sort((a,b)=>Number(b.dataset.cited)-Number(a.dataset.cited)):papers;
 if(ranked.some((p,i)=>grid.children[i]!==p))grid.append(...ranked);
}
order.addEventListener('change',sortPapers);
document.addEventListener('citation-counts-updated',sortPapers);
field.addEventListener('change',filter);filter();
const modal=document.querySelector('#plate-dialog');
if(typeof modal.showModal==='function'){
 const photo=document.querySelector('#plate-img');let opener;
 document.querySelectorAll('.tile').forEach(a=>a.addEventListener('click',e=>{
  if(e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  e.preventDefault();opener=a;
  const source=a.querySelector('img');
  document.querySelector('#plate-title').textContent=a.closest('.paper').querySelector('h3').textContent;
  document.querySelector('#plate-legend').textContent=source.alt;
  photo.src=source.src;modal.showModal();
 }));
 document.querySelector('#close-plate').addEventListener('click',()=>modal.close());
 modal.addEventListener('close',()=>{if(opener)opener.focus()});
}
