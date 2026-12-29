(()=>{
 const root=document.getElementById('nc-strategy'); if(!root)return;
 const api=()=>window.NC_STRATEGY_API;
 const key='nationcraft.strategy.v3';
 const defs=[
  ['naval','توان دریایی','پژوهش حفاظت مسیرهای دریایی و امداد'],
  ['air','توان هوایی','پایش و حفاظت حریم هوایی'],
  ['missile','فناوری موشکی','پژوهش انتزاعی و بازدارندگی؛ بدون عملیات تسلیحاتی'],
  ['deterrence','بازدارندگی راهبردی','مدیریت ریسک و سیاست بازدارندگی']
 ];
 const facilities=[
  ['research','مرکز پژوهش ملی','ظرفیت پژوهش عمومی و آموزش متخصصان',140],
  ['aero','مرکز فناوری هوافضا','پژوهش غیرنظامی هوافضا و پایش',190],
  ['marine','مرکز فناوری دریایی','پژوهش دریایی، ایمنی و امداد',170]
 ];
 let d={unlocked:{},level:{},facilities:{},readiness:0};
 try{d={...d,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{}
 const save=()=>localStorage.setItem(key,JSON.stringify(d));
 const fmt=n=>Number(n||0).toLocaleString('fa-IR');
 root.innerHTML=`<style>
 #nc-strategy{margin:12px;padding:16px;border:1px solid #345878;border-radius:18px;background:radial-gradient(circle at 90% 0%,#193b55,#0b1726 72%);color:#e8eef5;font-family:Tahoma}
 #nc-strategy h2{color:#8fc9ff;margin:0 0 10px}#nc-strategy h3{margin:8px 0}
 #nc-strategy .st-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px}
 #nc-strategy .st-card{background:#142b42;border:1px solid #345878;border-radius:13px;padding:12px;transition:transform .25s,box-shadow .25s}
 #nc-strategy .st-card:hover{transform:translateY(-3px);box-shadow:0 9px 25px #0008}
 #nc-strategy .st-card b{color:#a8d5ff}#nc-strategy .st-bar{height:9px;background:#091827;border-radius:9px;overflow:hidden;margin:9px 0}
 #nc-strategy .st-bar i{display:block;height:100%;background:linear-gradient(90deg,#237db8,#8fc9ff);transition:width .8s}
 #nc-strategy button{background:#1b4568;border:1px solid #477aa5;color:white;border-radius:8px;padding:8px;cursor:pointer;margin:3px}
 #nc-strategy button:disabled{opacity:.45;cursor:not-allowed}
 #nc-strategy .st-note{color:#a9bfd3;line-height:1.8;font-size:12px}
 #nc-strategy .st-wars{margin-top:12px;padding:12px;border:1px solid #477aa5;border-radius:13px;background:#102943;animation:stIn .45s ease both}
 #nc-strategy .st-war-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:9px;border-bottom:1px solid #345878}
 #nc-strategy .st-scan{height:3px;background:linear-gradient(90deg,transparent,#70c4ff,transparent);background-size:200% 100%;animation:stScan 2.2s linear infinite}
 #nc-strategy .st-pill{display:inline-block;background:#203f5c;border-radius:20px;padding:4px 9px;margin:3px;font-size:11px}
 @keyframes stIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
 @keyframes stScan{0%{background-position:0 0}100%{background-position:200% 0}}
 </style>
 <h2>🧪 فناوری، مراکز توسعه و مدیریت بحران</h2>
 <p class="st-note">در این منو می‌توانی مراکز پژوهشی بسازی، فناوری‌ها را خریداری و ارتقا بدهی. هزینه‌ها از خزانه اصلی بازی کسر می‌شوند.</p>
 <div class="st-scan"></div><p class="st-note" id="st-gold"></p>
 <h3>🏭 ساخت مراکز توسعه فناوری</h3><div class="st-grid" id="st-facilities"></div>
 <h3>🔬 خرید و ارتقای فناوری</h3><div class="st-grid" id="st-grid"></div>
 <div id="st-war-area"></div>
 <div class="st-card" style="margin-top:10px"><b>آمادگی دفاع غیرنظامی</b><div class="st-bar"><i id="st-ready" style="width:0%"></i></div><button id="st-drill">تمرین حفاظت و امداد · ۴۰ طلا</button><p class="st-note" id="st-log">اقدام‌ها از خزانه اصلی بازی هزینه می‌شوند.</p></div>`;
 const grid=root.querySelector('#st-grid'),fac=root.querySelector('#st-facilities');
 function cardButton(label,attrs,disabled){return '<button '+attrs+(disabled?' disabled':'')+'>'+label+'</button>'}
 function render(){
  const a=api(),gold=a?.getGold?.()??0;root.querySelector('#st-gold').textContent='خزانه اصلی: '+fmt(gold)+' طلا';
  fac.innerHTML=facilities.map(([id,name,desc,cost])=>{const built=d.facilities[id]||0;return `<article class="st-card"><b>${name}</b><div class="st-pill">${built?'ساخته‌شده · سطح '+fmt(built):'هنوز ساخته نشده'}</div><p class="st-note">${desc}</p>${cardButton(built?'ارتقای مرکز · '+fmt(cost+built*70)+' طلا':'احداث مرکز · '+fmt(cost)+' طلا','data-fac="'+id+'"',gold<(cost+built*70)||built>=3)}</article>`}).join('');
  grid.innerHTML=defs.map(([id,name,desc])=>{const unlocked=!!d.unlocked[id],level=d.level[id]||0,cost=75+level*50;return `<article class="st-card"><b>${name}</b><h3>${unlocked?'سطح '+fmt(level):'🔒 قفل است'}</h3><div class="st-bar"><i style="width:${unlocked?Math.min(100,level*20):0}%"></i></div><p class="st-note">${desc}</p>${unlocked?cardButton('ارتقا · '+fmt(cost)+' طلا','data-up="'+id+'"',gold<cost||level>=5):cardButton('خرید فناوری · ۲۰۰ طلا','data-buy="'+id+'"',gold<200||!Object.values(d.facilities).some(v=>v>0))}</article>`}).join('');
  root.querySelector('#st-ready').style.width=d.readiness+'%';
  const wars=a?.wars?.()||[],selected=a?.selectedCountry?.();
  const rows=wars.map(w=>`<div class="st-war-row"><b>${w.name}</b><span>${cardButton('حفاظت زیرساخت · ۳۰ طلا','data-resolve="defense" data-id="'+w.id+'"',gold<30)}${cardButton('فشار اقتصادی · ۲۵ طلا','data-resolve="economic" data-id="'+w.id+'"',gold<25)}${cardButton('درخواست میانجی‌گری · ۲۰ طلا','data-resolve="mediation" data-id="'+w.id+'"',gold<20)}${cardButton('پیشنهاد آتش‌بس · ۱۵ طلا','data-resolve="ceasefire" data-id="'+w.id+'"',gold<15)}</span></div>`).join('');
  const pre=selected&&!wars.some(w=>w.id===selected.id)?`<div class="st-card"><b>کشور انتخاب‌شده: ${selected.name}</b><p class="st-note">برای این کشور هنوز جنگی ثبت نشده است. اینجا می‌توانی وضعیت دیپلماتیک را بررسی کنی؛ تصمیم‌های تهاجمی عملیاتی در این منو ارائه نمی‌شوند.</p><span class="st-pill">وضعیت: ${selected.atWar?'در جنگ':'صلح'}</span></div>`:'';
  root.querySelector('#st-war-area').innerHTML=(wars.length||pre)?`<div class="st-wars"><b>🛡️ پنل تصمیم‌گیری بحران و جنگ</b><p class="st-note">گزینه‌های مدیریتی و غیرعملیاتی برای حفاظت از مردم و زیرساخت‌ها، فشار اقتصادی و مذاکره.</p>${pre}${rows}</div>`:'<p class="st-note">با آغاز جنگ، پنل تصمیم‌گیری بحران در همین قسمت ظاهر می‌شود.</p>';
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('[data-fac],[data-buy],[data-up],[data-resolve]');if(!b)return;
  const a=api();if(!a)return;
  if(b.dataset.fac){const def=facilities.find(x=>x[0]===b.dataset.fac),level=d.facilities[b.dataset.fac]||0,cost=def[3]+level*70;if(!a.spend(cost)){alert('طلای کافی در خزانه نیست.');return}d.facilities[b.dataset.fac]=level+1;root.querySelector('#st-log').textContent='مرکز توسعه ساخته یا ارتقا داده شد.';}
  else if(b.dataset.buy){if(!Object.values(d.facilities).some(v=>v>0)){alert('ابتدا دست‌کم یک مرکز توسعه فناوری بساز.');return}if(!a.spend(200)){alert('برای خرید فناوری ۲۰۰ طلا لازم است.');return}d.unlocked[b.dataset.buy]=true;d.level[b.dataset.buy]=1;root.querySelector('#st-log').textContent='فناوری خریداری شد؛ ارتقاها فعال شدند.';}
  else if(b.dataset.up){const id=b.dataset.up,level=d.level[id]||0,cost=75+level*50;if(level>=5||!a.spend(cost)){alert('طلای کافی برای ارتقا وجود ندارد.');return}d.level[id]=level+1;root.querySelector('#st-log').textContent='فناوری ارتقا یافت.';}
  else if(b.dataset.resolve){const cost={defense:30,economic:25,mediation:20,ceasefire:15}[b.dataset.resolve];if(!a.spend(cost)){alert('طلای کافی در خزانه نیست.');return}a.resolve(b.dataset.resolve,+b.dataset.id);root.querySelector('#st-log').textContent='تصمیم ثبت شد؛ '+fmt(cost)+' طلا هزینه شد.';}
  save();render();
 });
 root.querySelector('#st-drill').onclick=()=>{const a=api();if(!a?.spend(40)){alert('برای تمرین ۴۰ طلا لازم است.');return}d.readiness=Math.min(100,d.readiness+10);save();render();root.querySelector('#st-log').textContent='تمرین امداد و حفاظت انجام شد؛ ۴۰ طلا کسر شد.'};
 render();setInterval(render,1800);
})();
