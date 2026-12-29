(function(g){
  const NC=g.NC=g.NC||{};
  const SPEEDS=[1,2,4,8], STEP_MS=1000, MAX_FRAME_MS=5000, MAX_STEPS=8;
  let raf=0,last=0,accumulator=0,running=false,paused=true,speed=1,simMinutes=0,tick=0,stepHandler=()=>{};
  function frame(now){
    if(!running)return;
    if(!last)last=now;
    const elapsed=Math.min(Math.max(0,now-last),MAX_FRAME_MS);last=now;
    if(!paused){accumulator+=elapsed*speed;let steps=0;while(accumulator>=STEP_MS&&steps<MAX_STEPS){simMinutes+=1;tick+=1;stepHandler({tick,simMinutes,stepMinutes:1});accumulator-=STEP_MS;steps++;}if(steps===MAX_STEPS&&accumulator>=STEP_MS)accumulator=0;}
    raf=g.requestAnimationFrame(frame);
  }
  const api={
    start(handler){if(typeof handler==="function")stepHandler=handler;if(running)return;running=true;last=0;raf=g.requestAnimationFrame(frame);},
    stop(){running=false;if(raf)g.cancelAnimationFrame(raf);raf=0;last=0;},
    pause(){paused=true;accumulator=0;NC.Events?.emit("clock:paused",this.getState());},
    resume(){if(paused){paused=false;last=0;NC.Events?.emit("clock:resumed",this.getState());}},
    toggle(){paused?this.resume():this.pause();},
    setSpeed(value){const n=Number(value);if(!SPEEDS.includes(n))return false;speed=n;NC.Events?.emit("clock:speed",this.getState());return true;},
    getState(){return {running,paused,speed,speeds:[...SPEEDS],simMinutes,tick,stepMinutes:1,wallStepMs:STEP_MS};},
    setSimMinutes(value){const n=Math.max(0,Math.floor(Number(value)||0));simMinutes=n;accumulator=0;},
    onStep(fn){stepHandler=typeof fn==="function"?fn:()=>{};}
  };
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&running&&!paused)api.pause();});
  NC.Clock=api;
})(window);