/* NationCraft systems 13-16: one event-driven layer inside the existing development menu. */
(()=>{
'use strict';
const root=document.getElementById('nc-strategy');
if(!root)return;
const KEY='nc.systems.13-16.v1';
const base={research:{active:null,completed:[],progress:0},security:{readiness:42,crisis:'peace',history:[]},ai:{profiles:{},lastDay:-1},events:[],seq:0};
let state;try{state={...base,...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch{state={...base};}
state.research={...base.research,...(state.research||{})};
state.security={...base.security,...(state.security||{})};
state.ai={...base.ai,...(state.ai||{})};
state.events=Array.isArray(state.events)?state.events:[];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}};
const fmt=v=>Math.round(Number(v)||0).toLocaleString('fa-IR');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const branches=[
 ['agri','کشاورزی و غذا','بهره‌وری کشاورزی و پایداری زنجیره غذا'],
 ['medicine','پزشکی و سلامت','کیفیت خدمات درمانی و دسترسی سلامت'],
 ['energy','انرژی پاک','بهره‌وری شبکه و سهم انرژی پاک'],
 ['transport','حمل‌ونقل','ظرفیت جابه‌جایی و کاهش هزینه لجستیک'],
 ['communications','مخابرات و رایانه','اتصال دیجیتال و بهره‌وری اداری'],
 ['ai','هوش مصنوعی','خدمات هوشمند و بهره‌وری تصمیم‌گیری'],
 ['materials','مواد و صنعت','کیفیت تولید و بهره‌وری مواد'],
 ['environment','محیط‌زیست','کاهش آلودگی و مدیریت منابع'],
 ['education','آموزش و شهرسازی','سرمایه انسانی و کیفیت توسعه شهری']
];
const personalities=['توسعه‌گرا','تجاری','صنعتی','محافظه‌کار','همکاری‌محور'];
function emit(type,data={}){const ev={id:'nc-'+(++state.seq),type,minute:window.NC?.Clock?.getState?.().simMinutes??0,turn:window.turn??0,actor:window.me??null,data};state.events.unshift(ev);state.events=state.events.slice(0,160);try{window.NC?.Events?.emit('game:event',ev);}catch{}save();return ev;}
function gold(){return window.N?.[window.me]?.gold??0;}
function spend(v){const n=window.N?.[window.me];if(!n||n.gold<v)return false;n.gold-=v;window.render?.();return true;}
function worldDay(){return Math.floor((window.NC?.Clock?.getState?.().simMinutes??0)/1440);}
function selectedCountry(){const id=window.me;return Number.isInteger(id)?id:0;}
function render(){
 const tab=host.dataset.tab||'research';
 const r=state.research,done=r.completed.length,sec=state.security;
 host.querySelectorAll('[data-sys-tab]').forEach(b=>b.classList.toggle('active',b.dataset.sysTab===tab));
 let html='';
 if(tab==='research'){
  const current=branches.find(x=>x[0]===r.active);
  html='<h3>🔬 پژوهش و فناوری ملی</h3><p class="st-note">پژوهش‌ها از ظرفیت علمی، بودجه واقعی خزانه و زمان شبیه‌سازی اثر می‌گیرند. پیشرفت به‌صورت خودکار و بر اساس رویدادهای بازی انجام می‌شود؛ فناوری موشکی یا ساخت سلاح در این بخش وجود ندارد.</p><div class="st-grid">'+branches.map(([id,name,desc])=>{const isDone=r.completed.includes(id),active=r.active===id;return '<article class="st-card"><b>'+name+'</b><p class="st-note">'+desc+'</p><span class="st-pill">'+(isDone?'تکمیل‌شده':active?'در حال پژوهش':'آماده شروع')+'</span>'+(active?'<div class="st-bar"><i style="width:'+Math.min(100,r.progress)+'%"></i></div><small>'+fmt(r.progress)+'٪ پیشرفت</small>':!isDone?'<button data-research="'+id+'">آغاز پروژه پژوهشی · ۱۲۰ طلا</button>':'')+'</article>'}).join('')+'</div><p class="st-note">پروژه فعال: '+esc(current?.[1]||'ندارد')+' · فناوری‌های تکمیل‌شده: '+fmt(done)+'</p>';
 }else if(tab==='security'){
  const wars=window.N?.[window.me]?.war?.size||0;
  html='<h3>🛡️ امنیت ملی و مدیریت بحران</h3><p class="st-note">تمام شاخص‌ها انتزاعی‌اند؛ هیچ جزئیات فنی سلاح، هدف‌گیری یا تاکتیک واقعی شبیه‌سازی نمی‌شود. رخدادهای بحران از وضعیت واقعی بازی خوانده می‌شوند.</p><div class="st-grid"><article class="st-card"><b>وضعیت ملی</b><h3>'+({peace:'صلح',tension:'تنش',crisis:'بحران',conflict:'درگیری انتزاعی',ceasefire:'آتش‌بس',recovery:'بازسازی'}[sec.crisis]||'صلح')+'</h3><p class="st-note">کشورهای در جنگ: '+fmt(wars)+'</p></article><article class="st-card"><b>آمادگی و تاب‌آوری</b><h3>'+fmt(sec.readiness)+'٪</h3><div class="st-bar"><i style="width:'+sec.readiness+'%"></i></div><p class="st-note">از امنیت زیرساخت، خدمات عمومی و ظرفیت امدادی اثر می‌گیرد.</p></article><article class="st-card"><b>اقدامات دیپلماتیک</b><p class="st-note">میانجی‌گری، نشست اضطراری، کمک انسانی، آتش‌بس و بازسازی از سامانه دیپلماسی و سازمان ملل پیگیری می‌شوند.</p><button data-crisis="meeting">ثبت نشست اضطراری · ۲۰ طلا</button></article></div><h4>رخدادهای امنیتی</h4>'+sec.history.slice(0,8).map(x=>'<div class="st-war-row">'+esc(x.text)+' <small>'+esc(x.at)+'</small></div>').join('');
 }else if(tab==='ai'){
  const countries=[...new Set((window.R||[]).map(x=>x.o))].filter(x=>x!==window.me);
  html='<h3>🧠 هوش مصنوعی کشورها</h3><p class="st-note">کشورهای هوشمند با همان محدودیت بودجه، منابع و قواعد دیپلماسی بازی تصمیم می‌گیرند. AI مستقیماً وضعیت جهان را دور نمی‌زند؛ تصمیم‌ها ثبت و قابل توضیح‌اند.</p><div class="st-grid">'+countries.slice(0,60).map(id=>{const p=state.ai.profiles[id]||{style:personalities[id%personalities.length],goal:'توسعه پایدار',last:'در انتظار چرخه تصمیم'};return '<article class="st-card"><b>'+esc(window.D?.[id]?.name||('کشور '+id))+'</b><p class="st-note">شخصیت: '+esc(p.style)+'</p><span class="st-pill">'+esc(p.goal)+'</span><p class="st-note">'+esc(p.last)+'</p></article>'}).join('')+'</div><p class="st-note">چرخه تصمیم روزانه است؛ اولویت‌ها با ثبات داخلی، منابع، قراردادها و روابط خارجی سازگار می‌شوند.</p>';
 }else{
  html='<h3>📰 خبرها و تاریخچه زنده</h3><p class="st-note">خبر فقط از رویداد ثبت‌شده بازی ساخته می‌شود؛ هیچ خبر ساختگی مستقل از وضعیت جهان تولید نمی‌شود.</p><div class="st-grid">'+state.events.slice(0,80).map(e=>'<article class="st-card"><b>'+esc(e.type)+'</b><p class="st-note">'+esc(e.data?.text||e.data?.message||'رویداد ثبت‌شده در جهان بازی')+'</p><small>روز '+fmt(Math.floor((e.minute||0)/1440))+' · شناسه '+esc(e.id)+'</small></article>').join('')+'</div>';
 }
 host.querySelector('#sys-content').innerHTML=html||'<p class="st-note">هنوز رویدادی ثبت نشده است.</p>';
}
const host=document.createElement('section');host.id='nc-systems-13-16';
host.innerHTML='<style>#nc-strategy > :not(#nc-systems-13-16){display:none!important}#nc-systems-13-16{margin-top:12px;padding:12px;border:1px solid #345878;border-radius:14px;background:#10243b;color:#e8eef5}#nc-systems-13-16 .sys-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}#nc-systems-13-16 .sys-tabs button{background:#1b4568;border:1px solid #477aa5;color:#fff;border-radius:8px;padding:8px 11px}#nc-systems-13-16 .sys-tabs button.active{background:#287d61}#nc-systems-13-16 .st-note{line-height:1.8;color:#b8cadd;font-size:12px}#nc-systems-13-16 .st-card{min-width:0}</style><div class="sys-tabs"><button data-sys-tab="research">علم و فناوری</button><button data-sys-tab="security">امنیت و بحران</button><button data-sys-tab="ai">هوش مصنوعی کشورها</button><button data-sys-tab="news">خبر و تاریخچه</button></div><div id="sys-content"></div>';
root.appendChild(host);
host.dataset.tab='research';
host.addEventListener('click',e=>{
 const t=e.target.closest('[data-sys-tab]');if(t){host.dataset.tab=t.dataset.sysTab;render();return;}
 const b=e.target.closest('[data-research],[data-crisis]');if(!b)return;
 if(b.dataset.research){if(state.research.active)return;if(!spend(120)){alert('خزانه برای آغاز پژوهش کافی نیست.');return;}state.research.active=b.dataset.research;state.research.progress=0;emit('پژوهش آغاز شد',{text:'پروژه پژوهشی '+(branches.find(x=>x[0]===b.dataset.research)?.[1]||'ملی')+' آغاز شد.'});}
 if(b.dataset.crisis){if(!spend(20)){alert('بودجه کافی نیست.');return;}const item={text:'نشست اضطراری ملی برای هماهنگی خدمات و کاهش تنش ثبت شد.',at:new Date().toLocaleString('fa-IR')};state.security.history.unshift(item);emit('نشست اضطراری',{text:item.text});}
 save();render();
});
function daily(){
 const day=worldDay();if(day<=0)return;
 if(state.research.active){const bonus=Math.max(1,Math.min(8,1+Math.floor((window.N?.[window.me]?.tech||0)/3)));state.research.progress=Math.min(100,state.research.progress+bonus);if(state.research.progress>=100){const id=state.research.active;state.research.completed.push(id);state.research.active=null;state.research.progress=0;if(window.N?.[window.me])window.N[window.me].tech=(window.N[window.me].tech||0)+1;emit('پژوهش تکمیل شد',{text:'فناوری '+(branches.find(x=>x[0]===id)?.[1]||id)+' به دستاورد ملی تبدیل شد.'});}}
 if(state.ai.lastDay!==day){state.ai.lastDay=day;for(const id of new Set((window.R||[]).map(x=>x.o))){if(id===window.me)continue;const p=state.ai.profiles[id]||{style:personalities[id%personalities.length],goal:'توسعه پایدار'};const own=(window.R||[]).filter(x=>x.o===id),stable=own.length?own.reduce((a,x)=>a+(x.st||0),0)/own.length:50;const goldNow=window.N?.[id]?.gold||0;p.goal=stable<35?'بازگرداندن ثبات':goldNow<100?'مدیریت کسری بودجه':p.style==='تجاری'?'گسترش تجارت':p.style==='صنعتی'?'تقویت تولید':'توسعه پایدار';p.last='چرخه روز '+day+': '+p.goal+'؛ بر پایه ثبات و منابع';state.ai.profiles[id]=p;}emit('ارزیابی روزانه هوش مصنوعی',{text:'کشورهای هوشمند اهداف خود را بر اساس وضعیت اقتصادی و اجتماعی بازبینی کردند.'});}
 const own=(window.R||[]).filter(x=>x.o===window.me);const stable=own.length?own.reduce((a,x)=>a+(x.st||0),0)/own.length:50;state.security.readiness=Math.max(5,Math.min(100,Math.round(35+stable*.45+(window.N?.[window.me]?.tech||0)*1.5)));
 const wars=window.N?.[window.me]?.war?.size||0;state.security.crisis=wars?'conflict':stable<30?'crisis':stable<48?'tension':'peace';
 save();
}
try{if(window.NC?.Scheduler&&!window.NC.Scheduler.list().some(x=>x.id==='advanced.daily'))window.NC.Scheduler.register({id:'advanced.daily',intervalMinutes:1440,priority:96,run:daily});}catch{}
try{const originalSay=window.say;if(typeof originalSay==='function'&&!originalSay.__ncJournal){const wrapped=function(message,...args){emit('گزارش بازی',{text:String(message)});return originalSay.call(this,message,...args);};wrapped.__ncJournal=true;window.say=wrapped;}}catch{}
render();
})();
