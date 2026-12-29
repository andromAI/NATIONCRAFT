// NATIONCRAFT industrial economy: resource extraction, utilities, processing and supply contracts.
(()=> {
'use strict';
const KEY='nc.industry.v1';
const root=document.createElement('section');
root.id='nc-industry';
const css=document.createElement('style');
css.textContent=`
#nc-industry{position:fixed;right:10px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:950;color:#eaf2fb;font:13px Tahoma}
#nci-open{background:#174b42;border:1px solid #48b99b;border-radius:12px;padding:11px 15px;color:white}
#nci-panel{position:absolute;right:0;bottom:52px;width:min(470px,calc(100vw - 20px));max-height:72vh;overflow:auto;background:#0d2032;border:1px solid #3c6a7b;border-radius:15px;padding:12px;box-shadow:0 16px 45px #000b}
#nci-panel h3{margin:4px 0 10px;color:#f1d18c}#nci-panel .nci-tabs{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}
#nci-panel button{background:#1b3b52;color:#fff;border:1px solid #456780;border-radius:8px;padding:7px 9px;margin:3px}
#nci-panel button:disabled{opacity:.4}#nci-panel .active{background:#8b682f}
#nci-panel .nci-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
#nci-panel .nci-card{background:#142e45;border:1px solid #2d506b;border-radius:10px;padding:9px;min-width:0}
#nci-panel small{color:#a9bfd3}#nci-panel b{color:#f2f6fa}#nci-panel select{max-width:100%;background:#0b1c2c;color:white;padding:7px;border:1px solid #456780;border-radius:8px}
#nci-panel .nci-row{display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid #29445c;padding:7px 0}
#nci-panel .nci-note{color:#a9bfd3;line-height:1.8;font-size:11px}
@media(max-width:480px){#nci-panel{max-height:68vh}#nci-panel .nci-grid{grid-template-columns:1fr 1fr}}
`;
document.head.append(css);document.body.append(root);
root.innerHTML='<button id="nci-open">🏭 اقتصاد صنعتی</button><div id="nci-panel" hidden></div>';
const $=id=>document.getElementById(id),fmt=x=>Math.floor(Number(x)||0).toLocaleString('fa-IR');
const fresh=()=>({nation:null,facilities:[],stock:{iron:0,steel:0,oil:0,fuel:0,gas:0,power:0,water:0,fridge:0},contracts:[],turn:-1,log:[]});
let S;try{S={...fresh(),...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{S=fresh()}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const resources={iron:'سنگ‌آهن',steel:'فولاد',oil:'نفت خام',fuel:'سوخت',gas:'گاز',power:'برق',water:'آب',fridge:'یخچال'};
const buildings=[
{id:'iron',name:'معدن آهن',cost:180,desc:'تولید سنگ‌آهن',out:'iron',qty:12},
{id:'oil',name:'چاه نفت',cost:230,desc:'استخراج نفت خام',out:'oil',qty:10},
{id:'gas',name:'میدان گازی',cost:210,desc:'استخراج گاز طبیعی',out:'gas',qty:12},
{id:'hydro',name:'نیروگاه برق‌آبی',cost:260,desc:'تولید برق و آب',out:'power',qty:16},
{id:'gasplant',name:'نیروگاه گازی',cost:290,desc:'مصرف گاز و تولید برق',out:'power',qty:24},
{id:'refinery',name:'پالایشگاه نفت',cost:340,desc:'تبدیل نفت خام به سوخت',out:'fuel',qty:8},
{id:'steel',name:'کارخانه فولاد',cost:320,desc:'تبدیل سنگ‌آهن به فولاد',out:'steel',qty:8},
{id:'appliance',name:'کارخانه لوازم خانگی',cost:430,desc:'تولید یخچال از فولاد و برق',out:'fridge',qty:4},
{id:'water',name:'تصفیه‌خانه آب',cost:190,desc:'تولید آب صنعتی',out:'water',qty:18}
];
const buyers=[{id:'samsung',name:'سامسونگ الکترونیکس',item:'fridge',qty:4,price:95},{id:'lg',name:'ال‌جی',item:'fridge',qty:3,price:88},{id:'steelbuyer',name:'شرکت خودروسازی بین‌المللی',item:'steel',qty:8,price:42},{id:'fuelbuyer',name:'شرکت حمل‌ونقل',item:'fuel',qty:8,price:35}];
let tab='overview';
function selected(){try{const i=(typeof target!=='undefined'&&target!==null)?target:((typeof sel!=='undefined')?sel:null);return Number.isInteger(i)&&R[i]&&R[i].o===me?i:null}catch{return null}}
function owned(){try{return R.map((r,i)=>r.o===me?i:-1).filter(i=>i>=0)}catch{return []}}
function spend(v){if(!N[me]||N[me].gold<v){say('طلای کافی برای این سرمایه‌گذاری نداری.');return false}N[me].gold-=v;return true}
function log(t){S.log.unshift({turn:typeof turn==='number'?turn:0,text:t});S.log=S.log.slice(0,8);say(t)}
function facilityCount(id){return S.facilities.filter(f=>f.type===id).length}
function build(id){const p=selected();if(p===null)return say('ابتدا یکی از مناطق متعلق به خودت را روی نقشه انتخاب کن.');const b=buildings.find(x=>x.id===id);if(!b)return;if(S.facilities.some(f=>f.type===id&&f.province===p))return say('از این ساختمان در این منطقه یکی ساخته شده است.');if(!spend(b.cost))return;S.facilities.push({type:id,province:p,level:1});log(b.name+' در '+D[p].name+' ساخته شد.');save();render()}
function produce(simDay){
 const stock=S.stock,fac=S.facilities;
 const count=id=>fac.filter(f=>f.type===id).length;
 const powerUse=(n)=>{let used=Math.min(stock.power,n);stock.power-=used;return used};
 fac.forEach(f=>{if(f.type==='iron')stock.iron+=12*f.level;if(f.type==='oil')stock.oil+=10*f.level;if(f.type==='gas')stock.gas+=12*f.level;if(f.type==='hydro'){stock.power+=16*f.level;stock.water+=5*f.level}if(f.type==='water')stock.water+=18*f.level});
 let gasPlants=count('gasplant');for(let i=0;i<gasPlants;i++){const used=Math.min(stock.gas,8);stock.gas-=used;stock.power+=used*2}
 for(let i=0;i<count('refinery');i++){const energy=powerUse(4);if(stock.oil>=8&&energy>=4){stock.oil-=8;stock.fuel+=8}}
 for(let i=0;i<count('steel');i++){const energy=powerUse(5);if(stock.iron>=8&&energy>=5){stock.iron-=8;stock.steel+=8}}
 for(let i=0;i<count('appliance');i++){const energy=powerUse(6);if(stock.steel>=4&&energy>=6){stock.steel-=4;stock.fridge+=4}}
 let earned=0;
 S.contracts=S.contracts.filter(c=>c.active);
 S.contracts.forEach(c=>{const have=stock[c.item]||0,deliver=Math.min(have,c.qty);if(deliver>0){stock[c.item]-=deliver;const money=deliver*c.price;N[me].gold+=money;earned+=money;c.delivered=(c.delivered||0)+deliver}});
 // Modest local sales for surplus raw resources; contracts remain the main industrial revenue.
 ['iron','oil','gas','water','power'].forEach(k=>{const excess=Math.max(0,stock[k]-40);if(excess){const q=Math.min(10,excess);stock[k]-=q;N[me].gold+=q*2;earned+=q*2}});
 Object.keys(stock).forEach(k=>stock[k]=Math.max(0,Math.min(999999,stock[k])));
 if(earned>0)S.log.unshift({turn:simDay,text:'درآمد فروش و قراردادهای صنعتی: '+fmt(earned)+' طلا'});
}
function addContract(id){const b=buyers.find(x=>x.id===id);if(!b)return;if(S.contracts.some(c=>c.buyer===id&&c.active))return say('قرارداد فعالی با این خریدار داری.');S.contracts.push({...b,active:true,delivered:0});log('قرارداد تأمین با '+b.name+' ثبت شد.');save();render()}
function render(){
 const panel=$('nci-panel');if(!panel||panel.hidden)return;
 const p=selected(),pname=p===null?'منطقه‌ای انتخاب نشده':D[p].name;
 const nav=[['overview','نمای کلی'],['build','ساخت‌وساز'],['contracts','قراردادها'],['stock','انبار'],['log','گزارش‌ها']];
 let h='<h3>🏭 اقتصاد صنعتی و زنجیره تأمین</h3><div class="nci-tabs">'+nav.map(([k,t])=>'<button data-tab="'+k+'" class="'+(tab===k?'active':'')+'">'+t+'</button>').join('')+'</div>';
 h+='<p class="nci-note">منطقه انتخابی: <b>'+pname+'</b> · ساختمان‌ها فقط در مناطق خودت ساخته می‌شوند. تولید در هر روز شبیه‌سازی و فقط هنگام فعال‌بودن ساعت مرکزی محاسبه می‌شود.</p>';
 if(tab==='overview'){
  h+='<div class="nci-grid">'+Object.entries(resources).map(([k,v])=>'<div class="nci-card"><small>'+v+'</small><br><b>'+fmt(S.stock[k])+'</b></div>').join('')+'</div>';
  h+='<p>تعداد تأسیسات: <b>'+fmt(S.facilities.length)+'</b> · قراردادهای فعال: <b>'+fmt(S.contracts.length)+'</b></p>';
  h+='<p class="nci-note">برای تولید یخچال: معدن آهن ← کارخانه فولاد ← نیروگاه برق ← کارخانه لوازم خانگی ← قرارداد فروش.</p>';
 }
 if(tab==='build')h+='<div class="nci-grid">'+buildings.map(b=>'<div class="nci-card"><b>'+b.name+'</b><p class="nci-note">'+b.desc+' · طلا '+fmt(b.cost)+'</p><button data-build="'+b.id+'" '+(p===null?'disabled':'')+'>ساخت</button><small> ساخته‌شده: '+facilityCount(b.id)+'</small></div>').join('')+'</div>';
 if(tab==='contracts')h+='<h4>قراردادهای پیشنهادی</h4>'+buyers.map(b=>'<div class="nci-row"><span><b>'+b.name+'</b><br><small>خرید '+b.qty+' واحد '+resources[b.item]+' در هر روز شبیه‌سازی · هر واحد '+fmt(b.price)+' طلا</small></span><button data-contract="'+b.id+'">ثبت قرارداد</button></div>').join('')+'<h4>قراردادهای فعال</h4>'+(S.contracts.map(c=>'<div class="nci-row">'+c.name+' · تحویل تجمعی '+fmt(c.delivered||0)+' واحد <button data-cancel="'+c.buyer+'">لغو</button></div>').join('')||'قرارداد فعالی وجود ندارد.');
 if(tab==='stock')h+='<div class="nci-grid">'+Object.entries(resources).map(([k,v])=>'<div class="nci-card">'+v+'<br><b>'+fmt(S.stock[k])+'</b></div>').join('')+'</div>';
 if(tab==='log')h+=S.log.map(x=>'<div class="nci-row"><small>نوبت '+fmt(x.turn)+'</small><span>'+x.text+'</span></div>').join('')||'هنوز گزارشی ثبت نشده است.';
 panel.innerHTML=h;
}
$('nci-open').onclick=()=>{$('nci-panel').hidden=!$('nci-panel').hidden;render()};
$('nci-panel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.tab)tab=b.dataset.tab;else if(b.dataset.build)build(b.dataset.build);else if(b.dataset.contract)addContract(b.dataset.contract);else if(b.dataset.cancel){S.contracts=S.contracts.filter(c=>c.buyer!==b.dataset.cancel);log('قرارداد لغو شد.');save()}render()});
if(S.nation!==null&&typeof me!=='undefined'&&S.nation!==me){S=fresh()}
if(typeof me!=='undefined')S.nation=me;
save();

// Engine bridge: production is scheduled centrally (one simulation day = 1,440 simulation minutes).
// It deliberately reuses the existing industrial rules during this migration stage.
let engineRegistered=false;
function runEngineProduction(context){
 if(typeof me!=='number'||typeof N==='undefined'||!N[me]||typeof N[me].gold!=='number')return;
 if(S.nation!==null&&S.nation!==me)S=fresh();
 S.nation=me;
 if(!owned().length)return;
 const simDay=Math.floor(context.simMinutes/1440);
 produce(simDay);
 S.turn=simDay;
 S.lastSimMinutes=context.simMinutes;
 save();
 if(!$('nci-panel').hidden)render();
}
window.NC_INDUSTRY_BRIDGE={
 register(engine){
  if(engineRegistered)return false;
  if(!engine?.Scheduler?.register)return false;
  engine.Scheduler.register({id:'industry.production',intervalMinutes:1440,priority:30,run:runEngineProduction});
  engineRegistered=true;
  return true;
 },
 diagnostics(){return {registered:engineRegistered,facilities:S.facilities.length,contracts:S.contracts.filter(c=>c.active).length,stock:{...S.stock},lastSimMinutes:S.lastSimMinutes??0}}
};
})();
