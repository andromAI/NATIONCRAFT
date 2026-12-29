(function(g){
  const NC=g.NC=g.NC||{};
  let booted=false,loading=false,stepsSinceSnapshot=0;
  function refreshLegacy(){const adapter=NC.Adapters?.Legacy;if(adapter?.available())NC.World.refresh(adapter.read());}
  function onStep(step){
    NC.World.updateClock(NC.Clock.getState());
    NC.Scheduler.step({...step,world:NC.World.getState(),mode:"observation"});
    stepsSinceSnapshot++;
    if(stepsSinceSnapshot>=60){refreshLegacy();stepsSinceSnapshot=0;}
    NC.Events.emit("engine:step",{tick:step.tick,simMinutes:step.simMinutes});
  }
  function bootNow(){
    if(booted)return NC.Engine.status();
    booted=true;loading=false;
    refreshLegacy();
    try{g.NC_INDUSTRY_BRIDGE?.register(NC);}catch(error){NC.Events.emit("system:error",{id:"industry.registration",message:error?.message||String(error)});}
    try{g.NC_ECONOMY_BRIDGE?.register(NC);}catch(error){NC.Events.emit("system:error",{id:"economy.registration",message:error?.message||String(error)});}
    try{g.NC_POPULATION_BRIDGE?.register(NC);}catch(error){NC.Events.emit("system:error",{id:"population.registration",message:error?.message||String(error)});}
    try{g.NC_UTILITIES_BRIDGE?.register(NC);}catch(error){NC.Events.emit("system:error",{id:"utilities.registration",message:error?.message||String(error)});}
    try{g.NC_INFRA_BRIDGE?.register(NC);}catch(error){NC.Events.emit("system:error",{id:"infrastructure.registration",message:error?.message||String(error)});}
    try{g.NC_COMPANY_BRIDGE?.register(NC);}catch(error){NC.Events.emit("system:error",{id:"companies.registration",message:error?.message||String(error)});}
    try{g.NC_GOVERNMENT_BRIDGE?.register(NC);}catch(error){NC.Events.emit("system:error",{id:"government.registration",message:error?.message||String(error)});}
    try{g.NC_CULTURE_BRIDGE?.register(NC);}catch(error){NC.Events.emit("system:error",{id:"culture.registration",message:error?.message||String(error)});}
    try{g.NC_DIPLOMACY_BRIDGE?.register(NC);}catch(error){NC.Events.emit("system:error",{id:"diplomacy.registration",message:error?.message||String(error)});}
    try{g.NC_UN_BRIDGE?.register(NC);}catch(error){NC.Events.emit("system:error",{id:"un.registration",message:error?.message||String(error)});}
    try{NC.Integration?.register?.();}catch(error){NC.Events.emit("system:error",{id:"integration.registration",message:error?.message||String(error)});}
    NC.Clock.start(onStep);
    NC.Events.emit("engine:ready",{version:NC.Engine.version,mode:"observation"});
    return NC.Engine.status();
  }
  function boot(){
    if(booted)return NC.Engine.status();
    if(g.NC_ECONOMY_BRIDGE)return bootNow();
    if(loading)return {booted:false,loading:true,version:NC.Engine.version};
    loading=true;
    const script=document.createElement("script");
    script.src="./economy.js";
    script.onload=()=>bootNow();
    script.onerror=()=>{loading=false;NC.Events.emit("system:error",{id:"economy.load",message:"economy.js failed to load"});bootNow();};
    document.head.appendChild(script);
    return {booted:false,loading:true,version:NC.Engine.version};
  }
  NC.Engine={
    version:"0.2.0",
    boot,
    refresh(){refreshLegacy();return NC.World.getState();},
    status(){return {booted,loading,version:this.version,mode:"observation",clock:NC.Clock.getState(),world:NC.World.diagnostics(),integration:NC.Integration?.diagnostics?.()||null,ledger:NC.Ledger?.diagnostics?.()||null,resources:NC.Resources?.diagnostics?.()||null,society:NC.Society?.diagnostics?.()||null,systems:NC.Scheduler.list(),industry:g.NC_INDUSTRY_BRIDGE?.diagnostics?.()||null,economy:g.NC_ECONOMY_BRIDGE?.diagnostics?.()||null,population:g.NC_POPULATION_BRIDGE?.diagnostics?.()||null,utilities:g.NC_UTILITIES_BRIDGE?.diagnostics?.()||null,infrastructure:g.NC_INFRA_BRIDGE?.diagnostics?.()||null,companies:g.NC_COMPANY_BRIDGE?.diagnostics?.()||null,government:g.NC_GOVERNMENT_BRIDGE?.diagnostics?.()||null,culture:g.NC_CULTURE_BRIDGE?.diagnostics?.()||null,diplomacy:g.NC_DIPLOMACY_BRIDGE?.diagnostics?.()||null,un:g.NC_UN_BRIDGE?.diagnostics?.()||null};},
    shutdown(){NC.Clock.stop();booted=false;return true;}
  };
  const originalEmit=NC.Events.emit;
  NC.Events.emit=function(type,payload){const event=originalEmit(type,payload);if(type!=="engine:step")NC.World.addEvent(event);return event;};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>NC.Engine.boot(),{once:true});else NC.Engine.boot();
})(window);
