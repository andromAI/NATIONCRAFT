(function(g){
  const NC=g.NC=g.NC||{};
  const handlers=new Map(),journal=[],seen=new Map();
  const MAX_JOURNAL=500,MAX_SEEN=2000;
  const clone=value=>value==null?value:JSON.parse(JSON.stringify(value));
  const safeId=value=>String(value??"").trim();
  function record(entry){journal.push(entry);if(journal.length>MAX_JOURNAL)journal.shift();if(entry.idempotencyKey){seen.set(entry.idempotencyKey,entry);if(seen.size>MAX_SEEN)seen.delete(seen.keys().next().value);}}
  NC.Commands={
    register(type,handler,options={}){
      type=safeId(type);
      if(!type||typeof handler!=="function")throw new TypeError("Command type and handler are required");
      if(handlers.has(type))throw new Error("Command handler already registered: "+type);
      handlers.set(type,{handler,permission:options.permission||null});
      return()=>handlers.delete(type);
    },
    async dispatch(command,context={}){
      if(!command||typeof command!=="object")throw new TypeError("Command envelope required");
      const id=safeId(command.id),type=safeId(command.type),actorId=safeId(command.actorId),countryId=safeId(command.countryId),key=safeId(command.idempotencyKey||id);
      if(!id||!type||!actorId||!key)throw new Error("Command id, type, actorId and idempotencyKey are required");
      if(seen.has(key))return {...seen.get(key),duplicate:true};
      const registered=handlers.get(type);
      if(!registered)throw new Error("Unknown command type: "+type);
      const world=NC.World?.getState?.();
      if(!world)throw new Error("World state unavailable");
      if(Number.isInteger(command.expectedRevision)&&Number(world.revision||0)!==command.expectedRevision)throw new Error("Revision conflict");
      if(registered.permission&&!(await registered.permission({command,world,context})))throw new Error("Command permission denied");
      const result=await registered.handler({command:{...command,id,type,actorId,countryId,idempotencyKey:key},world,context});
      if(!result||typeof result!=="object")throw new Error("Command handler must return a result object");
      if(result.state&&typeof NC.World.replace==="function")NC.World.replace(result.state);
      const events=Array.isArray(result.events)?result.events:[];
      const entry={id,type,actorId,countryId,idempotencyKey:key,status:"committed",revision:Number(NC.World.getState().revision||0),events,simMinute:Number(NC.Clock?.getState?.().simMinutes||0)};
      record(entry);
      for(const event of events)NC.Events?.emit?.(event.type||"world:event",{...event,commandId:id,actorId,countryId});
      NC.Events?.emit?.("command:committed",entry);
      return clone(entry);
    },
    list(){return journal.map(clone);},
    handlers(){return [...handlers.keys()];},
    diagnostics(){return {handlers:handlers.size,journal:journal.length,idempotencyKeys:seen.size};},
    reset(){handlers.clear();journal.length=0;seen.clear();}
  };
})(window);
