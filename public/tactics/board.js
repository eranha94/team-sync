const PH={a:'הכדור אצלנו',d:'הכדור אצלם',t:'איבדנו כדור'},BALL={a:[47,60],d:[52,58],t:[46,64]};
const $=i=>document.getElementById(i),cl=(v,a,b)=>Math.min(b,Math.max(a,v)),qa=s=>document.querySelectorAll(s);
// Perspective: own goal is near (bottom), scale shrinks with distance
const KK=.42,YB=127,DP=108,S0=96/68;
const pr=(x,y)=>{const s=1/(1+KK*y/105);return[50+(x-34)*S0*s,YB-DP*(1-s)/(1-1/(1+KK)),s]};
const inv=(X,Y)=>{const s=cl(1-(YB-Y)/DP*(1-1/(1+KK)),.68,1.05);return[cl(34+(X-50)/(S0*s),2,66),cl((1/s-1)/KK*105,3,102)]};
const F1=n=>n.toFixed(2),poly=a=>'M'+a.map(p=>{const q=pr(...p);return F1(q[0])+' '+F1(q[1])}).join('L');
const arc=(x,y,rx,ry,a,b)=>Array.from({length:41},(_,i)=>{const t=(a+(b-a)*i/40)*Math.PI/180;return[x+rx*Math.cos(t),y+ry*Math.sin(t)]});
const shirt=n=>`<path class="sh" d="M-1.5-3.7Q0-2.5 1.5-3.7L4.4-2.2L3.5.5L2.4 0V3.7H-2.4V0L-3.5.5L-4.4-2.2z"/><path class="sd" d="M1.5-3.7L4.4-2.2L3.5.5L2.4 0V3.7H1.2Q2-.5 1.5-3.7z"/>${n?`<text class="nn" y="2">${n}</text>`:''}`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
// Originals; the manager's saved texts are laid over a fresh copy each time
const BASE=JSON.parse(JSON.stringify({R,W,D,SH,F:Object.fromEntries(Object.entries(F).map(([k,v])=>[k,v.i]))}));
let cfg={};
function applyConfig(c){
  const first=!cfg.loaded;cfg={...c,loaded:true};const O=JSON.parse(JSON.stringify(BASE));
  for(const k in R){const o=c.roles?.[k]||{};R[k]=O.R[k];W[k]=O.W[k];D[k]=o.drill??O.D[k];
    for(const x of['job','err'])R[k][x]=o[x]??R[k][x];
    if(o.talk!=null)R[k].talk=o.talk.split('\n').filter(Boolean).join('", "');
    for(const p of['a','d','t']){const q=o[p]||{};R[k][p].c=q.c??R[k][p].c;R[k][p].m.forEach((v,i)=>{const e=q['m'+i]||{},[t,y]=W[k][p][i].split('|');v[2]=e.h??v[2];W[k][p][i]=(e.t??t).replaceAll('|','/')+'|'+(e.y??y).replaceAll('|','/')})}}
  for(const k in F){const o=c.sys?.[k]||{};SH[k]=O.SH[k].map((t,i)=>o['s'+i]??t);F[k].i=O.F[k].map((t,i)=>o['i'+i]??t)}
  oppF=F[c.opp]?c.opp:'4-4-2';$('opps').innerHTML='';reset();
  if(first&&match()&&!location.hash){f=match().f;if(!me())sel=F[f].p[1][0]}
  build()}
