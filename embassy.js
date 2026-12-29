// سفارتخانه و روابط کشورها
(()=>{
const KEY='nc.embassy.v1',fresh=()=>({rel:{},emb:{},pact:{},visa:{},sent:{},used:{},turn:0,me:null});
let S=fresh();try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')};for(const o of JSON.parse(localStorage.getItem('nc.expansion.v1')||'{}').emb||[])S.emb[o]=1}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}},n=v=>Math.round(v).toLocaleString('fa-IR');
const rel=o=>S.rel[o]||0,move=(o,d)=>S.rel[o]=Math.max(-100,Math.min(100,rel(o)+d));
const lands=o=>R.map((r,i)=>r.o===o?i:-1).filter(i=>i>=0);
const label=v=>v>=60?'دوست نزدیک':v>=25?'دوستانه':v>-20?'عادی':v>-50?'سرد':'خصمانه';
const trade=(o,on)=>{for(const[a,b]of[[me,o],[o,me]])N[a].trade[on?'add':'delete'](b)};
const ally=o=>{N[me].ally.add(o);N[o].ally.add(me)};
// [کلید، نام، هزینه، حداقل رابطه، تغییر رابطه، اثر]
const A=[
['emigrate','✈️ فرستادن مهاجر',20,-10,8,(o,m,t)=>{if(R[m].pop<6)return 'جمعیت کافی نیست.';R[m].pop-=4;R[t].pop+=4;S.sent[o]=(S.sent[o]||0)+1}],
['immigrate','🛬 پذیرش مهاجر',40,-10,6,(o,m,t)=>{R[t].pop=Math.max(1,R[t].pop-3);R[m].pop+=3;R[m].st=Math.max(0,R[m].st-3)}],
['culture','🎭 تبادل فرهنگی',60,-30,10,(o,m)=>{R[m].st=Math.min(100,R[m].st+3)}],
['students','🎓 اعزام دانشجو',70,0,7,()=>{if(Math.random()<.2&&N[me].tech<5)N[me].tech++}],
['visit','🤝 دیدار رسمی',80,-50,12],
['gift','🎁 هدیه دیپلماتیک',100,-100,15,o=>{N[o].gold+=60}],
['delegation','💼 هیئت تجاری',50,0,6,o=>trade(o,true)],
['visa','🛂 لغو روادید',60,25,8,o=>{S.visa[o]=1}],
['health','🏥 کمک پزشکی',90,-60,14,(o,m,t)=>{R[t].st=Math.min(100,R[t].st+10)}],
['pact','🕊 پیمان عدم تجاوز',80,25,5,o=>{S.pact[o]=1}],
['drill','🎖 رزمایش مشترک',120,40,6,(o,m)=>{R[m].a+=6}],
['ally','🛡 پیمان اتحاد',150,55,10,o=>ally(o)],
['protest','📜 یادداشت اعتراض',0,-100,-10],
['recall','↩️ احضار سفیر',0,-100,-18,o=>{trade(o,false)}],
['expel','⛔ اخراج دیپلمات‌ها',0,-100,-35,o=>{delete S.emb[o];delete S.pact[o];delete S.visa[o];trade(o,false);N[me].ally.delete(o);N[o].ally.delete(me)}]];
const css=document.head.appendChild(document.createElement('style'));css.textContent='.ebb{position:fixed;left:170px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:900;padding:10px 16px;border-radius:14px;background:#2563a8;color:#fff}.eb{bottom:64px}.eb select{width:100%;margin-bottom:6px}.eb meter{width:100%}';
const btn=document.body.appendChild(Object.assign(document.createElement('button'),{className:'ebb',textContent:'🏛 سفارتخانه'})),box=document.body.appendChild(Object.assign(document.createElement('div'),{className:'nx eb',hidden:true}));
let cur=null;
function draw(){const others=[...new Set(R.map(r=>r.o))].filter(o=>o!==me).sort((a,b)=>D[a].name.localeCompare(D[b].name,'fa'));if(!others.includes(cur))cur=others[0];const o=cur,war=atWar(me,o);
let h=`<b>سفارتخانه</b><select aria-label="کشور">${others.map(c=>`<option value="${c}" ${c===o?'selected':''}>${S.emb[c]?'🏛 ':''}${D[c].name}</option>`).join('')}</select><div>رابطه: ${n(rel(o))} (${label(rel(o))})${war?' · در جنگ':''}${S.pact[o]?' · عدم تجاوز':''}${allied(me,o)?' · متحد':''}</div><meter min="-100" max="100" low="-20" high="25" optimum="100" value="${rel(o)}"></meter>`;
if(!S.emb[o])h+=`<button data-e="open" ${war?'disabled':''}>ساخت سفارت (۱۴۰)</button>`;
else h+=A.map(([k,t,c,min])=>`<button data-e="${k}" ${war||rel(o)<min||N[me].gold<c||S.used[o+k]===turn?'disabled':''} title="حداقل رابطه ${n(min)}">${t}${c?` (${n(c)})`:''}</button>`).join('');
box.innerHTML=h}
btn.onclick=()=>{box.hidden=!box.hidden;const i=target??sel;if(i!==null&&R[i].o!==me)cur=R[i].o;if(!box.hidden)draw()};
box.onchange=e=>{cur=+e.target.value;draw()};
box.onclick=e=>{const k=e.target.dataset.e;if(!k)return;const o=cur,m=lands(me)[0],t=lands(o)[0];if(m===undefined||t===undefined)return;
if(k==='open'){if(N[me].gold<140)return say('طلا کافی نیست.');N[me].gold-=140;S.emb[o]=1;move(o,10);say(`سفارت در ${D[o].name} باز شد.`)}
else{const a=A.find(x=>x[0]===k),err=a[5]?.(o,m,t);if(typeof err==='string')return say(err);N[me].gold-=a[2];move(o,a[4]);S.used[o+k]=turn;say(`${a[1]} — ${D[o].name}: رابطه ${n(rel(o))}`)}
save();render();draw()};
// کشورهای دوست یا دارای پیمان حمله نمی‌کنند.
const baseAttack=attack;attack=function(from,to){const a=R[from]?.o,b=R[to]?.o;if(b===me&&a!==me&&(S.pact[a]||rel(a)>=60))return;baseAttack(from,to)};
setInterval(()=>{if(!R)return;if(S.me!==me||turn<S.turn){if(S.me!==null){S=fresh()}S.me=me;S.turn=turn;return save()}if(turn===S.turn)return;S.turn=turn;
for(const o of new Set(R.map(r=>r.o))){if(o===me)continue;
if(atWar(me,o)){S.rel[o]=Math.min(rel(o),-60);delete S.pact[o];delete S.emb[o];continue}
if(S.emb[o]){N[me].gold+=(S.sent[o]||0)*1.5+(S.visa[o]?3:0)}else if(rel(o))move(o,-Math.sign(rel(o)));
if(rel(o)>=30&&Math.random()<.1)trade(o,true);
if(rel(o)>=70&&!allied(me,o)&&Math.random()<.08){ally(o);say(`${D[o].name} به‌خاطر دوستی، متحد تو شد.`)}
if(rel(o)<=-20)trade(o,false);
if(rel(o)<=-50&&!S.pact[o]&&Math.random()<.05)declare(o,me)}
save();if(!box.hidden&&document.activeElement?.tagName!=='SELECT')draw()},500);
})();
