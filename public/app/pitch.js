// Drawing shared by the board and the full-screen situations
// Perspective: own goal is near (bottom), scale shrinks with distance
const $=i=>document.getElementById(i),cl=(v,a,b)=>Math.min(b,Math.max(a,v));
const KK=.42,S0=96/68;
// Where the near goal line sits and how deep the pitch looks. Phones use a flatter view, so shirts stay large
let YB=127,DP=108;
const depth=flat=>{[YB,DP]=flat?[108,89]:[127,108]};
const pr=(x,y)=>{const s=1/(1+KK*y/105);return[50+(x-34)*S0*s,YB-DP*(1-s)/(1-1/(1+KK)),s]};
const inv=(X,Y)=>{const s=cl(1-(YB-Y)/DP*(1-1/(1+KK)),.68,1.05);return[cl(34+(X-50)/(S0*s),2,66),cl((1/s-1)/KK*105,3,102)]};
const F1=n=>n.toFixed(2),poly=a=>'M'+a.map(p=>{const q=pr(...p);return F1(q[0])+' '+F1(q[1])}).join('L');
const arc=(x,y,rx,ry,a,b)=>Array.from({length:41},(_,i)=>{const t=(a+(b-a)*i/40)*Math.PI/180;return[x+rx*Math.cos(t),y+ry*Math.sin(t)]});
const shirt=n=>`<path class="sh" d="M-1.5-3.7Q0-2.5 1.5-3.7L4.4-2.2L3.5.5L2.4 0V3.7H-2.4V0L-3.5.5L-4.4-2.2z"/><path class="sd" d="M1.5-3.7L4.4-2.2L3.5.5L2.4 0V3.7H1.2Q2-.5 1.5-3.7z"/>${n?`<text class="nn" y="2">${n}</text>`:''}`;
// The empty stadium, drawn once behind the players
function stadium(){
let s='<rect x="-150" width="400" height="22" fill="url(#sky)"/>',r=7;const rnd=()=>(r=r*16807%2147483647)/2147483647,cs=['#efe6ff','#a855f7','#7c4bb8','#573289','#fcd34d','#41236b'];
s+='<path d="M0 5L14 2H86L100 5V19H0z" fill="#241040"/>';
for(let y=0;y<5;y++)for(let x=0;x<62;x++)if(rnd()>.14)s+=`<circle cx="${F1(1+x*1.6+(y%2)*.8)}" cy="${F1(4.6+y*1.65+rnd()*.4)}" r=".56" fill="${cs[rnd()*6|0]}" opacity=".75"/>`;
s+='<rect x="8" y="12.6" width="84" height="4.4" rx=".4" fill="#07040d"/><rect x="-150" y="17" width="400" height="150" fill="#0f3d24"/>';
for(let i=0;i<14;i++)s+=`<path d="${poly([[-130,i*7.5],[198,i*7.5],[198,i*7.5+7.5],[-130,i*7.5+7.5]])}z" fill="${i%2?'#23823f':'#1e7438'}"/>`;
s+='<rect x="-150" y="17" width="400" height="150" fill="url(#lit)"/>';
const L=[[[0,0],[68,0],[68,105],[0,105],[0,0]],[[0,52.5],[68,52.5]],arc(34,52.5,9.15,9.15,0,360)];
for(const m of[y=>y,y=>105-y])L.push([[13.8,m(0)],[13.8,m(16.5)],[54.2,m(16.5)],[54.2,m(0)]],[[24.8,m(0)],[24.8,m(5.5)],[43.2,m(5.5)],[43.2,m(0)]],arc(34,11,9.15,9.15,37,143).map(p=>[p[0],m(p[1])]));
s+=`<path d="${L.map(poly).join('')}" fill="none" stroke="#fff" stroke-opacity=".82" stroke-width=".42" stroke-linejoin="round"/>`;
for(const[y,h]of[[105,4],[0,DP<100?2.2:4.4]]){const[a,c]=pr(30.3,y),[d]=pr(37.7,y);let n='';for(let i=1;i<8;i++)n+=`M${F1(a+(d-a)*i/8)} ${c}V${c-h}`;for(let i=1;i<4;i++)n+=`M${F1(a)} ${c-h*i/4}H${F1(d)}`;s+=`<path d="${n}" stroke="#fff" stroke-opacity=".45" stroke-width=".15"/><path d="M${F1(a)} ${c}V${c-h}H${F1(d)}V${c}" fill="none" stroke="#fff" stroke-width=".7"/>`}
for(const x of[7,93])s+=`<path d="M${x} 2V13" stroke="#4a2c78" stroke-width=".8"/><rect x="${x-4}" y=".4" width="8" height="3" rx=".5" fill="#4a2c78"/>`+[0,1,2,3].map(i=>`<circle cx="${x-2.8+i*1.87}" cy="1.9" r=".75" fill="#fffbe6"/>`).join('');
return s}
const lights=()=>'<i class="beam l"></i><i class="beam r"></i><i class="smoke"></i>'+[8,21,37,52,66,79,91].map((x,i)=>`<i class="flash" style="left:${x}%;top:${3+i*3%6}%;animation-delay:-${(i*2.3)%5}s;animation-duration:${4+i%3}s"></i>`).join('');