const today=()=>{const d=new Date();return[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')};
function match(){const m=cfg.match;return m?.on&&F[m.f]&&(!m.date||m.date>=today())?m:null}
const nameOf=(k,id)=>(match()?.f===k&&match().p?.[id])||cfg.names?.[k+':'+id]?.n||'';
const still=matchMedia('(prefers-reduced-motion:reduce)');
let f='3-5-2',ph='a',sel='cb',ball=[...BALL.a],us={},them={},rank=[],cur={},goal={},quiz=null,les=null,score=[0,0],opp=true,oppF='4-4-2',tm=0,raf=0,shown='';var drag=false;
const me=()=>F[f].p.find(p=>p[0]===sel),info=()=>({n:nameOf(f,sel),t:cfg.names?.[f+':'+sel]?.t||''});
const tx=(s,side)=>s.replaceAll('{s}',side<0?'שמאלי':'ימני').replaceAll('{o}',side<0?'ימני':'שמאלי').replace(/ ימני באגף/,' אגף ימני').replace(/ שמאלי באגף/,' אגף שמאלי').replace('מצד ימני','מצד ימין').replace('מצד שמאלי','מצד שמאל');
const title=p=>p[1]==='dm'&&p[2]?'קשר אחורי '+(p[2]<0?'שמאלי':'ימני'):tx(R[p[1]].n,p[2]);
function solve(P,ph,[bx,by]){
  const [kx,ky]={a:[.14,.35],d:[.36,.5],t:[.28,.42]}[ph],pos={},w={a:0,d:1,t:.4}[ph];
  for(const p of P){const x=p[5]+(p[7]-p[5])*w,y=p[6]+(p[8]-p[6])*w;
    pos[p[0]]=p[0]==='gk'?[34+(bx-34)*.13,cl((ph==='d'?5:9)+(by-58)*.17,9,22)]:[cl(x+(bx-34)*kx,4,64),cl(y+(by-58)*ky,ph==='d'?10:13,ph==='a'?93:82)]}
  const ds=id=>Math.hypot(pos[id][0]-bx,pos[id][1]-by);
  const rank=P.filter(p=>p[0]!=='gk').map(p=>[p[0],ds(p[0])+(p[1]==='lib'?7:0)]).sort((a,b)=>a[1]-b[1]).map(a=>a[0]);
  // stop between the ball and our own goal
  const go=(id,keep,max)=>{const g=Math.hypot(34-bx,by)||1,X=bx+(34-bx)/g*keep,Y=by-by/g*keep,q=pos[id],d=Math.hypot(X-q[0],Y-q[1])||1,s=Math.min(d,max)/d;pos[id]=[cl(q[0]+(X-q[0])*s,3,65),cl(q[1]+(Y-q[1])*s,4,101)]};
  go(rank[0],5.5,ph==='a'?15:13);if(ph==='t')go(rank[1],9,10);if(ph==='d')go(rank[1],12,4);
  const ids=Object.keys(pos);
  for(let k=0;k<8;k++)for(const a of ids)for(const b of ids)if(a<b){const A=pos[a],B=pos[b],dx=B[0]-A[0]||.1,dy=B[1]-A[1],d=Math.hypot(dx,dy*.85);if(d<10){const m=(10-d)/2/d;if(a!==rank[0]&&a!=='gk'){A[0]-=dx*m;A[1]-=dy*m}if(b!==rank[0]&&b!=='gk'){B[0]+=dx*m;B[1]+=dy*m}}}
  for(const i of ids)pos[i]=[cl(pos[i][0],3.5,64.5),cl(pos[i][1],6,101)];
  return{pos,rank}
}
function solveAll(){
  const s=solve(F[f].p,ph,ball);us=s.pos;rank=s.rank;
  const o=solve(F[oppF].p,ph==='a'?'d':'a',[68-ball[0],105-ball[1]]).pos;them={};
  for(const k in o){const q=[68-o[k][0],105-o[k][1]];for(let n=0;n<4;n++)for(const i in us){const dx=q[0]-us[i][0]||.1,dy=q[1]-us[i][1]||.1,d=Math.hypot(dx,dy);if(d<8.5){q[0]+=dx/d*(8.5-d);q[1]+=dy/d*(8.5-d)}}them['o-'+k]=[cl(q[0],3,65),cl(q[1],8,k==='gk'?99:96)]}
  goal={...us,...them};
}
function tip(){
  const p=me(),r=rank.indexOf(sel),q=us[sel],d=Math.hypot(q[0]-ball[0],q[1]-ball[1]),far=Math.abs(q[0]-ball[0])>24,df=/cb|lib|fb/.test(p[1]);
  if(p[1]==='gk')return ph==='a'?['ליווי','התקדם עם הקבוצה והיה אופציה למסירה אחורה.']:ball[1]<30?['מוכנות','הכדור קרוב. עמוד בין הכדור לשער ודבר עם הבלמים.']:['כיסוי עומק','עמוד גבוה מהקו ושמור על השטח שמאחורי ההגנה.'];
  if(ph==='a')return r===0?['הכדור אצלך','הרם ראש. קודם קדימה, אחר כך לצד, ורק אז אחורה.']:d<22?['אופציית מסירה','זוז לזווית פנויה, שהמחזיק בכדור יראה אותך.']:df?['אבטחה','שמור על השטח מאחור והתכונן לאיבוד כדור.']:far?['הצד הרחוק','החזק רוחב והיה מוכן להחלפת צד.']:['פתיחת שטח','משוך שומר או רוץ לעומק כדי לפנות מקום לאחרים.'];
  if(ph==='t')return r<2?['לחץ מיידי','חמש שניות של לחץ חזק. חסום את המסירה קדימה.']:r<4?['סגירת מסירות','הצטרף ללחץ מאחור וחסום את המסירה הקרובה.']:df?['נסיגה','רד עם הקו והאט אותם. לא תיקול.']:['חזרה למקום','רוץ חזרה לצורת ההגנה, דרך המרכז.'];
  return r===0?['אתה הלוחץ','צא מהר, האט לפני היריב, וסגור לו את הדרך פנימה.']:r===1?['אתה החיפוי','עמוד כמה מטרים באלכסון מאחורי הלוחץ, למקרה שיעברו אותו.']:far?['הצד הרחוק','היכנס פנימה והצטופף. עזוב את האגף הרחוק.']:['שמירה על הצורה','זוז יחד עם הקו, במרחק של בערך 10 מטרים מהשחקן שלידך.'];
}
// Static stadium
{let s='<rect width="100" height="22" fill="url(#sky)"/>',r=7;const rnd=()=>(r=r*16807%2147483647)/2147483647,cs=['#efe6ff','#a855f7','#7c4bb8','#573289','#fcd34d','#41236b'];
s+='<path d="M0 5L14 2H86L100 5V19H0z" fill="#241040"/>';
for(let y=0;y<5;y++)for(let x=0;x<62;x++)if(rnd()>.14)s+=`<circle cx="${F1(1+x*1.6+(y%2)*.8)}" cy="${F1(4.6+y*1.65+rnd()*.4)}" r=".56" fill="${cs[rnd()*6|0]}" opacity=".75"/>`;
s+='<rect x="8" y="12.6" width="84" height="4.4" rx=".4" fill="#07040d"/><rect y="17" width="100" height="117" fill="#0f3d24"/>';
for(let i=0;i<14;i++)s+=`<path d="${poly([[-9,i*7.5],[77,i*7.5],[77,i*7.5+7.5],[-9,i*7.5+7.5]])}z" fill="${i%2?'#23823f':'#1e7438'}"/>`;
s+='<rect y="17" width="100" height="117" fill="url(#lit)"/>';
const L=[[[0,0],[68,0],[68,105],[0,105],[0,0]],[[0,52.5],[68,52.5]],arc(34,52.5,9.15,9.15,0,360)];
for(const m of[y=>y,y=>105-y])L.push([[13.8,m(0)],[13.8,m(16.5)],[54.2,m(16.5)],[54.2,m(0)]],[[24.8,m(0)],[24.8,m(5.5)],[43.2,m(5.5)],[43.2,m(0)]],arc(34,11,9.15,9.15,37,143).map(p=>[p[0],m(p[1])]));
s+=`<path d="${L.map(poly).join('')}" fill="none" stroke="#fff" stroke-opacity=".82" stroke-width=".42" stroke-linejoin="round"/>`;
for(const[y,h]of[[105,4],[0,4.4]]){const[a,c]=pr(30.3,y),[d]=pr(37.7,y);let n='';for(let i=1;i<8;i++)n+=`M${F1(a+(d-a)*i/8)} ${c}V${c-h}`;for(let i=1;i<4;i++)n+=`M${F1(a)} ${c-h*i/4}H${F1(d)}`;s+=`<path d="${n}" stroke="#fff" stroke-opacity=".45" stroke-width=".15"/><path d="M${F1(a)} ${c}V${c-h}H${F1(d)}V${c}" fill="none" stroke="#fff" stroke-width=".7"/>`}
for(const x of[7,93])s+=`<path d="M${x} 2V13" stroke="#4a2c78" stroke-width=".8"/><rect x="${x-4}" y=".4" width="8" height="3" rx=".5" fill="#4a2c78"/>`+[0,1,2,3].map(i=>`<circle cx="${x-2.8+i*1.87}" cy="1.9" r=".75" fill="#fffbe6"/>`).join('');
$('bg').innerHTML=s;
$('fx').innerHTML='<i class="beam l"></i><i class="beam r"></i><i class="smoke"></i>'+[8,21,37,52,66,79,91].map((x,i)=>`<i class="flash" style="left:${x}%;top:${3+i*3%6}%;animation-delay:-${(i*2.3)%5}s;animation-duration:${4+i%3}s"></i>`).join('');$('cpp').setAttribute('d',poly([[0,0],[68,0],[68,105],[0,105]])+'z')}
$('forms').innerHTML=Object.keys(F).map(k=>`<button data-k="${k}"><svg viewBox="0 0 34 40" aria-hidden="true"><rect x=".5" y=".5" width="33" height="39" rx="2" fill="#5b21b6"/><path d="M.5 20H33.5" stroke="#fff6" stroke-width=".7"/>${F[k].p.map(p=>`<circle cx="${p[5]/2}" cy="${37.5-p[6]*.385}" r="2.1" fill="${p[0]==='gk'?'#34d3b4':'#fff'}"/>`).join('')}</svg><span class="k">${k}</span></button>`).join('');
$('phases').innerHTML=Object.entries(PH).map(([k,t])=>`<button data-k="${k}">${t}</button>`).join('');
$('gloss').innerHTML=G.map(g=>`<div><dt>${g[0]}</dt><dd>${g[1]}</dd></div>`).join('');
const on=(id,cb)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(b)cb(b.dataset.k)});
on('forms',k=>{reset();f=k;if(!me())sel=F[f].p[1][0];hash();build()});
on('phases',k=>{reset();setPh(k);draw()});
function setPh(k){ph=k;ball=[...BALL[k]]}
function hash(){try{location.replace('#'+f+'-'+sel)}catch{}}
function route(){const m=location.hash.match(/^#(\d(?:-\d)+)-([a-z]+)$/);if(m&&F[m[1]]?.p.some(p=>p[0]===m[2])){if(f===m[1]&&sel===m[2])return false;f=m[1];sel=m[2];return true}return false}
function reset(){quiz=les=null;clearInterval(tm);$('mark').innerHTML=''}
function build(){
  $('players').innerHTML=F[f].p.map(p=>`<g class="pl ${p[0]}" data-id="${p[0]}" tabindex="0" role="button"><ellipse class="ring" cy="3.8" rx="6" ry="2.4" fill="#fbbf2455" stroke="#fff" stroke-width=".5"/><ellipse cy="4" rx="3.6" ry="1.1" fill="#0005"/><circle r="5.8" fill="transparent"/>${shirt(p[3])}<text class="tag" y="8"></text></g>`).join('');
  if(!$('opps').innerHTML)$('opps').innerHTML=F[oppF].p.map(p=>`<g class="op" data-id="o-${p[0]}"><ellipse cy="3.9" rx="3.4" ry="1" fill="#0005"/>${shirt('')}</g>`).join('');
  draw();
}
// One loop eases every shirt towards its goal
function paint(){
  raf=0;let busy=false;
  for(const g of qa('#players .pl,#opps .op')){const id=g.dataset.id,t=goal[id];if(!t)continue;const c=cur[id]||(cur[id]=still.matches?[...t]:[34,id[1]==='-'?58:47]),e=still.matches?1:drag?.45:.13;
    c[0]+=(t[0]-c[0])*e;c[1]+=(t[1]-c[1])*e;if(Math.hypot(t[0]-c[0],t[1]-c[1])>.05)busy=true;else cur[id]=[...t];
    const q=pr(...c),z=(id[1]==='-'?.74:1)*(.62+.38*q[2]);g.setAttribute('transform',`translate(${F1(q[0])} ${F1(q[1])}) scale(${z.toFixed(3)})`)}
  const u=unit().map(i=>cur[i]).filter(Boolean).sort((a,b)=>a[0]-b[0]);$('unit').setAttribute('d',!quiz&&u.length>1?poly(u.map(p=>[p[0],p[1]-2])):'');
  if(busy)raf=requestAnimationFrame(paint);
}
const kick=()=>{raf||=requestAnimationFrame(paint)};
function unit(){const l=r=>/^(lib|ocb|cb|fb)$/.test(r)||r==='wb'&&ph==='d'?1:/^(st|s2|am)$/.test(r)||r==='wg'&&ph!=='d'?3:r==='gk'?0:2,m=l(me()[1]);return F[f].p.filter(p=>l(p[1])===m).map(p=>p[0])}
function arrows(){
  const p=me(),m=p[2]<0?-1:1,q=us[sel];
  $('arrows').innerHTML=quiz?'':R[p[1]][ph].m.map((v,i)=>{if(les&&les.s[les.i].m!==i)return '';
    const a=pr(...q),b=pr(cl(q[0]+v[0]*m,3,65),cl(q[1]+v[1],4,102)),dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,u=dx/L,w=dy/L,S=w>.5?9:5,E=Math.max(L,S+4.5),x1=a[0]+u*S,y1=a[1]+w*S,x2=a[0]+u*E,y2=a[1]+w*E,c=(E-S)*.18*(u<0?-1:1),nx=cl(x2+u*3.2,3,97),ny=cl(y2+w*3.2,20,131);
    return `<path d="M${F1(x1)} ${F1(y1)}Q${F1((x1+x2)/2+w*c)} ${F1((y1+y2)/2-u*c)} ${F1(x2)} ${F1(y2)}" fill="none" stroke="#fff" stroke-width="1.1" marker-end="url(#ah)"/><circle cx="${F1(nx)}" cy="${F1(ny)}" r="2.6" fill="#fbbf24" stroke="#fff" stroke-width=".4"/><text x="${F1(nx)}" y="${F1(ny+1.25)}" font-size="3.8" fill="#000">${i+1}</text>`}).join('');
}
function draw(){
  solveAll();const p=me(),r=R[p[1]],P=r[ph],m=p[2]<0?-1:1,q=us[sel],hide=quiz&&!quiz.done,z=P.z;
  qa('#forms button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===f));qa('#phases button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===ph));
  for(const o of F[f].p){const g=$('players').querySelector(`[data-id=${o[0]}]`);g.classList.toggle('sel',o[0]===sel);g.style.display=hide&&o[0]===sel?'none':'';g.querySelector('.tag').textContent=nameOf(f,o[0]).split(' ')[0]||o[4];g.setAttribute('aria-label',title(o))}
  $('opps').style.display=opp?'':'none';$('pitch').classList.toggle('dim',!!les);
  const b=pr(...ball);$('ball').setAttribute('transform',`translate(${F1(b[0])} ${F1(b[1])}) scale(${F1(.6+.4*b[2])})`);
  $('zone').innerHTML=hide?'':`<path d="${poly(arc(q[0]+z[0]*m,q[1]+z[1],z[2],z[3],0,360))}z" fill="url(#zg)" stroke="#ffe9b0" stroke-width=".5"/>`;
  $('led').textContent=PH[ph];$('led2').textContent='\u2066'+f+'\u2069';
  const fresh=f+sel+ph+(les?.i??'');$('arrows').classList.toggle('fresh',fresh!==shown&&!drag);if(fresh!==shown||!$('arrows').innerHTML||!les)arrows();shown=fresh;kick();
  if(!quiz&&!les){const t=tip();say(t[0],t[1],'');tools([['lesson','שיעור מודרך',1],['quiz','בחן אותי'],['opp',opp?'הסתר יריב':'הצג יריב']])}
  panel(p,r,P);
}
function panel(p,r,P){
  if($('big').dataset.k!==f+sel){$('big').dataset.k=f+sel;$('big').innerHTML=`<g class="pop">${shirt(p[3])}</g>`}$('big').style.setProperty('--c',p[0]==='gk'?'#34d3b4':'#fbbf24');
  $('name').textContent=title(p)+(nameOf(f,sel)?', '+nameOf(f,sel):'');$('job').textContent=r.job.replace(/ה\{s\}/g,p[2]<0?'השמאלי':'הימני');
  $('zt').textContent='השטח שלך כש'+PH[ph];$('cover').textContent=tx(P.c,p[2]);
  $('mh').textContent='איך לזוז כש'+PH[ph];
  $('moves').innerHTML=P.m.map((v,i)=>{const[t,y]=W[p[1]][ph][i].split('|');return `<li><i>${i+1}</i><div><b class="k">${esc(t)}</b>${esc(tx(v[2],p[2]))}<p class="why"><strong>למה: </strong>${esc(y)}</p><button data-k="${i}">הצג על המגרש</button></div></li>`}).join('');
  $('mates').innerHTML=M[p[1]].map(([k,t])=>{const c=F[f].p.filter(o=>o[1]===k&&o[0]!==sel),o=c.find(o=>o[2]===p[2])||c[0];return o?`<button data-k="${o[0]}"><svg class="mini" viewBox="-4.8 -4.2 9.6 8.4" style="--c:${o[0]==='gk'?'#34d3b4':'#9b4dff'}" aria-hidden="true">${shirt(o[3])}</svg><span><b>${esc(title(o)+(nameOf(f,o[0])?', '+nameOf(f,o[0]):''))}</b>${t}</span></button>`:''}).join('');
  $('talk').innerHTML=r.talk.split('", "').map(t=>`<span>${esc(t.replaceAll('"',''))}</span>`).join('');$('err').textContent=r.err;$('drill').textContent=D[p[1]];$('arch').innerHTML=`<b>${ARCH[p[1]][0]}</b>חלופה טובה: ${ARCH[p[1]][1]}`;$('rkeys').innerHTML=RKEYS[p[1]].map(([g,n])=>`<div><b>${n}</b>${keysHtml(GUIDE.find(x=>x.id===g).k.find(k=>k[0]===n)[1])}</div>`).join('');
  const n=info();$('mine').hidden=!n.t;$('note').textContent=n.t;$('stxt').textContent=cfg.sys?.[f]?.txt||'';matchCard();
  $('fh').textContent='איך עובד \u2066'+f+'\u2069';
  $('shape').innerHTML=Object.values(PH).map((h,i)=>`<div><h3>${h}</h3>${esc(SH[f][i])}</div>`).join('');
  $('finfo').innerHTML=['החוזק','הסיכון','למי מתאים'].map((h,i)=>`<div><h3>${h}</h3>${esc(F[f].i[i])}</div>`).join('');
}
function matchCard(){
  const m=match();$('match').hidden=$('mstrip').hidden=!m;if(!m)return;
  const when=[m.date&&new Intl.DateTimeFormat('he-IL',{weekday:'long',day:'numeric',month:'numeric'}).format(new Date(m.date+'T12:00:00')),m.time].filter(Boolean).join(', ');
  $('mt').textContent='המשחק הבא'+(m.opp?': נגד '+m.opp:'');$('mw').textContent=[when,'מערך \u2066'+m.f+'\u2069'].filter(Boolean).join(' | ');
  $('mstrip').textContent=$('mt').textContent+(when?' | '+when:'');
  $('lineup').innerHTML=F[m.f].p.map(p=>`<div><svg class="mini" viewBox="-4.8 -4.2 9.6 8.4" style="--c:${p[0]==='gk'?'#34d3b4':'#9b4dff'}" aria-hidden="true">${shirt(p[3])}</svg><span><b>${esc(nameOf(m.f,p[0])||'עוד לא נקבע')}</b><span>${title(p)}</span></span></div>`).join('');
  $('mbench').textContent=m.bench?'ספסל: '+m.bench:'';$('mnote').textContent=m.note?'דגשים: '+m.note:''}
function say(a,b,c,bar=''){$('nt').textContent=a;$('nh').textContent=b;$('nw').textContent=c;$('bar').innerHTML=bar}
function tools(a){const h=a.map(([k,t,m])=>`<button data-k="${k}"${m?' class="main"':''}>${t}</button>`).join('');if($('tools').dataset.h!==h){$('tools').innerHTML=h;$('tools').dataset.h=h}}
on('tools',k=>({lesson:()=>lesson(0),quiz:()=>{score=[0,0];ask()},opp:()=>{opp=!opp;draw()},next:()=>les.i<les.s.length-1?step(les.i+1):(reset(),draw()),prev:()=>step(Math.max(0,les.i-1)),stop:()=>{reset();draw()},again:ask})[k]());
on('moves',k=>{const i=['a','d','t'].slice(0,'adt'.indexOf(ph)).reduce((n,x)=>n+1+R[me()[1]][x].m.length,1+ +k);lesson(i);$('pitch').scrollIntoView({block:'start',behavior:still.matches?'auto':'smooth'})});
on('mates',k=>{pick(k);$('panel').scrollIntoView({block:'start',behavior:still.matches?'auto':'smooth'})});
function lesson(i){reset();les={s:['a','d','t'].flatMap(k=>[{ph:k,m:-1},...R[me()[1]][k].m.map((_,m)=>({ph:k,m}))]),i:0};step(i)}
function step(i){
  clearInterval(tm);les.i=i;const s=les.s[i],p=me(),r=R[p[1]],m=p[2]<0?-1:1;if(ph!==s.ph||i===0)setPh(s.ph);draw();
  const bar=les.s.map((_,n)=>`<i class="${n<=i?'on':''}"></i>`).join('');
  if(s.m<0)say(PH[s.ph]+': השטח שלך',tx(r[s.ph].c,p[2]),{a:'השטח הזהוב הוא האחריות שלך. הקו המקווקו מחבר אותך לשחקנים שזזים איתך.',d:'כל מי שנכנס לשטח הזה הוא קודם כול שלך. שמור על מרחק קבוע מהקו.',t:'ברגע הזה כולם מבולבלים. מי שמגיב ראשון מרוויח.'}[s.ph],bar);
  else{const v=r[s.ph].m[s.m],[t,y]=W[p[1]][s.ph][s.m].split('|');say((s.m+1)+'. '+t,tx(v[2],p[2]),'למה: '+y,bar);
    const h=us[sel],d=[cl(h[0]+v[0]*m,3,65),cl(h[1]+v[1],4,102)];let o=false;const go=()=>{o=!o;goal[sel]=o?d:h;kick()};if(!still.matches){setTimeout(()=>les?.i===i&&les.s[i]===s&&!o&&go(),500);tm=setInterval(go,2000)}}
  tools([['next',i<les.s.length-1?'הבא':'סיום השיעור',1],['prev','הקודם'],...(i<les.s.length-1?[['stop','יציאה']]:[])]);
}
function pick(id){if(quiz)return;reset();sel=id;hash();draw()}
$('players').addEventListener('click',e=>{const g=e.target.closest('.pl');g&&pick(g.dataset.id)});
$('players').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(e.target.closest('.pl').dataset.id)}};
function ask(){reset();const k='adt'[Math.random()*3|0];ph=k;ball=[8+Math.random()*52,k==='a'?35+Math.random()*50:22+Math.random()*56];quiz={};draw();say('איפה אתה צריך לעמוד?',PH[k]+'. התפקיד שלך: '+title(me())+'.','לחץ על המגרש במקום הנכון.');tools([['stop','סיום המבחן']])}
function guess(x,y){
  const q=us[sel],d=Math.hypot(q[0]-x,q[1]-y);quiz.done=1;score[1]++;if(d<=9)score[0]++;delete cur[sel];draw();
  const a=pr(x,y),b=pr(...q);$('mark').innerHTML=`<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="#fff" stroke-width=".5" stroke-dasharray="1.2 1"/><path d="M${a[0]-2.2} ${a[1]-2.2}l4.4 4.4m0-4.4l-4.4 4.4" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>`;
  const t=tip();say(d<=5?'מדויק!':d<=9?'קרוב מאוד':'כ-'+Math.round(d)+' מטרים מהמקום',t[0]+': '+t[1],'ניקוד: '+score[0]+' מתוך '+score[1]);tools([['again','שאלה נוספת',1],['stop','סיום המבחן']]);
}
const svg=$('pitch'),pt=e=>{const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return inv(q.x,q.y)};
$('ball').onpointerdown=e=>{if(quiz)return;reset();drag=true;$('ball').setPointerCapture(e.pointerId);e.preventDefault()};
$('ball').onpointermove=e=>{if(drag){ball=pt(e);draw()}};
$('ball').onpointerup=$('ball').onpointercancel=()=>{drag=false};
svg.addEventListener('click',e=>{if(quiz){if(!quiz.done)guess(...pt(e));return}if(e.target.closest('.pl,#ball'))return;reset();ball=pt(e);draw()});
$('mstrip').onclick=()=>{const m=match();if(m){reset();f=m.f;if(!me())sel=F[f].p[1][0];hash();build();$('match').scrollIntoView({behavior:still.matches?'auto':'smooth'})}};
const flash=(id,t)=>{const b=$(id),o=b.dataset.t||=b.textContent;b.textContent=t;setTimeout(()=>b.textContent=o,2500)};
$('link').onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+'/#'+f+'-'+sel);flash('link','הקישור הועתק')}catch{flash('link','ההעתקה נחסמה בדפדפן הזה')}};
$('copy').onclick=async()=>{
  const p=me(),r=R[p[1]],n=info(),s=[(n.n?n.n+', ':'')+title(p)+' במערך '+f,$('job').textContent,...Object.keys(PH).flatMap(k=>['','*'+PH[k]+'*','השטח שלך: '+tx(r[k].c,p[2]),...r[k].m.map((v,i)=>(i+1)+'. '+tx(v[2],p[2])+' למה: '+W[p[1]][k][i].split('|')[1])]),'','טעות נפוצה: '+r.err,'תרגיל: '+D[p[1]],...(n.t?['','*הוראות אישיות*',n.t]:[])].join('\n');
  try{await navigator.clipboard.writeText(s);flash('copy','הועתק. אפשר להדביק בוואטסאפ')}catch{flash('copy','ההעתקה נחסמה בדפדפן הזה')}};
addEventListener('hashchange',()=>{if(route()){reset();build()}});
route();build();
fetch('/api/tactics',{cache:'no-store'}).then(async r=>{if(r.status===401)return location.replace('/login');const j=await r.json();if(j.success){applyConfig(j.data);$('edit').hidden=!j.admin}}).catch(()=>{});
$('out').onclick=async()=>{await fetch('/api/tactics/login',{method:'DELETE'}).catch(()=>{});location.replace('/login')};
