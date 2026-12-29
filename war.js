// منوی اصلی، سازه‌ها و ارتش روی نقشه، بمب هسته‌ای، دفاع سخت‌تر و کمک متحدان
(()=>{
const KEY='nc.war.v1',svg=document.getElementById('map');
let S={bombs:0,turn:0};try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}},n=v=>Math.round(v).toLocaleString('fa-IR');
B.factory=['کارخانه',220,'سرباز و تانک +'];B.nuclear=['نیروگاه هسته‌ای',500,'پیش‌نیاز بمب اتم'];
const el=(t,a,p)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a)e.setAttribute(k,a[k]);p.appendChild(e);return e};
const txt=(p,t,x,y,s)=>{el('text',{x,y,'font-size':s},p).textContent=t};
const tank=(p,x,y,col)=>{const g=el('g',{transform:`translate(${x},${y})`},p);el('rect',{x:-5,y:0,width:10,height:3,rx:1.5,fill:'#222'},g);el('rect',{x:-4,y:-2.5,width:8,height:3,fill:col},g);el('rect',{x:-1.5,y:-4.5,width:4,height:2.5,fill:col},g);el('rect',{x:2,y:-4,width:5,height:1,fill:'#222'},g);return g};
const layer=el('g',{'pointer-events':'none'},svg),ICON={market:'🏪',farm:'🌾',barracks:'⛺',fort:'🏰',port:'⚓',factory:'🏭',nuclear:'☢️'};
// دفاع سخت‌تر؛ متحدان مدافع دفاع را بالا و متحدان مهاجم آن را پایین می‌آورند.
const baseAttack=attack;attack=function(from,to){const s=R[from],d=R[to];if(!s||!d||s.o===d.o)return baseAttack(from,to);const a=s.o,m=d.o,army=s.a;
 const helpers=[...N[a].ally].filter(x=>N[x].war.has(m)).length,f=Math.max(1,1.6+.2*Math.min(3,N[m].ally.size)-.2*Math.min(3,helpers));d.a*=f;baseAttack(from,to);if(d.o===m)d.a=Math.max(1,d.a/f);
 if(s.a<army){const g=tank(svg,0,0,a===me?'#2fdc7a':'#e04444');g.animate([{transform:`translate(${D[from].x}px,${D[from].y}px) scale(2)`},{transform:`translate(${D[to].x}px,${D[to].y}px) scale(2)`}],{duration:1100}).onfinish=()=>g.remove()}};
function nuke(from,to,by){const a=D[from],b=D[to],m=el('text',{'font-size':18},svg);m.textContent='🚀';
 m.animate([{transform:`translate(${a.x}px,${a.y}px)`},{transform:`translate(${(a.x+b.x)/2}px,${Math.min(a.y,b.y)-90}px)`},{transform:`translate(${b.x}px,${b.y}px)`}],{duration:1600}).onfinish=()=>{m.remove();
  if(Math.random()<.2){say(`پدافند بمب را بر فراز ${b.name} زد.`);return}
  const r=R[to];r.a=Math.max(1,r.a*.1);r.pop=Math.max(1,r.pop*.5);r.st=0;r.b={};
  const c=el('circle',{cx:b.x,cy:b.y,r:1,fill:'#fff3b0'},svg);c.animate([{r:'2px',opacity:1,fill:'#fff'},{r:'60px',opacity:0,fill:'#ff5a00'}],{duration:1600}).onfinish=()=>c.remove();
  const k=el('text',{x:b.x,y:b.y,'font-size':34},svg);k.textContent='🍄';k.animate([{opacity:1},{opacity:1},{opacity:0}],{duration:3000}).onfinish=()=>k.remove();
  if(by===me)for(const o of new Set(R.map(x=>x.o)))if(o!==me&&!allied(me,o))N[me].trade.delete(o),N[o].trade.delete(me);
  say(`☢️ بمب اتم ${b.name} را ویران کرد.`);render()}}
