// بسته‌ی سوم: اقدام‌های گیم‌پلی، رویدادها، جلوه‌ها و دایره‌های مردم
(()=>{
const KEY='nc.features.v1',svg=document.getElementById('map'),view=document.getElementById('view');
let S={own:{},fx:{people:1},turn:0,level:1,hist:[],news:[]};try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}},n=v=>Math.round(v).toLocaleString('fa-IR');
// نام:هزینه:طلا در نوبت:ثبات:سرباز:جمعیت:فناوری
const G={'اقتصاد':'نفت:220:12:0:0:0:0,غلات:100:3:1:0:2:0,فلزات:160:8:0:1:0:0,بازار منابع:140:7:0:0:0:0,قیمت جهانی:90:4:0:0:0:0,کنترل تورم:150:2:8:0:0:0,ارز ملی:200:9:2:0:0:0,اوراق قرضه:0:-4:0:0:0:0,تعرفه:60:5:-3:0:0:0,مبارزه با قاچاق:120:5:3:0:0:0',
'ارتش':'تانک:180:-2:0:18:0:0,جنگنده:240:-3:0:22:0:0,ناو:260:-3:0:24:0:0,زیردریایی:230:-3:0:20:0:0,پهپاد:130:-1:0:12:0:0,ژنرال:150:-1:3:10:0:0,تمرین ارتش:90:0:0:8:0:0,روحیه‌بخشی:70:0:5:4:0:0,خط تدارکات:110:-1:0:10:0:0,تجهیزات محاصره:170:-2:0:15:0:0',
'سیاست':'انتخابات:100:0:12:0:0:0,حزب تازه:80:0:6:0:0:0,مجلس:150:2:8:0:0:0,قانون‌گذاری:90:2:4:0:0:0,مبارزه با فساد:180:8:6:0:0:0,خنثی‌سازی کودتا:120:0:10:0:0:0,حل اعتصاب:80:1:8:0:0:0,خودمختاری استان:60:-2:12:0:0:0,اصلاح حکومت:250:6:6:0:0:1,کارزار محبوبیت رهبر:100:0:10:0:0:0',
'دیپلماسی':'عضویت سازمان ملل:150:3:4:0:0:0,رأی‌گیری جهانی:60:1:2:0:0:0,بلوک اقتصادی:220:10:0:0:0:0,خراج دست‌نشانده:200:9:-4:0:0:0,واگذاری زمین به مردم:90:0:9:0:1:0,دریافت غرامت:0:3:-6:0:0:0,پذیرش پناهندگان:70:0:-2:0:8:0,دفتر میانجی‌گری:120:2:6:0:0:0,پیمان تجارت آزاد:200:11:0:0:0:0,مدیریت بحران سفارت:60:0:5:0:0:0',
'جهان':'مقاوم‌سازی زلزله:160:0:4:0:1:0,مقابله با خشکسالی:140:2:3:0:2:0,آمادگی بیماری:170:0:5:0:3:0,برنامه فضایی:400:8:6:0:0:1,میزبانی المپیک:300:7:14:0:1:0'};
const ALL=Object.entries(G).flatMap(([c,s])=>s.split(',').map(x=>{const[name,...v]=x.split(':');return{c,name,v:v.map(Number)}}));
const mine=()=>R.map((r,i)=>r.o===me?i:-1).filter(i=>i>=0);
const V={people:'کشورک‌های چشم‌دار',clouds:'ابر',snow:'برف',rain:'باران',daynight:'شب و روز',season:'فصل‌ها',waves:'موج دریا',lights:'چراغ شهرها',mini:'مینی‌مپ',smoke:'دود جنگ',fire:'آتش جنگ',front:'خط جبهه',flags:'پرچم فتح',smooth:'زوم و حرکت نرم',cursor:'نشانگر ویژه',fade:'انتقال بین نوبت‌ها',coins:'سکه متحرک',toast:'اعلان شناور',click:'صدای کلیک',music:'موسیقی',siren:'آژیر جنگ',relmap:'نقشه روابط',popmap:'نقشه جمعیت',resmap:'نقشه منابع',dark:'تم تیره',light:'تم روشن'};
const CSS={smooth:'#map{transition:width .3s,height .3s}#view{scroll-behavior:smooth}',cursor:'body{cursor:crosshair}',waves:'#view{background:repeating-radial-gradient(circle at 50% 120%,#12314f 0 14px,#17426a 18px 24px)!important;animation:nfw 6s linear infinite}@keyframes nfw{to{background-position:0 48px}}',daynight:'#map{animation:nfd 30s infinite alternate}@keyframes nfd{to{filter:brightness(.45) hue-rotate(20deg)}}',dark:'body{background:#000!important}',light:'body{background:#dfe8f2!important;color:#10243b!important}',
 base:'.nfb{position:fixed;left:325px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:900;padding:10px 16px;border-radius:14px;background:#6d3fb0;color:#fff}.nf{bottom:64px}.nfo{position:fixed;inset:0;pointer-events:none;z-index:800;overflow:hidden}.nfo i{position:absolute;top:-10%;font-style:normal;animation:nff linear infinite}@keyframes nff{to{transform:translateY(120vh)}}@media(max-width:520px){.nxb,.ebb,.nfb{left:8px!important}.ebb{bottom:62px!important}.nfb{bottom:112px!important}}#citizen-layer{display:none}'};
