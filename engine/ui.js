(function(g){
  const NC=g.NC=g.NC||{};
  function mount(){
    if(document.getElementById("nc-engine-panel"))return;
    const style=document.createElement("style");
    style.textContent=`#nc-engine-panel{position:fixed;z-index:9998;left:12px;bottom:12px;width:min(340px,calc(100vw - 24px));background:#111923;color:#e8eef5;border:1px solid #334155;border-radius:14px;box-shadow:0 12px 36px #0008;font:13px system-ui;direction:rtl;overflow:hidden}#nc-engine-panel *{box-sizing:border-box}#nc-engine-panel .nc-head{display:flex;justify-content:space-between;align-items:center;padding:11px 13px;background:#1b2938;font-weight:700}#nc-engine-panel .nc-body{padding:12px}#nc-engine-panel .nc-time{font-size:23px;font-weight:800;direction:ltr;text-align:center;font-variant-numeric:tabular-nums;margin:5px 0 10px}#nc-engine-panel .nc-row{display:flex;gap:6px;align-items:center;justify-content:space-between;margin:8px 0}#nc-engine-panel button{border:1px solid #40546b;background:#26384b;color:#fff;border-radius:8px;padding:7px 10px;cursor:pointer}#nc-engine-panel button.active{background:#176b49;border-color:#22a06b}#nc-engine-panel .nc-muted{color:#9fb0c2;font-size:11px}#nc-engine-panel .nc-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}#nc-engine-panel .nc-stat{background:#1b2938;border-radius:8px;padding:8px;text-align:center}#nc-engine-panel .nc-stat b{display:block;font-size:17px}#nc-engine-panel .nc-details{display:none;border-top:1px solid #334155;margin-top:10px;padding-top:8px}#nc-engine-panel.open .nc-details{display:block}@media(max-width:520px){#nc-engine-panel{bottom:8px;left:8px}}`;
    document.head.appendChild(style);
    const panel=document.createElement("section");panel.id="nc-engine-panel";panel.innerHTML=`<div class="nc-head"><span>⚙ موتور مرکزی مرزبان</span><div><button id="nc-engine-test">آزمایش</button> <button id="nc-engine-toggle" aria-label="جزئیات">جزئیات</button></div></div><div class="nc-body"><div class="nc-muted" id="nc-engine-mode">حالت مشاهده‌ای · بدون تغییر در بازی</div><div class="nc-time" id="nc-engine-time">۰۰:۰۰</div><div class="nc-row"><button id="nc-engine-pause">▶ شروع</button><div id="nc-engine-speeds"></div></div><div class="nc-stats"><div class="nc-stat"><b id="nc-engine-tick">۰</b><span class="nc-muted">تیک</span></div><div class="nc-stat"><b id="nc-engine-countries">۰</b><span class="nc-muted">کشور</span></div><div class="nc-stat"><b id="nc-engine-provinces">۰</b><span class="nc-muted">استان</span></div></div><div class="nc-details" id="nc-engine-details"></div></div>`;
    document.body.appendChild(panel);
    const speedHost=panel.querySelector("#nc-engine-speeds");
    speedHost.innerHTML=NC.Clock.getState().speeds.map(s=>'<button data-speed="'+s+'">'+s+'×</button>').join("");
    panel.querySelector("#nc-engine-pause").addEventListener("click",()=>NC.Clock.toggle());
    speedHost.addEventListener("click",e=>{const b=e.target.closest("[data-speed]");if(b)NC.Clock.setSpeed(b.dataset.speed);});
    panel.querySelector("#nc-engine-toggle").addEventListener("click",()=>panel.classList.toggle("open"));
    panel.querySelector("#nc-engine-test").addEventListener("click",()=>{const result=NC.Tests?.run?.();const host=panel.querySelector("#nc-engine-details");if(!result){host.textContent="ماژول آزمون در دسترس نیست.";panel.classList.add("open");return;}host.innerHTML="<b>نتیجه آزمون: "+result.passed+"/"+result.total+" موفق</b>"+result.checks.map(x=>"<div>"+(x.passed?"✓ ":"✕ ")+x.name+(x.detail?" — "+x.detail:"")+"</div>").join("");panel.classList.add("open");});
    function fmt(n){return String(n).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[+d]);}
    function render(){
      const c=NC.Clock.getState(),w=NC.World.getState(),h=Math.floor(c.simMinutes/60),m=c.simMinutes%60;
      panel.querySelector("#nc-engine-time").textContent=fmt(String(h).padStart(2,"0")+":"+String(m).padStart(2,"0"));
      panel.querySelector("#nc-engine-tick").textContent=fmt(c.tick);
      panel.querySelector("#nc-engine-countries").textContent=fmt(w.countries.length);
      panel.querySelector("#nc-engine-provinces").textContent=fmt(w.provinces.length);
      const pause=panel.querySelector("#nc-engine-pause");pause.textContent=c.paused?"▶ شروع":"Ⅱ توقف";pause.classList.toggle("active",!c.paused);
      speedHost.querySelectorAll("[data-speed]").forEach(b=>b.classList.toggle("active",Number(b.dataset.speed)===c.speed));
      const status=NC.Engine.status();panel.querySelector("#nc-engine-details").innerHTML='<div>نسخه: '+NC.Engine.version+'</div><div>سیستم‌های ثبت‌شده: '+NC.Scheduler.list().length+'</div><div>آخرین دریافت داده: '+(w.snapshotAt?new Date(w.snapshotAt).toLocaleTimeString():"هنوز دریافت نشده")+'</div><div>مدل زمان: یک دقیقه شبیه‌سازی در هر ثانیه واقعی در سرعت ۱×</div><div>جمعیت: '+fmt(status.population?.population||0)+' · استان‌های مدل‌شده: '+fmt(status.population?.provinces||0)+'</div><div>شرکت‌ها: '+fmt(status.companies?.total||0)+' · سود روزانه داخلی: '+fmt(status.companies?.localProfit||0)+'</div><div>قابلیت اطمینان برق: '+fmt(status.utilities?.power?.reliability||0)+'٪ · آب: '+fmt(status.utilities?.water?.reliability||0)+'٪</div><div>پروژه‌های عمرانی: '+fmt(status.infrastructure?.active||0)+' فعال · '+fmt(status.infrastructure?.completed||0)+' تکمیل‌شده</div>';
    }
    NC.Events.on("clock:paused",render);NC.Events.on("clock:resumed",render);NC.Events.on("clock:speed",render);NC.Events.on("engine:step",render);render();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})(window);