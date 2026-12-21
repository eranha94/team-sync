// Manager's editor. The server checks the manager's session on every request.
{
const POS_FIELDS=[['job','מה התפקיד'],['talk','מה לצעוק (שורה לכל קריאה)'],['err','טעות נפוצה'],['drill','תרגיל ב-FC 27']];
const TABS={people:'כניסות',match:'המשחק הבא',names:'שחקנים',roles:'תפקידים',sys:'השיטה והיריב',tips:'טיפים'};
const dlg=$('ed'),body=$('edb'),msg=$('edm');
let people=[],known=[],sent=null,draft={},rev='',tab='people',ef='3-5-2',er='lib',eph='a',dirty=false;
const clone=o=>JSON.parse(JSON.stringify(o||{}));
const get=p=>p.split('/').reduce((o,k)=>o?.[k],draft);
function set(p,v){const k=p.split('/'),l=k.pop();let o=draft;for(const x of k)o=o[x]??={};if(v===undefined)delete o[l];else o[l]=v;dirty=true}
const opt=(list,v)=>list.map(([k,t])=>`<option value="${esc(k)}"${k===v?' selected':''}>${esc(t)}</option>`).join('');
let n=0;
const field=(label,path,base='',kind='area',extra='')=>{const id='e'+(++n),v=get(path)??base;return `<label for="${id}">${esc(label)}</label>`+(kind==='area'?`<textarea id="${id}" data-p="${path}" data-b="${esc(base)}">${esc(v)}</textarea>`:`<input id="${id}" type="${kind}" data-p="${path}" data-b="${esc(base)}" value="${esc(v)}" ${extra}>`)};
const forms=v=>opt(Object.keys(F).map(k=>[k,k]),v);
const note=(t,bad)=>{msg.textContent=t;msg.className=bad?'bad':''};
async function call(url,b){
  const r=await fetch(url,{cache:'no-store',...(b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{})});
  if(r.status===401)location.replace('/login');
  const j=await r.json().catch(()=>({}));if(!r.ok||!j.success)throw Error(j.message||'השרת לא זמין כרגע');return j}
const loadPeople=async()=>{const j=await call('/api/tactics/access');people=j.people.sort((a,b)=>a.name.localeCompare(b.name,'he'));known=j.members.filter(m=>m.name&&m.phone)};
async function open(){
  $('edt').hidden=true;$('eds').hidden=true;body.innerHTML='';sent=null;note('טוען');
  try{const[j]=await Promise.all([call('/api/tactics'),loadPeople()]);draft=clone(j.data);rev=j.rev;dirty=false;note('');$('edt').hidden=false;show()}catch(x){note(x.message,1)}}
async function access(b,done){
  note('רגע');try{const j=await call('/api/tactics/access',b);sent=b.action==='code'?j:null;await loadPeople();show();note(done);body.scrollTop=0;$('sent')?.querySelector('a').focus()}catch(x){note(x.message,1);const e=$('perr');if(e){e.textContent='לא נוצר קוד: '+x.message;e.style.color='var(--hotink)';e.scrollIntoView({block:'center'})}}}
function peopleTab(){
  const free=known.filter(m=>!people.some(p=>p.phone===m.phone));
  const text=sent&&`היי ${sent.name}, הכניסה שלך לאתר של NightmareCamp:\n${location.origin}/login#t${sent.phone}\n\nהקוד החד פעמי שלך: ${sent.code}\nהקוד תקף ל-24 שעות ולכניסה אחת.`;
  body.innerHTML=(sent?`<div id="sent"><p>הקוד של ${esc(sent.name)}</p><strong>${sent.code}</strong><p>נשאר רק לשלוח. ההודעה כבר כתובה:</p><a href="https://wa.me/972${sent.phone.slice(1)}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">פתיחת וואטסאפ ושליחה</a></div>`:'')
  +`<h3>אישור מספר חדש</h3><form id="pf">${free.length?`<label for="pk">בחירה מהשחקנים שהיו באתר</label><select id="pk"><option value="">שחקן חדש</option>${free.map((m,i)=>`<option value="${i}">${esc(m.name)}</option>`).join('')}</select>`:''}<div class="two"><div><label for="pn">שם</label><input id="pn" maxlength="40" required autocomplete="off"></div><div><label for="pp">טלפון</label><input id="pp" type="tel" required autocomplete="off" placeholder="0501234567"></div></div><button class="main" style="width:100%;margin-top:16px">אישור ושליחה בוואטסאפ</button><p id="perr" class="hint" role="alert"></p></form>
  <h3>מי מאושר</h3>${people.length?people.map(p=>`<div class="per"><div><b>${esc(p.name)}</b><span>${p.phone} | ${p.waiting?'מחכה לכניסה':p.lastLogin?'נכנס ב-'+new Date(p.lastLogin).toLocaleDateString('he-IL'):'הקוד לא נוצל'}</span></div><button data-a="code" data-p="${p.phone}">שליחה בוואטסאפ</button><button data-a="remove" data-p="${p.phone}">הסרה</button></div>`).join(''):'<p class="hint">עדיין לא אישרת אף מספר. רק מי שתאשר יוכל להיכנס.</p>'}`;
  if($('pk'))$('pk').onchange=e=>{const m=free[e.target.value];$('pn').value=m?.name||'';$('pp').value=m?.phone||''};
  $('pf').onsubmit=e=>{e.preventDefault();access({action:'code',name:$('pn').value,phone:$('pp').value},'המספר אושר')}}
body.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;
  if(b.dataset.a==='remove'&&!b.dataset.sure){b.dataset.sure=1;b.textContent='בטוח?';return}
  access({action:b.dataset.a,phone:b.dataset.p},b.dataset.a==='remove'?'הכניסה הוסרה':'נוצר קוד חדש')});
