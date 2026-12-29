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
NC.Ledger=Ledger;
NC.Integration={
 bridges(){const map={industry:'NC_INDUSTRY_BRIDGE',economy:'NC_ECONOMY_BRIDGE',population:'NC_POPULATION_BRIDGE',utilities:'NC_UTILITIES_BRIDGE',infrastructure:'NC_INFRA_BRIDGE',companies:'NC_COMPANY_BRIDGE',government:'NC_GOVERNMENT_BRIDGE',culture:'NC_CULTURE_BRIDGE',diplomacy:'NC_DIPLOMACY_BRIDGE',un:'NC_UN_BRIDGE'};return Object.entries(map).map(([id,key])=>({id,available:!!g[key]}))},
 snapshot(){const ctx=g.NATIONCRAFT_MARKET_CONTEXT;try{return copy(ctx?.snapshot?.()||null)}catch(e){return null}},
 diagnostics(){return {ledger:Ledger.diagnostics(),bridges:this.bridges(),commandBus:NC.Commands?.diagnostics?.()||null}}
};
function boot(){Ledger.install();emit('integration:ready',NC.Integration.diagnostics());}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(window);
