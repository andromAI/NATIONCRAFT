(function(g){
  const NC=g.NC=g.NC||{};
  const systems=new Map();let order=0;
  function due(now,interval,last){return now>0&&Math.floor(now/interval)>Math.floor(last/interval);}
  NC.Scheduler={
    register(config){if(!config||!config.id||typeof config.run!=="function")throw new TypeError("System requires id and run");const id=String(config.id);if(systems.has(id))throw new Error("Duplicate system: "+id);const item={id,interval:Math.max(1,Math.floor(config.intervalMinutes||60)),priority:Number(config.priority)||0,run:config.run,lastMinute:0,enabled:config.enabled!==false,order:++order};systems.set(id,item);return()=>systems.delete(id);},
    step(context){const now=context.simMinutes;const dueSystems=[...systems.values()].filter(s=>s.enabled&&due(now,s.interval,s.lastMinute)).sort((a,b)=>a.priority-b.priority||a.order-b.order);for(const s of dueSystems){s.lastMinute=now;try{s.run(context);}catch(error){NC.Events?.emit("system:error",{id:s.id,message:error?.message||String(error)});console.error("[NC.Scheduler]",s.id,error);}}},
    list(){return [...systems.values()].map(({id,interval,priority,enabled,lastMinute})=>({id,interval,priority,enabled,lastMinute}));},
    reset(){for(const s of systems.values())s.lastMinute=0;}
  };
})(window);