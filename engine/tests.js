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
      check("economy bridge",typeof g.NC_ECONOMY_BRIDGE?.register==="function");
      check("economy scheduler registered",NC.Scheduler?.list?.().some(x=>x.id==="economy.daily")===true);
      check("economy daily cadence",NC.Scheduler?.list?.().find(x=>x.id==="economy.daily")?.interval===1440);
      check("global goods catalog",Number(NC.Engine?.status?.().economy?.goods||0)>=25);
      check("industry trade adapter",typeof g.NC_INDUSTRY_BRIDGE?.trade==="function");
      check("industry market price adapter",typeof g.NC_INDUSTRY_BRIDGE?.setMarketPrices==="function");
      const industryKeys=g.NC_INDUSTRY_BRIDGE?.diagnostics?.().resourceKeys||[];
      const marketKeys=g.NC_ECONOMY_BRIDGE?.diagnostics?.().goodsKeys||[];
      check("global market covers every industrial resource",industryKeys.every(k=>marketKeys.includes(k)),industryKeys.filter(k=>!marketKeys.includes(k)).join(","));
      check("bilateral trade diagnostics",Number.isFinite(g.NC_ECONOMY_BRIDGE?.diagnostics?.().tradeBalance)&&Number.isFinite(g.NC_ECONOMY_BRIDGE?.diagnostics?.().tradeVolume));
      check("economy legacy income guard",g.NC_ECONOMY_ACTIVE===true);
      check("company exchange bridge",typeof g.NATIONCRAFT_COMPANY_MARKET?.advance==="function");
      check("alliance context bridge",typeof g.NATIONCRAFT_ALLIANCE_CONTEXT?.isMember==="function");
      check("alliance preferential trade adapter",typeof g.NATIONCRAFT_ALLIANCE_CONTEXT?.tradeDiscount==="function");
      check("alliance diagnostics",Number(g.NATIONCRAFT_ALLIANCE_CONTEXT?.diagnostics?.().alliances||0)>=10);
      check("UN context bridge",typeof g.NATIONCRAFT_UN_CONTEXT?.isMember==="function");
      check("UN council membership",g.NATIONCRAFT_UN_CONTEXT?.councilMembers?.().length===15);
      check("UN diagnostics",Number(g.NATIONCRAFT_UN_CONTEXT?.diagnostics?.().members||0)>=10);
      check("online lobby bridge",typeof g.NC_LOBBY_API?.client?.rpc==="function"||g.NC_LOBBY_API?.client===null);
      check("shared world command bridge",typeof g.NC_SHARED_WORLD?.command==="function");
      check("shared world diagnostics",typeof g.NC_SHARED_WORLD?.diagnostics==="function");
      check("economy settles after industry market",NC.Scheduler?.list?.().find(x=>x.id==="economy.daily")?.priority>NC.Scheduler?.list?.().find(x=>x.id==="industry.daily-market")?.priority);
      const failed=checks.filter(x=>!x.passed).length;
      return {passed:checks.length-failed,failed,total:checks.length,checks};
    }
  };
})(window);
