(function(){
'use strict';
var $=function(id){return document.getElementById(id)},view=$('view'),svg=$('map');
if(!view||!svg||!Array.isArray(typeof D!=='undefined'?D:window.D)||!Array.isArray(typeof R!=='undefined'?R:window.R)||!Array.isArray(typeof N!=='undefined'?N:window.N))return;
var old=$('nc-live-map-tools');if(old)old.remove();
var NS='http://www.w3.org/2000/svg',countries=(typeof D!=='undefined'?D:window.D),regions=(typeof R!=='undefined'?R:window.R),nations=(typeof N!=='undefined'?N:window.N);
var layer='political',selected=null,query='',showCities=true,showRoutes=false,lastUpdate=0,overlay=null;
var layers=[
['political','مالکیت سیاسی'],['population','جمعیت'],['density','تراکم جمعیت'],['stability','ثبات اجتماعی'],['economy','خزانه و اقتصاد'],['industry','ظرفیت صنعتی'],['infrastructure','زیرساخت'],['resources','منابع طبیعی'],['energy','انرژی'],['water','آب'],['logistics','دسترسی و لجستیک'],['trade','تجارت'],['diplomacy','روابط دیپلماتیک'],['alliances','اتحادها'],['technology','فناوری'],['education','آموزش'],['health','سلامت'],['environment','محیط‌زیست'],['culture','فرهنگ'],['language','زبان'],['religion','ترکیب دینی'],['development','توسعه'],['crisis','وضعیت بحران'],['defense','شاخص دفاعی']];
var palette=['#8b2635','#b94b3d','#c77b3c','#c6a34a','#91a84b','#4c9a75','#348b9b','#3974a8','#5a5da0'];
function num(v){v=Number(v);return Number.isFinite(v)?v:0}
function fmt(v){return num(v).toLocaleString('fa-IR',{maximumFractionDigits:1})}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function owned(id){return regions.map(function(r,i){return r&&Number(r.o)===id?{r:r,i:i}:null}).filter(Boolean)}
function sum(items,fn){return items.reduce(function(a,x){return a+num(fn(x))},0)}
function avg(items,fn){return items.length?sum(items,fn)/items.length:0}
function worldGeo(){return window.NC_WORLD_GEOGRAPHY&&typeof window.NC_WORLD_GEOGRAPHY==='object'?window.NC_WORLD_GEOGRAPHY:{}}
function countryStats(id){
 var rs=owned(id),pop=sum(rs,function(x){return x.r.pop}),army=sum(rs,function(x){return x.r.a}),st=avg(rs,function(x){return x.r.st});
 var buildings={};rs.forEach(function(x){Object.keys(x.r.b||{}).forEach(function(k){buildings[k]=(buildings[k]||0)+num(x.r.b[k])})});
 var geo=worldGeo(),ps=(Array.isArray(geo.provinces)?geo.provinces:[]).filter(function(p){return p&&String(p.countryId)===String(countries[id].code||id)});
 var cities=(Array.isArray(geo.cities)?geo.cities:[]).filter(function(c){return c&&String(c.countryId)===String(countries[id].code||id)});
 var provincePop=sum(ps,function(p){return p.population}),cityPop=sum(cities,function(c){return c.population});
 return {id:id,regions:rs,population:pop,army:army,stability:st,treasury:num(nations[id]&&nations[id].gold),tech:num(nations[id]&&nations[id].tech),industry:num(buildings.market)+num(buildings.factory)*2+num(buildings.mine)*1.5,infrastructure:num(buildings.road)+num(buildings.port)*2+num(buildings.power)*2,buildings:buildings,provinces:ps,cities:cities,provincePopulation:provincePop,cityPopulation:cityPop,hasProvinceData:ps.length>0,hasCityData:cities.length>0};
}
function relations(id){
 var n=nations[id]||{},ally=n.ally&&typeof n.ally.has==='function'?n.ally.size:0,trade=n.trade&&typeof n.trade.has==='function'?n.trade.size:0,war=n.war&&typeof n.war.has==='function'?n.war.size:0;
 return {ally:ally,trade:trade,war:war};
}
function metric(id,s){
 var c=countries[id]||{},r=relations(id),g=worldGeo(),p=s.provinces;
 var avgField=function(k){return avg(p,function(x){return x[k]})};
 var direct={
 political:id,population:s.population,density:s.population/Math.max(1,num(c.w)*num(c.h)),stability:s.stability,economy:s.treasury+num(s.tech)*100,
 industry:s.industry,infrastructure:s.infrastructure,resources:avgField('resourceIndex'),energy:avgField('energyCapacity'),water:avgField('waterCapacity'),
 logistics:avgField('accessibility'),trade:r.trade,diplomacy:r.ally*2+r.trade-r.war*2,alliances:r.ally,technology:s.tech,
 education:avgField('education'),health:avgField('health'),environment:avgField('environment'),culture:avgField('cultureIndex'),
 language:avgField('languageIndex'),religion:avgField('religionIndex'),development:avgField('developmentIndex'),crisis:avgField('crisisIndex'),defense:s.army
 };
 var available={political:true,population:true,density:true,stability:true,economy:true,industry:true,infrastructure:true,resources:s.hasProvinceData,energy:s.hasProvinceData,water:s.hasProvinceData,logistics:s.hasProvinceData,trade:true,diplomacy:true,alliances:true,technology:true,education:s.hasProvinceData,health:s.hasProvinceData,environment:s.hasProvinceData,culture:s.hasProvinceData,language:s.hasProvinceData,religion:s.hasProvinceData,development:s.hasProvinceData,crisis:s.hasProvinceData,defense:true};
 return {value:num(direct[layer]),available:!!available[layer]};
}
function color(v,min,max){var t=clamp((v-min)/(max-min||1),0,1);return palette[Math.min(palette.length-1,Math.floor(t*(palette.length-1)))];}
function make(tag,attrs,parent){var e=document.createElementNS(NS,tag);Object.keys(attrs||{}).forEach(function(k){e.setAttribute(k,String(attrs[k]))});(parent||svg).appendChild(e);return e}
var root=document.createElement('section');root.id='nc-live-map-tools';
root.innerHTML='<header class="nlm-head"><div><strong>نقشه زنده جهان</strong><small>نمایش داده‌های جاری شبیه‌سازی · بدون ساخت آمار جعلی</small></div><span class="nlm-live"><i></i> همگام با بازی</span></header><div class="nlm-controls"><label>لایه اطلاعات<select id="nlm-layer"></select></label><label>جست‌وجوی کشور<input id="nlm-search" type="search" placeholder="نام یا کد کشور…"></label><button id="nlm-reset" type="button">بازنشانی نقشه</button></div><div id="nlm-legend" class="nlm-legend"></div><div id="nlm-summary" class="nlm-summary"></div><div class="nlm-focus" id="nlm-focus">برای دیدن جزئیات، یک کشور را انتخاب کن.</div><div class="nlm-detail"><div class="nlm-detail-head"><b>استان‌ها و شهرها</b><span id="nlm-geo-status">بررسی داده جغرافیایی…</span></div><div id="nlm-geo-list">برای نمایش مرزهای استانی، داده هندسه استان‌ها لازم است.</div><div class="nlm-detail-actions"><label><input id="nlm-cities" type="checkbox" checked> نمایش نشانگر شهرها</label><label><input id="nlm-routes" type="checkbox"> نمایش مسیرهای ثبت‌شده</label></div></div><div class="nlm-foot" id="nlm-foot"></div>';
var style=document.createElement('style');style.textContent='#nc-live-map-tools{margin:9px 10px;padding:13px;border:1px solid #345675;border-radius:15px;background:linear-gradient(145deg,#10243a,#0a1726);color:#eaf3fb;direction:rtl;box-shadow:0 10px 28px #0005;font-family:Tahoma,sans-serif}#nc-live-map-tools *{box-sizing:border-box}#nc-live-map-tools .nlm-head{display:flex;align-items:center;justify-content:space-between;gap:8px}#nc-live-map-tools strong{font-size:17px;color:#f3d28f}#nc-live-map-tools small{display:block;color:#9fb6ca;margin-top:4px;font-size:11px}.nlm-live{font-size:11px;color:#8de3b5;border:1px solid #286c50;border-radius:30px;padding:5px 9px;white-space:nowrap}.nlm-live i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#36d58a;box-shadow:0 0 9px #36d58a;margin-left:5px;animation:nlmPulse 1.5s infinite}@keyframes nlmPulse{50%{opacity:.35;transform:scale(.7)}}#nc-live-map-tools .nlm-controls{display:grid;grid-template-columns:1fr 1fr auto;gap:8px;margin:12px 0}#nc-live-map-tools label{display:grid;gap:5px;color:#afc4d7;font-size:11px}#nc-live-map-tools select,#nc-live-map-tools input[type=search],#nc-live-map-tools button{width:100%;min-width:0;border:1px solid #3b5a77;border-radius:8px;padding:8px;background:#172e45;color:#eef6ff;font:inherit}#nc-live-map-tools button{cursor:pointer;align-self:end}#nc-live-map-tools .nlm-legend{display:flex;gap:7px;flex-wrap:wrap;align-items:center;font-size:11px;color:#b8c9d8;margin:8px 0}.nlm-swatch{width:11px;height:11px;border-radius:3px;border:1px solid #ffffff55}.nlm-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:9px}.nlm-stat{padding:8px;border:1px solid #29445e;background:#142b42;border-radius:9px;min-width:0}.nlm-stat b{display:block;color:#f0d18e;font-size:15px;overflow-wrap:anywhere}.nlm-stat span{font-size:10px;color:#a9bfd1}.nlm-focus{margin-top:8px;padding:10px;border-radius:9px;background:#0c1c2c;color:#c6d6e5;font-size:12px;line-height:1.9}.nlm-detail{margin-top:8px;padding:10px;background:#102338;border:1px solid #29445e;border-radius:10px}.nlm-detail-head{display:flex;justify-content:space-between;gap:8px;align-items:center;color:#f1d18d;font-size:12px}.nlm-detail-head span{color:#9db4c8;font-size:10px}.nlm-detail-actions{display:flex;gap:15px;flex-wrap:wrap;margin-top:8px}.nlm-detail-actions label{display:flex!important;align-items:center;gap:5px}.nlm-geo-item{display:flex;justify-content:space-between;gap:10px;padding:7px 2px;border-bottom:1px solid #29445e;font-size:11px;color:#c6d6e5}.nlm-geo-item small{color:#9fb6ca}.nlm-foot{font-size:10px;color:#9bb1c5;line-height:1.8;margin-top:8px}#map path{transition:fill .3s,fill-opacity .3s,stroke .2s}#map path.nlm-match{stroke:#fff!important;stroke-width:2.7!important;filter:drop-shadow(0 0 5px #fff9)}#map .nlm-city{fill:#f6d58b;stroke:#10243a;stroke-width:1.5;pointer-events:none}#map .nlm-route{fill:none;stroke:#8bd9d0;stroke-width:1.5;stroke-dasharray:5 5;opacity:.8;pointer-events:none}@media(max-width:650px){#nc-live-map-tools{margin:6px;padding:9px}#nc-live-map-tools .nlm-controls{grid-template-columns:1fr 1fr}#nc-live-map-tools #nlm-reset{grid-column:1/-1}#nc-live-map-tools .nlm-summary{grid-template-columns:repeat(2,minmax(0,1fr))}}';document.head.appendChild(style);view.parentNode.insertBefore(root,view);
var layerSelect=$('nlm-layer');layers.forEach(function(x){layerSelect.add(new Option(x[1],x[0]))});
function findPath(id){return Array.prototype.find.call(svg.querySelectorAll('path'),function(p){return p.dataset&&p.dataset.country===String(id)})||svg.querySelectorAll('path')[countries.length+id]||null}
function mapPaths(){var all=Array.prototype.slice.call(svg.querySelectorAll('path'));return countries.map(function(c,id){return all.slice().reverse().find(function(p){return p.getAttribute('d')===c.d})||all[id+countries.length]||null})}
var countryPaths=mapPaths();
function getSelected(){if(selected!==null&&countries[selected])return selected;if(typeof window.target==='number'&&countries[window.target])return window.target;if(typeof window.sel==='number'&&countries[window.sel])return window.sel;return null}
function drawOverlays(){
 if(overlay)overlay.remove();overlay=document.createElementNS(NS,'g');overlay.setAttribute('id','nlm-overlays');svg.appendChild(overlay);
 var geo=worldGeo(),cities=Array.isArray(geo.cities)?geo.cities:[],routes=Array.isArray(geo.routes)?geo.routes:[],provinces=Array.isArray(geo.provinces)?geo.provinces:[];
 provinces.forEach(function(p){if(!p||typeof p.mapPath!=='string'||!p.mapPath.trim())return;var owner=countries.findIndex(function(c){return String(c.code||'')===String(p.countryId)});if(owner<0)return;var shape=make('path',{d:p.mapPath,fill:'none',stroke:selected===owner?'#f5d58c':'#dce8f2', 'stroke-width':selected===owner?1.35:.65,'stroke-opacity':selected===owner ? 0.9 : 0.45,'vector-effect':'non-scaling-stroke','pointer-events':'none'},overlay);shape.dataset.province=p.id||'';});
 if(showRoutes)routes.forEach(function(r){var a=r&&r.from,b=r&&r.to;if(!a||!b||!Number.isFinite(Number(a.x))||!Number.isFinite(Number(a.y))||!Number.isFinite(Number(b.x))||!Number.isFinite(Number(b.y)))return;make('path',{d:'M'+a.x+','+a.y+'L'+b.x+','+b.y,class:'nlm-route'},overlay)});
 if(showCities)cities.forEach(function(c){if(!c||!Number.isFinite(Number(c.x))||!Number.isFinite(Number(c.y)))return;make('circle',{cx:c.x,cy:c.y,r:c.capital?3.5:2,class:'nlm-city'},overlay)});
}
function renderGeo(id,s){
 var box=$('nlm-geo-list'),status=$('nlm-geo-status'),geo=worldGeo(),provinces=s?s.provinces:[],cities=s?s.cities:[];
 if(!s){status.textContent='کشوری انتخاب نشده';box.textContent='یک کشور را از نقشه انتخاب کن.';return}
 var allProv=Array.isArray(geo.provinces)?geo.provinces:[],allCities=Array.isArray(geo.cities)?geo.cities:[];
 status.textContent=provinces.length+' استان · '+cities.length+' شهر';
 if(!provinces.length&&!cities.length){box.innerHTML='<div class="nlm-foot">داده مستقل استان/شهر برای این کشور هنوز در مخزن جغرافیایی بازی ثبت نشده است. مناطق فعلی R در نسخه موجود، مرز استانی نیستند؛ بنابراین به‌عنوان استان واقعی نمایش داده نمی‌شوند.</div>';return}
 var rows=provinces.map(function(p){return '<div class="nlm-geo-item"><span>'+esc(p.name||p.id||'استان بدون نام')+'</span><small>جمعیت '+fmt(p.population)+' · ثبات '+fmt(p.stability)+'</small></div>'});
 cities.slice(0,30).forEach(function(c){rows.push('<div class="nlm-geo-item"><span>شهر: '+esc(c.name||c.id||'بدون نام')+(c.capital?' · پایتخت':'')+'</span><small>جمعیت '+fmt(c.population)+'</small></div>')});
 box.innerHTML=rows.join('')||'داده‌ای ثبت نشده است.';
}
function update(){
 countries=(typeof D!=='undefined'?D:window.D);regions=(typeof R!=='undefined'?R:window.R);nations=(typeof N!=='undefined'?N:window.N);
 if(!Array.isArray(countries)||!Array.isArray(regions)||!Array.isArray(nations))return;
 var data=countries.map(function(c,id){return {id:id,s:countryStats(id)}});
 var vals=data.map(function(x){return metric(x.id,x.s)}),available=vals.filter(function(x){return x.available}).map(function(x){return x.value});
 var min=available.length?Math.min.apply(null,available):0,max=available.length?Math.max.apply(null,available):1;
 countryPaths.forEach(function(p,id){if(!p)return;var m=vals[id],c=countries[id];p.dataset.country=String(id);if(layer==='political'){p.setAttribute('fill','hsl('+(id*47%360)+' 48% 43%)');p.setAttribute('fill-opacity','.86')}else if(m.available){p.setAttribute('fill',color(m.value,min,max));p.setAttribute('fill-opacity','.92')}else{p.setAttribute('fill','#526273');p.setAttribute('fill-opacity','.42')}p.classList.toggle('nlm-match',selected===id);p.setAttribute('aria-label',c.name||c.code||('Country '+id))});
 var active=data.filter(function(x){return x.s.regions.length}).length,pop=sum(data,function(x){return x.s.population}),selectedId=getSelected(),s=selectedId===null?null:data[selectedId].s;
 $('nlm-summary').innerHTML=[['کشورهای فعال',active],['جمعیت ثبت‌شده',fmt(pop)],['مناطق ثبت‌شده',regions.length],['زمان شبیه‌سازی','نوبت '+fmt(typeof turn!=='undefined'?turn:0)]].map(function(x){return '<div class="nlm-stat"><b>'+x[1]+'</b><span>'+x[0]+'</span></div>'}).join('');
 if(s){var rel=relations(selectedId),c=countries[selectedId];$('nlm-focus').innerHTML='<b>'+esc(c.name)+'</b> · کد '+esc(c.code||'—')+'<br>جمعیت ثبت‌شده: '+fmt(s.population)+' · مناطق تحت کنترل: '+fmt(s.regions.length)+' · ثبات میانگین: '+fmt(s.stability)+'٪<br>خزانه: '+fmt(s.treasury)+' · فناوری: '+fmt(s.tech)+' · ظرفیت صنعتی: '+fmt(s.industry)+' · زیرساخت: '+fmt(s.infrastructure)+'<br>روابط: '+rel.ally+' اتحاد · '+rel.trade+' شریک تجاری · '+rel.war+' تنش/جنگ ثبت‌شده';}else $('nlm-focus').textContent='برای دیدن جزئیات، یک کشور را انتخاب کن.';
 renderGeo(selectedId,s);
 var geo=worldGeo();$('nlm-foot').textContent='هندسه کشورها از نقشه پایه فعلی خوانده می‌شود. داده استانی/شهری و گراف مسیر فقط در صورت وجود رکورد معتبر NC_WORLD_GEOGRAPHY نمایش داده می‌شوند. لایه‌های فاقد منبع داده با رنگ خنثی مشخص‌اند.';
 var name=layers.find(function(x){return x[0]===layer})[1];$('nlm-legend').innerHTML=layer==='political'?'<span>هر رنگ نشان‌دهنده مالکیت یک کشور است.</span>':'<span>'+esc(name)+' · '+(available.length?'کمتر':'داده موجود نیست')+'</span>'+palette.map(function(c){return '<i class="nlm-swatch" style="background:'+c+'"></i>'}).join('')+'<span>بیشتر</span>'+(available.length< data.length?'<span>· خاکستری: داده پایه موجود نیست</span>':'');
 $('nlm-geo-status').title='استان ثبت‌شده: '+(Array.isArray(geo.provinces)?geo.provinces.length:0)+'، شهر ثبت‌شده: '+(Array.isArray(geo.cities)?geo.cities.length:0);
 drawOverlays();lastUpdate=Date.now();
}
layerSelect.addEventListener('change',function(e){layer=e.target.value;update()});
$('nlm-search').addEventListener('input',function(e){query=e.target.value.trim().toLocaleLowerCase('fa');if(!query){selected=null;update();return}var i=countries.findIndex(function(c){return String(c.name||'').toLocaleLowerCase('fa').indexOf(query)>=0||String(c.code||'').toLocaleLowerCase()===query});if(i>=0){selected=i;update();var c=countries[i],z=Number(window.z)||1;view.scrollTo({left:Math.max(0,c.x*z-view.clientWidth/2),top:Math.max(0,c.y*z-view.clientHeight/2),behavior:'smooth'})}});
$('nlm-reset').addEventListener('click',function(){selected=null;query='';$('nlm-search').value='';layer='political';layerSelect.value=layer;update();view.scrollTo({left:0,top:0,behavior:'smooth'})});
$('nlm-cities').addEventListener('change',function(e){showCities=e.target.checked;drawOverlays()});
$('nlm-routes').addEventListener('change',function(e){showRoutes=e.target.checked;drawOverlays()});
svg.addEventListener('click',function(e){var p=e.target.closest&&e.target.closest('path');if(!p)return;var id=Number(p.dataset.country);if(Number.isInteger(id)&&countries[id]){selected=id;$('nlm-search').value=countries[id].name||'';update()}});
var oldRender=window.render;if(typeof oldRender==='function'&&!oldRender.__nlmWrapped){var wrapped=function(){var out=oldRender.apply(this,arguments);update();return out};wrapped.__nlmWrapped=true;window.render=wrapped}
if(typeof window.MutationObserver==='function'){var observer=new MutationObserver(function(){var current=mapPaths();if(current.some(function(p,i){return p!==countryPaths[i]})){countryPaths=current;update()}});observer.observe(svg,{childList:true,subtree:true})}
update();window.NC_LIVE_MAP={refresh:update,setLayer:function(v){if(layers.some(function(x){return x[0]===v})){layer=v;layerSelect.value=v;update()}},focus:function(id){id=Number(id);if(countries[id]){selected=id;$('nlm-search').value=countries[id].name||'';update()}},diagnostics:function(){var g=worldGeo();return {countries:countries.length,regions:regions.length,provinces:Array.isArray(g.provinces)?g.provinces.length:0,cities:Array.isArray(g.cities)?g.cities.length:0,routes:Array.isArray(g.routes)?g.routes.length:0,layer:layer,focused:selected,availableLayers:layers.map(function(x){return x[0]})}}};
setInterval(function(){if(document.visibilityState!=='hidden')update()},2500);
})();