// ---------- منوی اصلی ----------
const css=document.head.appendChild(document.createElement('style'));css.textContent='.nxb,.ebb,.nfb,#city-scene-layer{display:none!important}#nc-center{margin:12px;padding:12px;border:1px solid #345878;border-radius:18px;background:linear-gradient(145deg,#10283d,#0b1929);box-shadow:0 14px 36px #0005}#nc-center button{border-radius:11px;padding:9px 12px;transition:transform .18s,filter .18s}#nc-center button:hover{transform:translateY(-1px);filter:brightness(1.15)}.nx.nw{display:none!important}#nc-menu{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}#nc-menu button[aria-current=true]{background:#2f8f6b}#nc-menu button{font-size:15px;font-weight:bold}.nx{position:static!important;width:auto!important;max-height:none!important;border:0!important;background:none!important;padding:0!important}';
const menu=document.createElement('nav');menu.id='nc-menu';const center=Object.assign(document.createElement('section'),{id:'nc-center'});center.append(menu);(document.getElementById('command')||document.getElementById('panel')).before(center);
const box=document.body.appendChild(Object.assign(document.createElement('div'),{className:'nx',hidden:true}));
const PANELS=[['🏛️ فرماندهی','#command','#command'],['🤝 روابط و سفارت','.ebb','.eb'],['⚡ عملیات و شرکت‌ها','.nxb','.nx:not(.eb):not(.nf):not(.nw)'],['✨ توسعه کشور','.nfb','.nf']];box.classList.add('nw');
const draw=()=>{const plants=R.filter(r=>r.o===me&&r.b.nuclear).length;box.innerHTML=`<b>برنامه هسته‌ای</b><p>نیروگاه ${n(plants)} · بمب آماده ${n(S.bombs)}</p><p>نیروگاه را از دکمه‌های ساختِ منطقه‌ی خودت بساز. برای شلیک، منطقه‌ی دشمنِ در جنگ را روی نقشه انتخاب کن.</p><button data-n="make" ${!plants||N[me].tech<3||N[me].gold<800?'disabled':''}>ساخت بمب (۸۰۰ طلا، فناوری ۳)</button> <button data-n="fire" ${S.bombs?'':'disabled'}>☢️ شلیک بمب</button>`};
const commandPanel=document.getElementById('command');if(commandPanel){commandPanel.hidden=true;center.append(commandPanel)}
PANELS.forEach(([label,opener,sel_])=>{const b=menu.appendChild(Object.assign(document.createElement('button'),{textContent:label}));b.onclick=()=>{const panel=document.querySelector(sel_),was=panel?!panel.hidden:false;document.querySelectorAll('.nx').forEach(p=>p.hidden=true);if(commandPanel)commandPanel.hidden=true;[...menu.children].forEach(c=>c.setAttribute('aria-current','false'));if(was)return;b.setAttribute('aria-current','true');if(label.startsWith('🏛️')){if(commandPanel){commandPanel.hidden=false;commandRender()}}else if(opener){const trigger=document.querySelector(opener);if(trigger)trigger.click()}else if(panel){panel.hidden=false;draw()}}});
box.onclick=e=>{const k=e.target.dataset.n;if(!k)return;if(k==='make'){N[me].gold-=800;S.bombs++;say('بمب اتم ساخته شد.')}
 else{const i=target??sel,from=R.findIndex(r=>r.o===me&&r.b.nuclear);if(i===null||R[i].o===me||!atWar(me,R[i].o))return say('منطقه‌ی دشمنِ در جنگ را انتخاب کن.');if(from<0)return say('نیروگاه نداری.');S.bombs--;nuke(from,i,me);box.hidden=true}save();render();draw()};
setInterval(()=>{if(!R||turn===S.turn)return;if(turn<S.turn){S={bombs:0,turn};return save()}S.turn=turn;const mine=R.map((r,i)=>r.o===me?i:-1).filter(i=>i>=0);if(!mine.length)return;
 R.forEach(r=>{if(r.b.factory)r.a+=2;if(r.o!==me&&turn>3&&Math.random()<.012)r.b[turn>15&&Math.random()<.2?'nuclear':'factory']=1});
 for(const f of N[me].ally)if(N[me].war.size){R[mine[0]].a+=2}
 const foe=R.findIndex(r=>r.b.nuclear&&r.o!==me&&atWar(me,r.o));if(foe>=0&&turn>20&&Math.random()<.03)nuke(foe,mine[Math.random()*mine.length|0],R[foe].o);
 save();render()},550);
document.querySelectorAll('.nx').forEach(p=>center.append(p));
})();
