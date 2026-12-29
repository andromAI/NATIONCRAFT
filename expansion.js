// بسته‌ی گسترش NATIONCRAFT: موشک و پدافند، سفارت، شرکت‌ها، بورس، پروژه‌های ملی و جلوه‌ها
(()=>{
const KEY='nc.expansion.v1',svg=document.getElementById('map');
const fresh=()=>({mis:0,ad:0,emb:[],cos:[],loan:0,proj:{},vis:{},turn:0,hist:[]});
let S;try{S={...fresh(),...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{S=fresh()}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const n=v=>Math.round(v).toLocaleString('fa-IR');
// [نام، هزینه، طلا، ثبات، سرباز، دفاع موشکی٪] — اثر هر نوبت
const PROJ=[['بزرگراه ملی',150,6,0,0,0],['راه‌آهن',180,8,0,0,0],['فرودگاه بین‌المللی',220,10,0,0,0],['پالایشگاه',260,14,-.3,0,0],['نیروگاه',200,9,.3,0,0],['سد بزرگ',190,7,.5,0,0],['منطقه آزاد',230,12,0,0,0],['معدن',140,7,-.2,0,0],['مزارع مکانیزه',130,5,.3,0,0],['پارک فناوری',300,15,0,0,0],['گردشگری',120,5,.4,0,0],['بانک مرکزی مدرن',240,11,.2,0,0],['شبکه ۵G',210,9,.2,0,0],['دانشگاه ملی',180,3,1,0,0],['بیمارستان‌ها',160,0,1.5,0,0],['مدرسه‌سازی',110,0,1,0,0],['ورزشگاه',100,1,.8,0,0],['موزه ملی',90,1,.6,0,0],['رسانه ملی',130,0,1.2,0,0],['پلیس نوین',150,0,1.4,0,0],['مسکن ملی',220,0,2,0,0],['آتش‌نشانی و امداد',80,0,.7,0,0],['مترو',200,4,1,0,0],['آب‌شیرین‌کن',170,3,.8,0,0],['دانشکده افسری',160,0,0,2,0],['کارخانه مهمات',190,0,-.2,3,0],['پایگاه هوایی',250,0,0,3,4],['ناوگان دریایی',280,2,0,3,0],['رادار سراسری',200,0,0,0,10],['سامانه هشدار زودهنگام',170,0,.2,0,8],['پناهگاه شهری',120,0,.6,0,3],['مرکز سایبری',210,4,0,1,5],['ماهواره ملی',350,8,.3,0,8]];
const enemy=()=>{const i=target??sel;return i!==null&&R[i].o!==me?i:null};
const pay=c=>{if(N[me].gold<c){say(`طلا کافی نیست (${n(c)} لازم است).`);return false}N[me].gold-=c;return true};
const fx=(t,a)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a)e.setAttribute(k,a[k]);e.style.pointerEvents='none';svg.appendChild(e);return e};
function boom(x,y,col,big){if(S.vis.nofx)return;const c=fx('circle',{cx:x,cy:y,r:1,fill:col});c.animate([{r:'1px',opacity:1},{r:big+'px',opacity:0}],{duration:700});setTimeout(()=>c.remove(),680);
if(!S.vis.noshake)document.getElementById('view').animate([{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'none'}],{duration:220})}
function fly(from,to,color,stop,done){const a=D[from],b=D[to],mx=(a.x+b.x)/2,my=Math.min(a.y,b.y)-80-Math.abs(a.x-b.x)/6;
const at=t=>[(1-t)**2*a.x+2*(1-t)*t*mx+t*t*b.x,(1-t)**2*a.y+2*(1-t)*t*my+t*t*b.y];
const trail=fx('polyline',{fill:'none',stroke:color,'stroke-width':1.5,'stroke-dasharray':'3 2',points:''}),head=fx('circle',{r:3,fill:'#fff',stroke:color,'stroke-width':2}),pts=[],t0=performance.now();let inter,end=false;
const step=now=>{const t=Math.min(stop,(now-t0)/1800),[x,y]=at(t);pts.push(x+','+y);trail.setAttribute('points',pts.join(' '));head.setAttribute('cx',x);head.setAttribute('cy',y);
if(stop<1&&t>stop-.3){const[ex,ey]=at(stop),k=Math.min(1,(t-stop+.3)/.3);inter||=fx('line',{stroke:'#5ef','stroke-width':2,x1:b.x,y1:b.y});inter.setAttribute('x2',b.x+(ex-b.x)*k);inter.setAttribute('y2',b.y+(ey-b.y)*k)}
if(t<stop&&!end)requestAnimationFrame(step);else{boom(x,y,stop<1?'#6ff':'#ff7a18',stop<1?18:30);head.remove();inter?.remove();setTimeout(()=>trail.remove(),600);done()}};requestAnimationFrame(step)}
function strike(from,to,attacker){const def=R[to].o===me?S.ad*18+defense():25+N[R[to].o].tech*9,hit=Math.random()*100>=Math.min(85,def);
try{const v=document.getElementById("view");v.scrollIntoView({block:"nearest"});v.scrollLeft=(D[from].x+D[to].x)/2*z-v.clientWidth/2;v.scrollTop=(D[from].y+D[to].y)/2*z-v.clientHeight/2}catch{}
fly(from,to,attacker===me?'#ffd54a':'#ff4d4d',hit?1:.72,()=>{if(hit){R[to].a=Math.max(1,R[to].a*.65);R[to].st=Math.max(0,R[to].st-12);say(`موشک به ${D[to].name} اصابت کرد.`)}else say(`پدافند موشک را بر فراز ${D[to].name} خنثی کرد.`);render()})}
const defense=()=>PROJ.reduce((s,p,i)=>s+(S.proj[i]?p[5]:0),0);
const ACT={
 build:['ساخت موشک (۱۲۰)',()=>pay(120)&&S.mis++],
 ad:['ارتقای پدافند (۱۶۰)',()=>{if(S.ad>=4)return say('پدافند در بالاترین سطح است.');if(pay(160))S.ad++}],
 fire:['🚀 شلیک موشک',()=>{const i=enemy();if(i===null||!atWar(me,R[i].o))return say('منطقه‌ی دشمنِ در جنگ را روی نقشه انتخاب کن.');if(!S.mis)return say('موشک نداری.');const from=R.findIndex(r=>r.o===me);if(from<0)return;S.mis--;strike(from,i,me)}],
 priv:['🏢 شرکت خصوصی در کشور منتخب (۲۰۰)',()=>{const i=enemy();if(i===null)return say('کشور مقصد را انتخاب کن.');if(atWar(me,R[i].o))return say('با دشمن نمی‌شود.');if(pay(200))S.cos.push({type:'خصوصی',at:i,cap:200,price:100,listed:false})}],
 state:['🏭 شرکت دولتی (۲۵۰)',()=>{const i=R.findIndex(r=>r.o===me);if(i>=0&&pay(250))S.cos.push({type:'دولتی',at:i,cap:250,price:100,listed:false})}],
 loan:['وام بانک جهانی +۳۰۰',()=>{if(S.loan)return say('اول وام قبلی را تسویه کن.');S.loan=360;N[me].gold+=300}],
 repay:['تسویه وام',()=>{if(S.loan&&pay(S.loan))S.loan=0}],
 aid:['کمک خارجی (۱۰۰)',()=>{const i=enemy();if(i===null)return say('کشور را انتخاب کن.');const o=R[i].o;if(pay(100)){N[me].war.delete(o);N[o].war.delete(me);say(`کمک به ${D[o].name} رسید و درگیری پایان یافت.`)}}],
 sanction:['تحریم',()=>{const i=enemy();if(i===null)return say('کشور را انتخاب کن.');const o=R[i].o;N[me].trade.delete(o);N[o].trade.delete(me);N[o].gold*=.8;say(`${D[o].name} تحریم شد.`)}],
 spy:['جاسوسی (۶۰)',()=>{const i=enemy();if(i===null)return say('کشور را انتخاب کن.');const o=R[i].o;if(pay(60))say(`${D[o].name}: طلا ${n(N[o].gold)}، فناوری ${n(N[o].tech)}، سرباز منطقه ${n(R[i].a)}`)}]};
delete ACT.fire; // Remove duplicate launch control from expansion menu.
// ---------- ظاهر ----------
const VIS={night:['شب نقشه','#map{filter:brightness(.65) saturate(1.3)}'],neon:['مرز نئون','#map path{stroke:#41f0ff}'],gold:['مرز طلایی','#map path{stroke:#e7bd5a}'],bold:['مرز ضخیم','#map path{stroke-width:1.8}'],old:['نقشه قدیمی','#map{filter:sepia(.75)}'],mono:['سیاه‌وسفید','#map{filter:grayscale(1)}'],vivid:['رنگ زنده','#map{filter:saturate(1.8) contrast(1.1)}'],ocean:['اقیانوس عمیق','#view{background:radial-gradient(#1d5a85,#041627)!important}'],grid:['شبکه مختصات','#map{background:repeating-linear-gradient(0deg,#ffffff12 0 1px,transparent 1px 60px),repeating-linear-gradient(90deg,#ffffff12 0 1px,transparent 1px 60px)}'],nonum:['پنهان‌کردن اعداد','#map text{display:none}'],big:['اعداد درشت','#map text{font-size:12px}'],pulse:['تپش انتخاب','#map path.sel{animation:ncp 1s infinite alternate}@keyframes ncp{to{stroke-width:5}}'],hover:['برجسته زیر موس','#map path:hover{stroke:#fff;stroke-width:2.5}'],glass:['پنل شیشه‌ای','.nx{backdrop-filter:blur(8px);background:#10243bcc!important}'],round:['دکمه‌های گرد','button{border-radius:999px!important}'],tall:['نقشه بلند','#view{height:75vh!important}'],font:['متن درشت','body{font-size:16px}'],cross:['نشانگر هدف‌گیری','#map path{cursor:crosshair}'],noshake:['بدون لرزش انفجار',''],nofx:['بدون نور انفجار','']};
const style=document.head.appendChild(document.createElement('style')),look=()=>style.textContent=Object.keys(S.vis).filter(k=>S.vis[k]&&VIS[k]).map(k=>VIS[k][1]).join('');
const css=document.head.appendChild(document.createElement('style'));css.textContent='.nxb{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:900;padding:10px 16px;border-radius:14px;background:#b7791f;color:#fff}.nx{position:fixed;left:8px;bottom:64px;z-index:901;width:min(440px,calc(100vw - 16px));max-height:65vh;overflow:auto;padding:10px;border:1px solid #d6ad61;border-radius:14px;background:#10243b;color:#e8eef5}.nx button{margin:3px}';
const btn=document.body.appendChild(Object.assign(document.createElement('button'),{className:'nxb',textContent:'⚡ امکانات تازه'})),box=document.body.appendChild(Object.assign(document.createElement('div'),{className:'nx',hidden:true}));
let tab='عملیات';const b=(a,t,on)=>`<button data-x="${a}" ${on?'style="background:#2f8f6b"':''}>${t}</button>`;
function draw(){let h=['عملیات','شرکت و بورس','پروژه‌ها','ظاهر'].map(t=>b('tab:'+t,t,t===tab)).join('')+'<hr>';
 if(tab==='عملیات')h+=`<p>موشک ${n(S.mis)} · پدافند سطح ${n(S.ad)} · دفاع ${n(Math.min(85,S.ad*18+defense()))}٪ · بدهی ${n(S.loan)}</p>`+Object.entries(ACT).map(([k,v])=>b('act:'+k,v[0])).join('');
 if(tab==='شرکت و بورس')h+=S.cos.map((c,i)=>`<p>شرکت ${c.type} در ${D[c.at].name} · سرمایه ${n(c.cap)} · ${c.listed?'سهم '+n(c.price):'خارج از بورس'}<br>${c.listed?b('div:'+i,'فروش ۱۰٪ سهام'):b('ipo:'+i,'عرضه در بورس')}${b('inv:'+i,'افزایش سرمایه (۱۰۰)')}${b('close:'+i,'انحلال')}</p>`).join('')||'<p>هنوز شرکتی نساخته‌ای.</p>';
 if(tab==='پروژه‌ها')h+=PROJ.map((p,i)=>b('p:'+i,`${S.proj[i]?'✓ ':''}${p[0]} (${n(p[1])})`,S.proj[i])).join('');
 if(tab==='ظاهر')h+=Object.entries(VIS).map(([k,v])=>b('v:'+k,v[0],S.vis[k])).join('');
 box.innerHTML=h}
btn.onclick=()=>{box.hidden=!box.hidden;draw()};
box.onclick=e=>{const x=e.target.dataset.x;if(!x)return;const[k,v]=x.split(':'),c=S.cos[v];
 if(k==='tab')tab=v;if(k==='act')ACT[v][1]();if(k==='p'&&!S.proj[v]&&pay(PROJ[v][1]))S.proj[v]=1;if(k==='v'){S.vis[v]=!S.vis[v];look()}
 if(k==='ipo'){c.listed=true;N[me].gold+=c.cap*.3;say('شرکت وارد بورس شد.')}if(k==='div'&&c.cap>40){N[me].gold+=c.cap*.1*c.price/100;c.cap*=.9}
 if(k==='inv'&&pay(100))c.cap+=100;if(k==='close'){N[me].gold+=c.cap*.5;S.cos.splice(v,1)}save();render();draw()};
// ---------- اثر هر نوبت ----------
setInterval(()=>{if(turn===S.turn)return;if(turn<S.turn){const vis=S.vis;S={...fresh(),vis};S.turn=turn;return save()}S.turn=turn;
 const mine=R.map((r,i)=>r.o===me?i:-1).filter(i=>i>=0);if(!mine.length)return;
 PROJ.forEach((p,i)=>{if(!S.proj[i])return;N[me].gold+=p[2];mine.forEach(j=>R[j].st=Math.max(0,Math.min(100,R[j].st+p[3])));R[mine[0]].a+=p[4]});
 S.cos=S.cos.filter(c=>{if(c.type==='خصوصی'&&atWar(me,R[c.at].o)){say(`شرکت تو در ${D[c.at].name} مصادره شد.`);return false}c.price=Math.max(20,c.price*(.9+Math.random()*.22));N[me].gold+=c.cap*(c.type==='دولتی'?.04:.06)*(c.listed?.7:1);return true});
 if(S.loan){N[me].gold=Math.max(0,N[me].gold-6)}
 const foes=[...N[me].war].filter(o=>R.some(r=>r.o===o));if(foes.length&&Math.random()<.25){const o=foes[Math.random()*foes.length|0];strike(R.findIndex(r=>r.o===o),mine[Math.random()*mine.length|0],o)}
 save();if(!box.hidden&&tab!=='ظاهر')draw()},500);
look();
})();
