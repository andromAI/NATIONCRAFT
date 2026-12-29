/* Central integration layer: one treasury transaction gateway and shared diagnostics. */
(function(g){
'use strict';
const NC=g.NC=g.NC||{},entries=[],seen=new Map(),MAX=1000;
let baseAdjust=null,installed=false,seq=0;
const num=v=>Number.isFinite(Number(v))?Number(v):0;
const copy=v=>v==null?v:JSON.parse(JSON.stringify(v));
function emit(type,payload){NC.Events?.emit?.(type,payload);}
const Ledger={
 install(){
  const ctx=g.NATIONCRAFT_MARKET_CONTEXT;
  if(!ctx||typeof ctx.adjustTreasury!=='function')return false;
  if(installed)return true;
  baseAdjust=ctx.adjustTreasury.bind(ctx);
  ctx.adjustTreasury=(id,delta,meta={})=>this.adjust(id,delta,meta);
  installed=true;return true;
 },
 adjust(id,delta,meta={}){
  id=Number(id);delta=Number(delta);
  if(!Number.isInteger(id)||!g.N?.[id]||!Number.isFinite(delta)||delta===0)return {ok:false,reason:'تراکنش نامعتبر است.'};
  const key=String(meta.idempotencyKey||'');
  if(key&&seen.has(key))return {...seen.get(key),duplicate:true};
  const before=num(g.N[id].gold);
  if(delta<0&&before+delta<0)return {ok:false,reason:'موجودی خزانه کافی نیست.'};
  if(typeof baseAdjust!=='function'&&!this.install())return {ok:false,reason:'درگاه خزانه آماده نیست.'};
  const result=baseAdjust(id,delta);
  if(result===false)return {ok:false,reason:'تغییر خزانه توسط بازی رد شد.'};
  const after=num(g.N[id].gold);
  if(Math.abs(after-before-delta)>.000001)return {ok:false,reason:'مقدار تراکنش با تغییر خزانه تطبیق ندارد.'};
  const row={id:'ledger-'+(++seq),countryId:id,delta,before,after,reason:String(meta.reason||'تراکنش بازی'),source:String(meta.source||'legacy-adapter'),at:Date.now(),simMinute:num(NC.Clock?.getState?.().simMinutes),idempotencyKey:key||null};
  entries.push(row);if(entries.length>MAX)entries.shift();if(key){seen.set(key,row);if(seen.size>MAX)seen.delete(seen.keys().next().value);}
  emit('treasury:changed',copy(row));return {ok:true,...copy(row)};
 },
 account(id){
  id=Number(id);const target=g.N?.[id];if(!target)return null;const self=this;
  return new Proxy(target,{get(obj,key){return key==='gold'?num(g.N?.[id]?.gold):Reflect.get(obj,key)},set(obj,key,value){if(key!=='gold')return Reflect.set(obj,key,value);const next=Number(value),current=num(g.N?.[id]?.gold);if(!Number.isFinite(next))return false;const r=self.adjust(id,next-current,{reason:'تغییر موجودی از سازگارساز حساب',source:'account-proxy'});return !!r.ok;}});
 },
 history(id){return entries.filter(x=>id===undefined||x.countryId===Number(id)).map(copy)},
 diagnostics(){return {installed,transactions:entries.length,countriesWithTreasury:Array.isArray(g.N)?g.N.filter(Boolean).length:0,last:entries.length?copy(entries[entries.length-1]):null}},
};
const resourceJournal=[];let resourceSeq=0;
const Resources={
 stock(){const d=g.NC_INDUSTRY_BRIDGE?.diagnostics?.();return copy(d?.stock||{})},
 prices(){const d=g.NC_INDUSTRY_BRIDGE?.diagnostics?.();return copy(d?.prices||{})},
 consume(items,meta={}){
  const bridge=g.NC_INDUSTRY_BRIDGE;if(!bridge?.consumeResources)return {ok:false,reason:'انبار مرکزی آماده نیست.'};
  const clean={};for(const [k,v] of Object.entries(items||{})){const q=Number(v);if(!Number.isFinite(q)||q<0)return {ok:false,reason:'مقدار منبع نامعتبر است.'};if(q)clean[k]=q;}
  if(!bridge.consumeResources(clean))return {ok:false,reason:'موجودی کافی نیست.'};
  const row={id:'resource-'+(++resourceSeq),action:'consume',items:clean,source:String(meta.source||'system'),reason:String(meta.reason||'مصرف منابع'),simMinute:num(NC.Clock?.getState?.().simMinutes)};resourceJournal.push(row);if(resourceJournal.length>MAX)resourceJournal.shift();emit('resources:changed',copy(row));return {ok:true,transaction:copy(row),stock:this.stock()};
 },
 add(items,meta={}){
  const bridge=g.NC_INDUSTRY_BRIDGE;if(!bridge?.addResources)return {ok:false,reason:'انبار مرکزی آماده نیست.'};
  const clean={};for(const [k,v] of Object.entries(items||{})){const q=Number(v);if(!Number.isFinite(q)||q<0)return {ok:false,reason:'مقدار منبع نامعتبر است.'};if(q)clean[k]=q;}
  if(!bridge.addResources(clean))return {ok:false,reason:'افزودن منابع انجام نشد.'};
  const row={id:'resource-'+(++resourceSeq),action:'add',items:clean,source:String(meta.source||'system'),reason:String(meta.reason||'افزودن منابع'),simMinute:num(NC.Clock?.getState?.().simMinutes)};resourceJournal.push(row);if(resourceJournal.length>MAX)resourceJournal.shift();emit('resources:changed',copy(row));return {ok:true,transaction:copy(row),stock:this.stock()};
 },
 import(item,quantity,unitPrice,meta={}){
  const bridge=g.NC_INDUSTRY_BRIDGE;if(!bridge?.trade)return {ok:false,reason:'بازار منابع آماده نیست.'};
  const result=bridge.trade({side:'import',item,quantity,unitPrice});if(!result?.ok)return result;
  const row={id:'resource-'+(++resourceSeq),action:'import',items:{[item]:Number(quantity)},cost:Number(quantity)*Number(unitPrice),source:String(meta.source||'system'),reason:String(meta.reason||'واردات منابع'),simMinute:num(NC.Clock?.getState?.().simMinutes)};resourceJournal.push(row);if(resourceJournal.length>MAX)resourceJournal.shift();emit('resources:changed',copy(row));return {ok:true,transaction:copy(row),stock:this.stock()};
 },
 history(){return resourceJournal.map(copy)},
 diagnostics(){return {available:!!g.NC_INDUSTRY_BRIDGE,stock:this.stock(),prices:this.prices(),transactions:resourceJournal.length,last:resourceJournal.length?copy(resourceJournal[resourceJournal.length-1]):null}}
};
NC.Ledger=Ledger;
NC.Resources=Resources;
let societyDay=-1,societyLast=null;
function integrateSociety(ctx){
 const day=Math.floor(num(ctx?.simMinutes)/1440);if(day<=societyDay)return;
 const id=Number.isInteger(g.me)?g.me:0,pop=g.NC_POPULATION_BRIDGE?.aggregate?.(id),util=g.NC_UTILITIES_BRIDGE?.diagnostics?.(),economy=g.NC_ECONOMY_BRIDGE,industry=g.NC_INDUSTRY_BRIDGE?.diagnostics?.();
 if(!pop||!util)return;
 const utilityReliability=(num(util.power?.reliability)+num(util.water?.reliability))/2;
 const serviceAccess=(num(pop.food)+num(pop.water)+num(pop.electricity)+num(pop.health)+num(pop.education)+num(pop.transport))/6;
 const metrics={population:num(pop.population),employmentRate:num(pop.employmentRate),unemploymentRate:num(pop.unemploymentRate),poverty:num(pop.poverty),satisfaction:num(pop.satisfaction),qualityOfLife:num(pop.qualityOfLife),serviceAccess,utilityReliability,powerReliability:num(util.power?.reliability),waterReliability:num(util.water?.reliability),gdp:num(economy?.accounts?.(id)?.nominalGDP),taxRevenue:num(economy?.fiscal?.(id)?.revenue),industrialFacilities:num(industry?.active)};
 const gov=g.NC_GOVERNMENT_BRIDGE?.recordOutcomes?.(id,metrics,day);
 const cult=g.NC_CULTURE_BRIDGE?.recordOutcomes?.(id,{...metrics,governmentTrust:num(g.NC_GOVERNMENT_BRIDGE?.get?.(id)?.trust)},day);
 societyDay=day;societyLast={day,countryId:id,metrics,government:gov,culture:cult};
 emit("society:daily",copy(societyLast));
}
NC.Society={step:integrateSociety,diagnostics(){return copy(societyLast||{day:societyDay,ready:false})}};
NC.Integration={
 register(){if(NC.Scheduler&&!NC.Scheduler.list().some(x=>x.id==="integration.society"))NC.Scheduler.register({id:"integration.society",intervalMinutes:1440,priority:95,run:integrateSociety});Ledger.install();return true},
 bridges(){const map={industry:'NC_INDUSTRY_BRIDGE',economy:'NC_ECONOMY_BRIDGE',population:'NC_POPULATION_BRIDGE',utilities:'NC_UTILITIES_BRIDGE',infrastructure:'NC_INFRA_BRIDGE',companies:'NC_COMPANY_BRIDGE',government:'NC_GOVERNMENT_BRIDGE',culture:'NC_CULTURE_BRIDGE',diplomacy:'NC_DIPLOMACY_BRIDGE',un:'NC_UN_BRIDGE'};return Object.entries(map).map(([id,key])=>({id,available:!!g[key]}))},
 snapshot(){const ctx=g.NATIONCRAFT_MARKET_CONTEXT;try{return copy(ctx?.snapshot?.()||null)}catch(e){return null}},
 diagnostics(){return {ledger:Ledger.diagnostics(),resources:Resources.diagnostics(),society:NC.Society?.diagnostics?.()||null,bridges:this.bridges(),commandBus:NC.Commands?.diagnostics?.()||null}}
};
function boot(){Ledger.install();emit('integration:ready',NC.Integration.diagnostics());}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(window);