const style=document.head.appendChild(document.createElement('style'));
const el=(t,a,p)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a)e.setAttribute(k,a[k]);p.appendChild(e);return e};
const layer=el('g',{'pointer-events':'none'},svg),over=document.body.appendChild(Object.assign(document.createElement('div'),{className:'nfo'})),mini=document.body.appendChild(document.createElement('canvas'));
mini.width=180;mini.height=72;mini.style.cssText='position:fixed;right:8px;bottom:8px;z-index:800;border:1px solid #d6ad61;background:#0b1726';
function paint(){layer.textContent='';if(!R)return;const war=o=>o!==me&&atWar(me,o);
 R.forEach((r,i)=>{const c=D[i];
 if(S.fx.people&&c.size>=2){const rad=Math.min(12,4+c.size),g=el('g',{transform:`translate(${c.x},${c.y+rad+6})`},layer);
  el('image',{href:D[r.o].flag,x:-rad,y:-rad,width:2*rad,height:2*rad,preserveAspectRatio:'xMidYMid slice',style:'clip-path:circle(50%)'},g);
  el('circle',{r:rad,fill:'none',stroke:r.o===me?'#2fdc7a':war(r.o)?'#ff4d4d':'#111','stroke-width':1.3},g);
  for(const x of[-.36,.36]){el('ellipse',{cx:x*rad,cy:-rad*.1,rx:rad*.24,ry:war(r.o)?rad*.17:rad*.3,fill:'#fff',stroke:'#111','stroke-width':.5},g);el('circle',{cx:x*rad,cy:-rad*.05,r:rad*.11,fill:'#111'},g)}}
 const mark=(t,dx)=>{const e=el('text',{x:c.x+dx,y:c.y-12,'font-size':12},layer);e.textContent=t};
 if(war(r.o)){if(S.fx.smoke)mark('💨',-12);if(S.fx.fire)mark('🔥',0);if(S.fx.front&&c.nb.some(j=>R[j].o===me))mark('⚔️',12)}
 if(S.fx.flags&&r.o===me&&i!==me)mark('🚩',0);if(S.fx.lights&&r.pop>30)mark('✨',8);if(S.fx.resmap)mark(['🛢','🌾','⛏','💎'][i%4],-6)})}
function tint(){if(!R||!(S.fx.relmap||S.fx.popmap))return;let rel={};try{rel=JSON.parse(localStorage.getItem('nc.embassy.v1')||'{}').rel||{}}catch{}
 R.forEach((r,i)=>{paths[i].setAttribute('fill',S.fx.popmap?`hsl(30 90% ${85-Math.min(60,r.pop)}%)`:r.o===me?'#2563eb':`hsl(${60+(rel[r.o]||0)*.6} 75% 45%)`);paths[i].setAttribute('fill-opacity',.85)})}
