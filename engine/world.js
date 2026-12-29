(function(g){
  const NC=g.NC=g.NC||{};
  let state={schemaVersion:1,gameId:"local",mode:"observation",clock:{tick:0,simMinutes:0},snapshotAt:0,countries:[],provinces:[],player:null,diagnostics:{legacyAvailable:false}};
  const eventLog=[];const MAX_EVENTS=200;
  NC.World={
    refresh(snapshot){if(!snapshot||typeof snapshot!=="object")return state;state={...state,...snapshot,schemaVersion:1,mode:"observation",snapshotAt:Date.now()};return state;},
    updateClock(clock){state={...state,clock:{...clock}};},
    replace(next){if(!next||typeof next!=="object")throw new TypeError("World state object required");state={...next,schemaVersion:1,mode:"command-ready",snapshotAt:Date.now()};return state;},
    getState(){return state;},
    addEvent(event){eventLog.unshift(event);if(eventLog.length>MAX_EVENTS)eventLog.length=MAX_EVENTS;},
    getEvents(limit=50){return eventLog.slice(0,Math.max(0,limit));},
    diagnostics(){return {schemaVersion:state.schemaVersion,mode:state.mode,countries:state.countries.length,provinces:state.provinces.length,lastSnapshot:state.snapshotAt};}
  };
})(window);