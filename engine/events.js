(function(g){
  const NC=g.NC=g.NC||{};
  const listeners=new Map();
  let sequence=0;
  NC.Events={
    on(type,handler){if(typeof handler!=="function")throw new TypeError("Event handler must be a function");if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(handler);return()=>listeners.get(type)?.delete(handler);},
    emit(type,payload={}){const event=Object.freeze({id:++sequence,type:String(type),at:Date.now(),payload});for(const fn of [...(listeners.get(type)||[])]){try{fn(event);}catch(error){console.error("[NC.Events]",type,error);}}return event;},
    history(limit=50){return NC.World?.getEvents?.(limit)||[];}
  };
})(window);