const baseRender=render;render=function(){baseRender();tint();paint()};
function look(){style.textContent=CSS.base+Object.keys(S.fx).filter(k=>S.fx[k]&&CSS[k]).map(k=>CSS[k]).join('');mini.hidden=!S.fx.mini;over.innerHTML='';
 for(const[k,ch,num]of[['snow','❄',35],['rain','│',50],['clouds','☁',6]])if(S.fx[k])for(let i=0;i<num;i++)over.insertAdjacentHTML('beforeend',`<i style="left:${Math.random()*100}%;opacity:.5;font-size:${k==='clouds'?60:14}px;color:#cfe4ff;animation-duration:${k==='rain'?1:k==='snow'?8:30}s;animation-delay:-${Math.random()*30}s">${ch}</i>`)}
let ac;const beep=(f,d=.08,v=.05)=>{try{ac||=new AudioContext();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=v;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch{}};
setInterval(()=>{if(S.fx.music)beep([262,330,392,330][Date.now()/900%4|0],.5,.015)},900);
document.addEventListener('click',()=>S.fx.click&&beep(600,.04));
function toast(t){S.news=[`نوبت ${n(turn)}: ${t}`,...S.news].slice(0,20);if(!S.fx.toast)return say(t);const d=document.body.appendChild(Object.assign(document.createElement('div'),{textContent:t}));d.style.cssText='position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:999;background:#d6ad61;color:#111;padding:8px 16px;border-radius:10px';setTimeout(()=>d.remove(),2500);say(t)}
const btn=document.body.appendChild(Object.assign(document.createElement('button'),{className:'nfb',textContent:'✨ ۱۰۰ ایده'})),box=document.body.appendChild(Object.assign(document.createElement('div'),{className:'nx nf',hidden:true}));
let tab='اقتصاد';const b=(a,t,on,off)=>`<button data-f="${a}" ${on?'style="background:#2f8f6b"':''} ${off?'disabled':''}>${t}</button>`;
const chart=(k,col)=>{const h=S.hist.map(x=>x[k]),m=Math.max(1,...h);return`<svg viewBox="0 0 200 60" width="100%"><polyline fill="none" stroke="${col}" stroke-width="2" points="${h.map((v,i)=>`${i*200/Math.max(1,h.length-1)},${58-v/m*55}`).join(' ')}"/></svg>`};
function draw(){let h=[...Object.keys(G),'ظاهر','اطلاعات'].map(t=>b('tab:'+t,t,t===tab)).join('')+'<hr>';
 if(G[tab])h+=ALL.map((a,i)=>{if(a.c!==tab)return'';const[c,g,s,ar,p,t]=a.v;return b('g:'+i,`${S.own[i]?'✓ ':''}${a.name} (${n(c)})<br><small>${[[g,'طلا'],[s,'ثبات'],[ar,'سرباز'],[p,'جمعیت'],[t,'فناوری']].filter(x=>x[0]).map(x=>`${x[1]} ${x[0]>0?'+':'−'}${n(Math.abs(x[0]))}`).join(' ')}</small>`,S.own[i],S.own[i])}).join('');
 if(tab==='جهان')h+='<p>سطح سختی: '+['آسان','عادی','سخت'].map((t,i)=>b('lv:'+i,t,S.level===i)).join('')+`</p><p>مأموریت‌ها: ${[['۳ منطقه',mine().length>=3],['۱۰۰۰ طلا',N[me].gold>=1000],['۳ متحد',N[me].ally.size>=3],['۱۰ اقدام',Object.keys(S.own).length>=10]].map(([t,ok])=>(ok?'🏅':'▫️')+t).join(' · ')}</p>`;
 if(tab==='ظاهر')h+=Object.entries(V).map(([k,t])=>b('v:'+k,t,S.fx[k])).join('');
 if(tab==='اطلاعات'){const rank=[...new Set(R.map(r=>r.o))].map(o=>[o,R.filter(r=>r.o===o).reduce((s,r)=>s+r.a,0)]).sort((x,y)=>y[1]-x[1]).slice(0,5),i=target??sel??mine()[0];
  h+=`<p>اقتصاد (طلا)</p>${chart(0,'#ffd54a')}<p>ارتش</p>${chart(1,'#ff6b6b')}<p>رتبه‌بندی: ${rank.map(([o,a])=>`${D[o].name} ${n(a)}`).join('، ')}</p><p>کارت کشور: <img alt="" src="${D[R[i].o].flag}"> ${D[i].name} · جمعیت ${n(R[i].pop)} · ثبات ${n(R[i].st)}</p><p>📰 روزنامه و خط زمان</p>${S.news.map(x=>`<div>${x}</div>`).join('')||'خبری نیست.'}`}
 box.innerHTML=h}
btn.onclick=()=>{box.hidden=!box.hidden;if(!box.hidden)draw()};
box.onclick=e=>{const x=e.target.closest('[data-f]')?.dataset.f;if(!x)return;const[k,v]=x.split(':');
 if(k==='tab')tab=v;if(k==='lv')S.level=+v;if(k==='v'){S.fx[v]=!S.fx[v];look()}
 if(k==='g'&&!S.own[v]){const{name,v:[c,,s,a,p,t]}=ALL[v],m=mine();if(N[me].gold<c)return toast('طلا کافی نیست.');if(!m.length)return;N[me].gold-=c;if(name==='اوراق قرضه')N[me].gold+=300;if(name==='دریافت غرامت')N[me].gold+=150;
  S.own[v]=1;m.forEach(j=>R[j].st=Math.max(0,Math.min(100,R[j].st+s)));R[m[0]].a+=a;R[m[0]].pop+=p;N[me].tech=Math.min(5,N[me].tech+t);toast(`${name} اجرا شد.`)}
 save();render();draw()};
// [رویداد، اقدام محافظ، کاهش ثبات]
const EV=[['زلزله','مقاوم‌سازی زلزله',15],['خشکسالی','مقابله با خشکسالی',10],['بیماری فراگیر','آمادگی بیماری',12]];
setInterval(()=>{if(!R||turn===S.turn)return;if(turn<S.turn){S={...S,own:{},hist:[],news:[],turn};save();return}S.turn=turn;const m=mine();if(!m.length)return;
 ALL.forEach((a,i)=>{if(S.own[i])N[me].gold=Math.max(0,N[me].gold+a.v[1])});N[me].gold=Math.max(0,N[me].gold+[5,0,-5][S.level]);
 if(Math.random()<.08){const[t,guard,d]=EV[Math.random()*3|0],safe=ALL.some((a,i)=>a.name===guard&&S.own[i]);R[m[0]].st=Math.max(0,R[m[0]].st-(safe?2:d));toast(safe?`${t} مهار شد.`:`${t} به کشورت خسارت زد.`)}
 S.hist=[...S.hist,[N[me].gold,m.reduce((s,j)=>s+R[j].a,0)]].slice(-40);
 if(S.fx.season)view.style.filter=['hue-rotate(0deg)','saturate(1.5)','sepia(.4)','brightness(1.15) saturate(.6)'][turn%4];else view.style.filter='';
 if(S.fx.fade)svg.animate([{opacity:.4},{opacity:1}],{duration:500});if(S.fx.coins)for(let i=0;i<5;i++){const c=document.body.appendChild(Object.assign(document.createElement('div'),{textContent:'🪙'}));c.style.cssText=`position:fixed;top:40%;left:${40+i*5}%;z-index:999`;c.animate([{},{transform:'translateY(-150px)',opacity:0}],{duration:900}).onfinish=()=>c.remove()}
 if(S.fx.siren&&N[me].war.size){beep(700,.3);setTimeout(()=>beep(500,.3),300)}
 if(S.fx.mini){const g=mini.getContext('2d');g.clearRect(0,0,180,72);R.forEach((r,i)=>{g.fillStyle=r.o===me?'#2fdc7a':atWar(me,r.o)?'#f44':'#789';g.fillRect(D[i].x/10,D[i].y/10,3,3)})}
 save();render();if(!box.hidden&&tab==='اطلاعات')draw()},600);
look();setTimeout(()=>R&&render(),3000);
})();
