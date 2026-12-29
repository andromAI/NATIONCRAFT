(function(g){
  const NC=g.NC=g.NC||{};
  let booted=false,stepsSinceSnapshot=0;
  function refreshLegacy(){const adapter=NC.Adapters?.Legacy;if(adapter?.available())NC.World.refresh(adapter.read());}
  function onStep(step){
    NC.World.updateClock(NC.Clock.getState());
    NC.Scheduler.step({...step,world:NC.World.getState(),mode:"observation"});
    stepsSinceSnapshot++;
    if(stepsSinceSnapshot>=60){refreshLegacy();stepsSinceSnapshot=0;}
    NC.Events.emit("engine:step",{tick:step.tick,simMinutes:step.simMinutes});
  }
  NC.Engine={
    version:"0.1.0",
    boot(){
      if(booted)return this.status();booted=true;
      refreshLegacy();
      try{g.NC_INDUSTRY_BRIDGE?.register(NC);}catch(error){NC.Events.emit("system:error",{id:"industry.registration",message:error?.message||String(error)});}
      NC.Clock.start(onStep);
      NC.Events.emit("engine:ready",{version:this.version,mode:"observation"});
      return this.status();
    },
    refresh(){refreshLegacy();return NC.World.getState();},
    status(){return {booted,version:this.version,mode:"observation",clock:NC.Clock.getState(),world:NC.World.diagnostics(),systems:NC.Scheduler.list(),industry:g.NC_INDUSTRY_BRIDGE?.diagnostics?.()||null};},
    shutdown(){NC.Clock.stop();booted=false;return true;}
  };
  const originalEmit=NC.Events.emit;
  NC.Events.emit=function(type,payload){const event=originalEmit(type,payload);if(type!=="engine:step")NC.World.addEvent(event);return event;};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>NC.Engine.boot(),{once:true});else NC.Engine.boot();
})(window);