(function(g){
  const NC=g.NC=g.NC||{};
  NC.Tests={
    run(){
      const checks=[];
      const check=(name,ok,detail="")=>checks.push({name,passed:!!ok,detail});
      check("engine booted",!!NC.Engine?.status?.().booted);
      check("clock API",["start","stop","pause","resume","setSpeed","getState"].every(k=>typeof NC.Clock?.[k]==="function"));
      check("speed options",JSON.stringify(NC.Clock?.getState?.().speeds)===JSON.stringify([1,2,4,8]));
      check("world read API",typeof NC.World?.getState==="function"&&typeof NC.World?.refresh==="function");
      check("scheduler API",typeof NC.Scheduler?.register==="function"&&typeof NC.Scheduler?.step==="function");
      check("legacy adapter",typeof NC.Adapters?.Legacy?.read==="function");
      check("industry bridge",typeof g.NC_INDUSTRY_BRIDGE?.register==="function");
      check("hourly industry scheduler registered",NC.Scheduler?.list?.().some(x=>x.id==="industry.hourly")===true);
      check("daily market scheduler registered",NC.Scheduler?.list?.().some(x=>x.id==="industry.daily-market")===true);
      check("industry resource catalog",Number(NC.Engine?.status?.().industry?.resources||0)>=30);
      check("hourly industry cadence",NC.Scheduler?.list?.().find(x=>x.id==="industry.hourly")?.interval===60);
      check("daily market cadence",NC.Scheduler?.list?.().find(x=>x.id==="industry.daily-market")?.interval===1440);
      const failed=checks.filter(x=>!x.passed).length;
      return {passed:checks.length-failed,failed,total:checks.length,checks};
    }
  };
})(window);