function show(){
  $('edt').innerHTML=Object.entries(TABS).map(([k,t])=>`<button data-k="${k}" aria-pressed="${k===tab}">${t}</button>`).join('');
  $('eds').hidden=tab==='people';
  if(tab==='people')return peopleTab();
  const dl=`<datalist id="mem">${[...new Set([...people,...known].map(m=>m.name))].map(m=>`<option value="${esc(m)}">`).join('')}</datalist>`,person='list="mem" maxlength="24" autocomplete="off"';
  if(tab==='match'){const mf=get('match/f')||'3-5-2';
    body.innerHTML=dl+`<label class="ck"><input type="checkbox" id="mon"${get('match/on')?' checked':''}> להציג את המשחק הבא בלוח</label><div class="two">${['היריבה|match/opp|text','תאריך|match/date|date','שעה|match/time|time'].map(s=>{const[a,b,c]=s.split('|');return `<div>${field(a,b,'',c)}</div>`}).join('')}<div><label for="mf">מערך</label><select id="mf">${forms(mf)}</select></div></div><h3>ההרכב</h3><button id="fill">מילוי מהשחקנים הקבועים</button><div class="two">${F[mf].p.map(p=>`<div>${field(p[3]+' '+title(p),'match/p/'+p[0],'','text',person)}</div>`).join('')}</div>${field('ספסל','match/bench')}${field('דגשים למשחק','match/note')}<p class="hint">אחרי תאריך המשחק הוא יורד מהלוח לבד.</p>`;
    $('mon').onchange=e=>{set('match/on',e.target.checked);if(!get('match/f'))set('match/f',mf)};
    $('mf').onchange=e=>{set('match/f',e.target.value);show()};
    $('fill').onclick=()=>{for(const p of F[mf].p){const v=get('names/'+mf+':'+p[0]+'/n');if(v)set('match/p/'+p[0],v)}if(!get('match/f'))set('match/f',mf);show()}}
  if(tab==='names'){
    body.innerHTML=dl+`<label for="ef">מערך</label><select id="ef">${forms(ef)}</select>${F[ef].p.map(p=>`<fieldset><legend>${p[3]} ${esc(title(p))}</legend>${field('שם השחקן','names/'+ef+':'+p[0]+'/n','','text',person)}${field('הוראות אישיות','names/'+ef+':'+p[0]+'/t')}</fieldset>`).join('')}<p class="hint">השמות וההוראות גלויים לכל מי שאישרת לו כניסה.</p>`;
    $('ef').onchange=e=>{ef=e.target.value;show()}}
  if(tab==='roles'){const b=BASE.R[er],P='roles/'+er+'/',nm=k=>BASE.R[k].n.replace(' {s}',{ocb:' צד, בשלישייה',cb:', בזוג',s2:', בזוג'}[k]||'');
    body.innerHTML=`<label for="er">תפקיד</label><select id="er">${opt(Object.keys(BASE.R).map(k=>[k,nm(k)]),er)}</select><p class="hint">הטקסט משותף לצד ימין ולצד שמאל: {s} מתחלף לצד של השחקן, ו-{o} לצד השני.</p>${POS_FIELDS.map(([k,t])=>field(t,P+k,k==='drill'?BASE.D[er]:k==='talk'?b.talk.split('", "').join('\n').replaceAll('"',''):b[k])).join('')}<div id="ephs" class="seg">${Object.entries(PH).map(([k,t])=>`<button data-k="${k}" aria-pressed="${k===eph}">${t}</button>`).join('')}</div>${field('השטח שלך',P+eph+'/c',b[eph].c)}${b[eph].m.map((v,i)=>{const[t,y]=BASE.W[er][eph][i].split('|'),q=P+eph+'/m'+i+'/';return `<fieldset><legend>תנועה ${i+1}</legend>${field('כותרת',q+'t',t,'text','maxlength="40"')}${field('איך',q+'h',v[2])}${field('למה',q+'y',y)}</fieldset>`}).join('')}<button id="rst">חזרה לטקסט המקורי של התפקיד</button>`;
    $('er').onchange=e=>{er=e.target.value;show()};$('ephs').onclick=e=>{const k=e.target.dataset.k;if(k){eph=k;show()}};
    $('rst').onclick=()=>{set('roles/'+er,undefined);show();note('הטקסט המקורי חזר. צריך לשמור')}}
  if(tab==='tips')body.innerHTML='<p class="hint">הטיפים שלך יופיעו במדריך, מעל הטיפים הכלליים.</p>'+GUIDE.map(g=>field(g.t,'tips/'+g.id)).join('');
  if(tab==='sys'){const S='sys/'+ef+'/';
    body.innerHTML=`<label for="eo">המערך של היריב</label><select id="eo">${forms(get('opp')||'4-4-2')}</select><h3>הסבר על השיטה</h3><label for="ef">מערך</label><select id="ef">${forms(ef)}</select>${field('איך אנחנו משחקים',S+'txt')}${Object.values(PH).map((t,i)=>field(t,S+'s'+i,BASE.SH[ef][i])).join('')}${['החוזק','הסיכון','למי מתאים'].map((t,i)=>field(t,S+'i'+i,BASE.F[ef][i])).join('')}`;
    $('eo').onchange=e=>set('opp',e.target.value);$('ef').onchange=e=>{ef=e.target.value;show()}}
}
body.addEventListener('input',e=>{const p=e.target.dataset.p;if(!p)return;const v=e.target.value;set(p,v===e.target.dataset.b?undefined:v);note('יש שינויים שלא נשמרו')});
$('edt').onclick=e=>{const k=e.target.dataset.k;if(k){tab=k;show();body.scrollTop=0}};
$('eds').onclick=async()=>{const b=$('eds');b.disabled=true;note('שומר');
  try{const j=await call('/api/tactics',{rev,data:draft});rev=j.rev;draft=clone(j.data);dirty=false;applyConfig(clone(j.data));note('נשמר. השחקנים יראו את זה בכניסה הבאה')}catch(x){note(x.message,1)}b.disabled=false};
let warned=false;
const close=()=>{if(dirty&&!warned){warned=true;note('יש שינויים שלא נשמרו. לחיצה נוספת על סגירה תבטל אותם',1);return}warned=false;sent=null;draft={};dirty=false;note('');dlg.close()};
$('edx').onclick=close;dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
$('edit').onclick=()=>{warned=false;dlg.showModal();open()};
}
