// Manager's editor. The server checks the phone and PIN on every save.
{
const POS_FIELDS=[['job','מה התפקיד'],['talk','מה לצעוק (שורה לכל קריאה)'],['err','טעות נפוצה'],['drill','תרגיל לאימון']];
const TABS={match:'המשחק הבא',names:'שחקנים',roles:'תפקידים',sys:'השיטה והיריב'};
const dlg=$('ed'),body=$('edb'),msg=$('edm');
let auth=null,members=[],draft={},rev='',tab='match',ef='3-5-2',er='lib',eph='a',dirty=false;
const clone=o=>JSON.parse(JSON.stringify(o||{}));
const get=p=>p.split('/').reduce((o,k)=>o?.[k],draft);
function set(p,v){const k=p.split('/'),l=k.pop();let o=draft;for(const x of k)o=o[x]??={};if(v===undefined)delete o[l];else o[l]=v;dirty=true}
const opt=(list,v)=>list.map(([k,t])=>`<option value="${esc(k)}"${k===v?' selected':''}>${esc(t)}</option>`).join('');
let n=0;
const field=(label,path,base='',kind='area',extra='')=>{const id='e'+(++n),v=get(path)??base;return `<label for="${id}">${esc(label)}</label>`+(kind==='area'?`<textarea id="${id}" data-p="${path}" data-b="${esc(base)}">${esc(v)}</textarea>`:`<input id="${id}" type="${kind}" data-p="${path}" data-b="${esc(base)}" value="${esc(v)}" ${extra}>`)};
const forms=v=>opt(Object.keys(F).map(k=>[k,k]),v);
const note=(t,bad)=>{msg.textContent=t;msg.className=bad?'bad':''};
async function call(b){
  const r=await fetch('/api/tactics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({adminPhone:auth.phone,adminPin:auth.pin,...b})});
  const j=await r.json().catch(()=>({}));if(!r.ok||!j.success)throw Error(j.message||'השרת לא זמין כרגע');return j}
function login(){
  let phone='';try{phone=JSON.parse(localStorage.getItem('teamSyncMember'))?.phone||''}catch{}
  $('edt').hidden=true;$('eds').hidden=true;
  body.innerHTML=`<p>העריכה פתוחה למנהל הקבוצה, עם אותם פרטי כניסה של האתר.</p><form id="elf"><label for="eph">טלפון</label><input id="eph" type="tel" autocomplete="username" required value="${esc(phone)}"><label for="epn">קוד אישי</label><input id="epn" type="password" inputmode="numeric" autocomplete="current-password" maxlength="6" required><button class="main">כניסה לעריכה</button></form>`;
  $('elf').onsubmit=async e=>{e.preventDefault();auth={phone:$('eph').value,pin:$('epn').value};note('בודק פרטים');
    try{const j=await call({action:'auth'});members=j.members;draft=clone(j.data);rev=j.rev;dirty=false;note('');$('edt').hidden=false;$('eds').hidden=false;show()}catch(x){auth=null;note(x.message,1)}}}
function show(){
  $('edt').innerHTML=Object.entries(TABS).map(([k,t])=>`<button data-k="${k}" aria-pressed="${k===tab}">${t}</button>`).join('');
  const dl=`<datalist id="mem">${members.map(m=>`<option value="${esc(m)}">`).join('')}</datalist>`,person='list="mem" maxlength="24" autocomplete="off"';
  if(tab==='match'){const mf=get('match/f')||'3-5-2';
    body.innerHTML=dl+`<label class="ck"><input type="checkbox" id="mon"${get('match/on')?' checked':''}> להציג את המשחק הבא בלוח</label><div class="two">${['היריבה|match/opp|text','תאריך|match/date|date','שעה|match/time|time'].map(s=>{const[a,b,c]=s.split('|');return `<div>${field(a,b,'',c)}</div>`}).join('')}<div><label for="mf">מערך</label><select id="mf">${forms(mf)}</select></div></div><h3>ההרכב</h3><button id="fill">מילוי מהשחקנים הקבועים</button><div class="two">${F[mf].p.map(p=>`<div>${field(p[3]+' '+title(p),'match/p/'+p[0],'','text',person)}</div>`).join('')}</div>${field('ספסל','match/bench')}${field('דגשים למשחק','match/note')}<p class="hint">אחרי תאריך המשחק הוא יורד מהלוח לבד.</p>`;
    $('mon').onchange=e=>{set('match/on',e.target.checked);if(!get('match/f'))set('match/f',mf)};
    $('mf').onchange=e=>{set('match/f',e.target.value);show()};
    $('fill').onclick=()=>{for(const p of F[mf].p){const v=get('names/'+mf+':'+p[0]+'/n');if(v)set('match/p/'+p[0],v)}if(!get('match/f'))set('match/f',mf);show()}}
  if(tab==='names'){
    body.innerHTML=dl+`<label for="ef">מערך</label><select id="ef">${forms(ef)}</select>${F[ef].p.map(p=>`<fieldset><legend>${p[3]} ${esc(title(p))}</legend>${field('שם השחקן','names/'+ef+':'+p[0]+'/n','','text',person)}${field('הוראות אישיות','names/'+ef+':'+p[0]+'/t')}</fieldset>`).join('')}<p class="hint">השמות וההוראות גלויים לכל מי שיש לו את הקישור.</p>`;
    $('ef').onchange=e=>{ef=e.target.value;show()}}
  if(tab==='roles'){const b=BASE.R[er],P='roles/'+er+'/',nm=k=>BASE.R[k].n.replace(' {s}',{ocb:' צד, בשלישייה',cb:', בזוג',s2:', בזוג'}[k]||'');
    body.innerHTML=`<label for="er">תפקיד</label><select id="er">${opt(Object.keys(BASE.R).map(k=>[k,nm(k)]),er)}</select><p class="hint">הטקסט משותף לצד ימין ולצד שמאל: {s} מתחלף לצד של השחקן, ו-{o} לצד השני.</p>${POS_FIELDS.map(([k,t])=>field(t,P+k,k==='drill'?BASE.D[er]:k==='talk'?b.talk.split('", "').join('\n').replaceAll('"',''):b[k])).join('')}<div id="ephs" class="seg">${Object.entries(PH).map(([k,t])=>`<button data-k="${k}" aria-pressed="${k===eph}">${t}</button>`).join('')}</div>${field('השטח שלך',P+eph+'/c',b[eph].c)}${b[eph].m.map((v,i)=>{const[t,y]=BASE.W[er][eph][i].split('|'),q=P+eph+'/m'+i+'/';return `<fieldset><legend>תנועה ${i+1}</legend>${field('כותרת',q+'t',t,'text','maxlength="40"')}${field('איך',q+'h',v[2])}${field('למה',q+'y',y)}</fieldset>`}).join('')}<button id="rst">חזרה לטקסט המקורי של התפקיד</button>`;
    $('er').onchange=e=>{er=e.target.value;show()};$('ephs').onclick=e=>{const k=e.target.dataset.k;if(k){eph=k;show()}};
    $('rst').onclick=()=>{set('roles/'+er,undefined);show();note('הטקסט המקורי חזר. צריך לשמור')}}
  if(tab==='sys'){const S='sys/'+ef+'/';
    body.innerHTML=`<label for="eo">המערך של היריב</label><select id="eo">${forms(get('opp')||'4-4-2')}</select><h3>הסבר על השיטה</h3><label for="ef">מערך</label><select id="ef">${forms(ef)}</select>${field('איך אנחנו משחקים',S+'txt')}${Object.values(PH).map((t,i)=>field(t,S+'s'+i,BASE.SH[ef][i])).join('')}${['החוזק','הסיכון','למי מתאים'].map((t,i)=>field(t,S+'i'+i,BASE.F[ef][i])).join('')}`;
    $('eo').onchange=e=>set('opp',e.target.value);$('ef').onchange=e=>{ef=e.target.value;show()}}
}
body.addEventListener('input',e=>{const p=e.target.dataset.p;if(!p)return;const v=e.target.value;set(p,v===e.target.dataset.b?undefined:v);note('יש שינויים שלא נשמרו')});
$('edt').onclick=e=>{const k=e.target.dataset.k;if(k){tab=k;show();body.scrollTop=0}};
$('eds').onclick=async()=>{const b=$('eds');b.disabled=true;note('שומר');
  try{const j=await call({action:'save',rev,data:draft});rev=j.rev;draft=clone(j.data);dirty=false;applyConfig(clone(j.data));note('נשמר. השחקנים יראו את זה בכניסה הבאה')}catch(x){note(x.message,1)}b.disabled=false};
let warned=false;
const close=()=>{if(dirty&&!warned){warned=true;note('יש שינויים שלא נשמרו. לחיצה נוספת על סגירה תבטל אותם',1);return}warned=false;auth=null;draft={};dirty=false;note('');dlg.close()};
$('edx').onclick=close;dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
$('edit').onclick=()=>{warned=false;note('');login();dlg.showModal()};
}
