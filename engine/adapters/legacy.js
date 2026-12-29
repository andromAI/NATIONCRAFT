(function(g){
  const NC=g.NC=g.NC||{};
  function safeArray(value){return Array.isArray(value)?value:[];}
  function countryName(country,index){return String(country?.name||country?.n||country?.country||("کشور "+(index+1)));}
  NC.Adapters=NC.Adapters||{};
  NC.Adapters.Legacy={
    available(){return Array.isArray(g.D)||Array.isArray(g.R)||Array.isArray(g.N);},
    read(){
      const countries=safeArray(g.D).map((c,i)=>({id:String(c?.id??i),name:countryName(c,i)}));
      const provinces=safeArray(g.R).map((p,i)=>({id:String(p?.id??i),owner:p?.o??null,name:String(p?.name||p?.n||("استان "+(i+1)))}));
      const playerIndex=Number.isInteger(g.me)?g.me:null;
      const player=playerIndex!==null?{countryId:String(playerIndex),name:countries[playerIndex]?.name||null}:null;
      return {gameId:"legacy-local",mode:"observation",countries,provinces,player,diagnostics:{legacyAvailable:this.available(),legacyTurn:Number(g.turn)||0}};
    }
  };
})(window);