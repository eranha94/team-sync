// Phone behaviour shared by all pages. The condition matches app.css.
const NCApp=matchMedia('(max-width:700px),(max-height:500px)');
{const I={board:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 12h16"/><circle cx="12" cy="12" r="2.6"/>',play:'<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5.5 3.5L10 15.5z"/>',keys:'<path d="M7.5 7h9a5 5 0 0 1 4.9 6l-.7 3.4a2.3 2.3 0 0 1-4 1L14.6 15H9.4l-2.1 2.4a2.3 2.3 0 0 1-4-1L2.6 13a5 5 0 0 1 4.9-6z"/><path d="M8 9.7v3M6.5 11.2h3M15.5 11.2h.01M17.5 11.2h.01"/>',builds:'<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20.5v-1a6 6 0 0 1 6-6h1M17 13.5v7M13.8 16.7L17 13.5l3.2 3.2"/>',more:'<path d="M4 7h16M4 12h16M4 17h16"/>'};
const here=location.pathname.replace(/\.html$/,'').replace(/^\/index$/,'/');
document.body.insertAdjacentHTML('beforeend','<div id="shade"></div><nav id="tabs2" aria-label="ניווט ראשי">'+[['/','board','לוח'],['/play','play','מצבי משחק'],['/builds','builds','בילדים'],['/guide','keys','מקשים'],['/#more','more','עוד']].map(([u,i,t])=>`<a href="${u}" data-i="${i}"${u===here?' aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${I[i]}</svg>${t}</a>`).join('')+'</nav>')}
// Bottom sheets. The phone's Back button closes an open sheet instead of leaving the page.
const Sheet={
  open(name){const b=document.body;if(!NCApp.matches)return;const had=b.dataset.sheet;b.dataset.sheet=name;const el=this.el();el.scrollTop=0;el.style.transform='';if(!had)history.pushState({sheet:1},'');el.querySelector('.xs button')?.focus({preventScroll:true})},
  el(){return{role:'panel',forms:'fsheet',more:'more'}[document.body.dataset.sheet]&&document.getElementById({role:'panel',forms:'fsheet',more:'more'}[document.body.dataset.sheet])},
  close(){if(document.body.dataset.sheet)history.back()},
  gone(){delete document.body.dataset.sheet}};
addEventListener('popstate',()=>{if(document.body.dataset.sheet){Sheet.gone();window.onSheetClosed?.()}});
document.addEventListener('click',e=>{if(e.target.id==='shade'||e.target.closest('.xs button'))Sheet.close()});
addEventListener('keydown',e=>{if(e.key==='Escape')Sheet.close()});
// Pull a sheet down to close it
{let y0=null,el=null,d=0;
addEventListener('touchstart',e=>{const s=e.target.closest('.sheet');if(s&&document.body.dataset.sheet&&(s.scrollTop<=0||e.target.closest('.xs'))){el=s;y0=e.touches[0].clientY;d=0}},{passive:true});
addEventListener('touchmove',e=>{if(!el)return;d=e.touches[0].clientY-y0;if(d<0&&!e.target.closest('.xs')){el.style.transform='';el=null;return}el.style.transform=`translateY(${Math.max(0,d)}px)`},{passive:true});
addEventListener('touchend',()=>{if(!el)return;if(d>90)Sheet.close();else el.style.transform='';el=null},{passive:true})}
NCApp.addEventListener('change',()=>{if(!NCApp.matches&&document.body.dataset.sheet)Sheet.close()});
