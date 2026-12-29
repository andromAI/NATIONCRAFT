(() => {
const root=document.getElementById('nc-religion-root'); if(!root)return;
const key='nationcraft.religion.v1', voteKey='nationcraft.offline.un.v1';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const getCountry=()=>document.querySelector('#me')?.selectedOptions?.[0]?.textContent?.trim()||'کشور بازیکن';
const load=()=>{try{return JSON.parse(localStorage.getItem(key)||'{}')}catch{return {}}};
const save=x=>localStorage.setItem(key,JSON.stringify(x));
let data=load(),active=getCountry();
const defaults=()=>({tolerance:72,mosques:0,churches:0,temples:0,culturalCenters:0,education:0,interfaith:0,treasury:1000});
const faithStats=d=>{const counts=[Math.max(1,d.mosques),Math.max(1,d.churches),Math.max(1,d.temples)];const names=['اسلام','مسیحیت','ادیان دیگر'];const total=counts.reduce((a,b)=>a+b,0);const shares=counts.map(n=>Math.round(n/total*100));shares[2]+=100-shares.reduce((a,b)=>a+b,0);const facilities=d.mosques+d.churches+d.temples;return {shares,names,religiosity:Math.min(95,Math.round(35+facilities*3+d.culturalCenters*1.5))};};
const current=()=>data[active]||(data[active]=defaults());
root.innerHTML=`
<style>
#nc-religion{margin:12px;padding:16px;border:1px solid #345878;border-radius:18px;background:radial-gradient(circle at 85% 0%,#1a4268 0,#102943 42%,#0b1726 100%);box-shadow:0 18px 50px #0008;color:#e8eef5;font-family:Tahoma,sans-serif}
#nc-religion h2{font-size:23px;color:#8fc9ff;margin:0 0 6px}
#nc-religion .nr-sub{color:#a9bfd3;margin:0 0 15px}
#nc-religion .nr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}
#nc-religion .nr-card{background:#142b42;border:1px solid #294c6b;border-radius:13px;padding:12px}
#nc-religion .nr-card b{color:#a8d5ff}
#nc-religion button{background:linear-gradient(135deg,#24527b,#173650);color:#edf7ff;border:1px solid #477aa5;border-radius:9px;padding:8px 11px;cursor:pointer;margin:3px}
#nc-religion input[type=range]{width:100%;accent-color:#55aaff}
#nc-religion input[type=text],#nc-religion select{background:#101b27;color:#fff;border:1px solid #45617d;border-radius:8px;padding:8px;max-width:100%}
#nc-religion .nr-bar{height:9px;background:#0b121b;border-radius:10px;overflow:hidden;margin:7px 0}
#nc-religion .nr-fill{height:100%;background:linear-gradient(90deg,#2584c7,#83caff)}
#nc-religion .nr-tabs{display:flex;flex-wrap:wrap;gap:5px;margin:14px 0}
#nc-religion .nr-tabs button.active{background:#2b78ad;color:#fff}
#nc-religion .nr-pane[hidden]{display:none}
#nc-religion .nr-muted{font-size:12px;color:#a9bfd3}
</style>
<section id="nc-religion">
<h2>☪ ✝ بخش دین، فرهنگ و همزیستی</h2><p class="nr-sub">مدیریت تنوع مذهبی، آزادی باور، مراکز دینی و سیاست‌های فرهنگی کشور</p>
<div class="nr-grid">
 <div class="nr-card"><b>کشور فعال</b><h3 id="nr-country"></h3><span class="nr-muted">اطلاعات هر کشور جداگانه ذخیره می‌شود.</span></div>
 <div class="nr-card"><b>جمعیت دارای وابستگی دینی</b><h2 id="nr-religiosity">—</h2><div class="nr-bar"><div class="nr-fill" id="nr-religiosity-fill"></div></div><span class="nr-muted">به‌صورت خودکار از تعداد مراکز ساخته‌شده محاسبه می‌شود.</span></div>
 <div class="nr-card"><b>آزادی و همزیستی مذهبی</b><h2 id="nr-tolerance">۷۲٪</h2><div class="nr-bar"><div class="nr-fill" id="nr-tolerance-fill"></div></div><input id="nr-tolerance-range" type="range" min="0" max="100"></div>
</div>
<div class="nr-tabs"><button class="active" data-pane="centers">مراکز دینی</button><button data-pane="society">ترکیب جمعیت</button><button data-pane="policy">سیاست‌های فرهنگی</button><button data-pane="offline">سازمان ملل آفلاین</button></div>
<div class="nr-pane" id="nr-centers">
 <div class="nr-grid" id="nr-building-grid"></div>
</div>
<div class="nr-pane" id="nr-society" hidden>
 <div class="nr-card"><b>ترکیب جمعیت بر اساس مراکز ساخته‌شده</b><p class="nr-muted">درصدها خودکار محاسبه می‌شوند؛ ساخت مسجد، کلیسا یا معبد سهم همان گروه را افزایش می‌دهد. این آمار شبیه‌سازی بازی است.</p><div id="nr-faiths"></div></div>
</div>
<div class="nr-pane" id="nr-policy" hidden>
 <div class="nr-grid">
  <div class="nr-card"><b>آموزش شناخت ادیان</b><p>افزایش آگاهی و کاهش تنش اجتماعی.</p><button data-policy="education">تأمین مالی · ۴۰ طلا</button></div>
  <div class="nr-card"><b>گفت‌وگوی بین‌ادیانی</b><p>برگزاری نشست‌های مشترک و تقویت همزیستی.</p><button data-policy="interfaith">اجرای طرح · ۳۵ طلا</button></div>
 </div>
 <p id="nr-policy-status" class="nr-muted"></p>
</div>
<div class="nr-pane" id="nr-offline" hidden>
 <div class="nr-card"><b>شبیه‌سازی رأی‌گیری سازمان ملل در حالت آفلاین</b><p class="nr-muted">کشورهای تحت کنترل ربات‌ها بر اساس شاخص‌های رابطه، منافع و موضوع قطعنامه رأی شبیه‌سازی‌شده می‌دهند. این نتایج فقط داخل بازی هستند.</p>
 <input id="nr-motion" type="text" maxlength="120" placeholder="عنوان قطعنامه پیشنهادی">
 <button id="nr-create-motion">ثبت قطعنامه و رأی‌گیری ربات‌ها</button>
 <div id="nr-vote-result"></div></div>
</div>
</section>`;
const fmt=n=>Number(n).toLocaleString('fa-IR');
const buildingDefs=[['mosques','مسجد','🕌',120,'ساخت مسجد برای خدمات مذهبی و اجتماعی'],['churches','کلیسا','⛪',120,'ساخت کلیسا و مرکز اجتماع مسیحیان'],['temples','معبد','🏛️',110,'ساخت معبد و مراکز ادیان دیگر'],['culturalCenters','مرکز فرهنگی','🏫',90,'ساخت مرکز فرهنگی و گفت‌وگوی اجتماعی']];
function render(){
active=getCountry();const d=current(),stats=faithStats(d);$('nr-country').textContent=active;
$('nr-religiosity').textContent=fmt(stats.religiosity)+'٪';$('nr-religiosity-fill').style.width=stats.religiosity+'%';
$('nr-tolerance').textContent=fmt(d.tolerance)+'٪';$('nr-tolerance-fill').style.width=d.tolerance+'%';$('nr-tolerance-range').value=d.tolerance;
$('nr-building-grid').innerHTML=buildingDefs.map(([id,name,icon,cost,desc])=>`<article class="nr-card"><b>${icon} ${name}</b><h2>${fmt(d[id])}</h2><p class="nr-muted">${desc}</p><button data-build="${id}">ساخت · ${cost} طلا</button></article>`).join('');
$('nr-faiths').innerHTML=stats.names.map((name,i)=>`<div style="margin:12px 0">${esc(name)} · <b>${fmt(stats.shares[i])}٪</b><div class="nr-bar"><div class="nr-fill" style="width:${stats.shares[i]}%"></div></div></div>`).join('')+`<div class="nr-muted">مسجد: ${fmt(d.mosques)} · کلیسا: ${fmt(d.churches)} · معبد: ${fmt(d.temples)}</div>`;
}
root.addEventListener('click',e=>{
const tab=e.target.closest('[data-pane]');if(tab){root.querySelectorAll('.nr-tabs button').forEach(b=>b.classList.toggle('active',b===tab));root.querySelectorAll('.nr-pane').forEach(p=>p.hidden=p.id!=='nr-'+tab.dataset.pane);return}
const build=e.target.closest('[data-build]');if(build){const d=current(),def=buildingDefs.find(x=>x[0]===build.dataset.build);if((d.treasury??1000)<def[3]){alert('بودجه کافی نیست.');return}d.treasury=(d.treasury??1000)-def[3];d[build.dataset.build]++;save(data);render();return}
const policy=e.target.closest('[data-policy]');if(policy){const d=current(),p=policy.dataset.policy,cost=p==='education'?40:35;if((d.treasury??1000)<cost){alert('بودجه کافی نیست.');return}d.treasury=(d.treasury??1000)-cost;d[p]=(d[p]||0)+1;if(p==='education')d.tolerance=Math.min(100,d.tolerance+2);else d.tolerance=Math.min(100,d.tolerance+3);save(data);render();$('nr-policy-status').textContent='طرح اجرا شد؛ شاخص همزیستی افزایش یافت.';return}
if(e.target.id==='nr-create-motion'){offlineVote();return}
});
$('nr-tolerance-range').addEventListener('input',e=>{const d=current();d.tolerance=+e.target.value;save(data);render()});
function offlineVote(){
const title=$('nr-motion').value.trim()||'قطعنامه پیشنهادی مجمع عمومی';
const select=document.querySelector('#me'),options=[...(select?.options||[])].filter(o=>o.value!==select?.value);
const bots=options.length?options: Array.from({length:12},(_,i)=>({textContent:'کشور ربات '+(i+1),value:'bot'+i}));
let yes=0,no=0,abstain=0;const votes=bots.map((bot,i)=>{const score=((title.length*17+i*29+bot.textContent.length*7)%100);const choice=score<54?'موافق':score<82?'مخالف':'ممتنع';if(choice==='موافق')yes++;else if(choice==='مخالف')no++;else abstain++;return {country:bot.textContent,choice}});
const result={title,yes,no,abstain,votes,at:new Date().toISOString()};let history=[];try{history=JSON.parse(localStorage.getItem(voteKey)||'[]')}catch{}history.unshift(result);localStorage.setItem(voteKey,JSON.stringify(history.slice(0,30)));
$('nr-vote-result').innerHTML='<h3>'+esc(title)+'</h3><p>موافق: '+fmt(yes)+' · مخالف: '+fmt(no)+' · ممتنع: '+fmt(abstain)+'</p><b>'+(yes>no?'قطعنامه تصویب شد.':'قطعنامه تصویب نشد.')+'</b><details><summary>مشاهده رأی کشورها</summary>'+votes.map(v=>'<p>'+esc(v.country)+' — '+v.choice+'</p>').join('')+'</details>';
}
const countrySelect=$('me');if(countrySelect)countrySelect.addEventListener('change',render);
if(!data[active])data[active]=defaults();save(data);render();
})();
