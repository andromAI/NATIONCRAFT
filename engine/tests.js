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
      check("industry scheduler registered",NC.Scheduler?.list?.().some(x=>x.id==="industry.production")===true);
      check("industry cadence is one simulation day",NC.Scheduler?.list?.().find(x=>x.id==="industry.production")?.interval===1440);
      const failed=checks.filter(x=>!x.passed).length;
      return {passed:checks.length-failed,failed,total:checks.length,checks};
    }
  };
})(window);
