(() => {
const root=document.getElementById('nc-religion-root'); if(!root)return;
const key='nationcraft.religion.v1', voteKey='nationcraft.offline.un.v1';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const getCountry=()=>document.querySelector('#me')?.selectedOptions?.[0]?.textContent?.trim()||'کشور بازیکن';
const load=()=>{try{return JSON.parse(localStorage.getItem(key)||'{}')}catch{return {}}};
const save=x=>localStorage.setItem(key,JSON.stringify(x));
let data=load(),active=getCountry();
const defaults=()=>({religiosity:68,tolerance:72,mosques:0,churches:0,temples:0,culturalCenters:0,education:0,interfaith:0,faiths:{'اسلام':55,'مسیحیت':25,'هندوئیسم':8,'بودایی':5,'یهودیت':2,'سایر / بدون وابستگی':5}});
const current=()=>data[active]||(data[active]=defaults());
root.innerHTML=`
<style>
#nc-religion{margin:12px;padding:16px;border:1px solid #806a43;border-radius:18px;background:radial-gradient(circle at 85% 0%,#45351f 0,#171b23 42%,#0c1420 100%);box-shadow:0 18px 50px #0008;color:#f4ead7;font-family:Tahoma,sans-serif}
#nc-religion h2{font-size:23px;color:#f6d89b;margin:0 0 6px}
#nc-religion .nr-sub{color:#c4b69e;margin:0 0 15px}
#nc-religion .nr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}
#nc-religion .nr-card{background:#1b2632;border:1px solid #5a503e;border-radius:13px;padding:12px}
#nc-religion .nr-card b{color:#ffe0a4}
#nc-religion button{background:linear-gradient(135deg,#76582e,#463820);color:#fff4dc;border:1px solid #aa8952;border-radius:9px;padding:8px 11px;cursor:pointer;margin:3px}
#nc-religion input[type=range]{width:100%;accent-color:#d5ad68}
#nc-religion input[type=text],#nc-religion select{background:#101b27;color:#fff;border:1px solid #65573f;border-radius:8px;padding:8px;max-width:100%}
#nc-religion .nr-bar{height:9px;background:#0b121b;border-radius:10px;overflow:hidden;margin:7px 0}
#nc-religion .nr-fill{height:100%;background:linear-gradient(90deg,#b28a4e,#f2d59a)}
#nc-religion .nr-tabs{display:flex;flex-wrap:wrap;gap:5px;margin:14px 0}
#nc-religion .nr-tabs button.active{background:#a47b3e;color:#17130d}
#nc-religion .nr-pane[hidden]{display:none}
#nc-religion .nr-muted{font-size:12px;color:#c0b39c}
</style>
<section id="nc-religion">
<h2>☪ ✝ بخش دین، فرهنگ و همزیستی</h2><p class="nr-sub">مدیریت تنوع مذهبی، آزادی باور، مراکز دینی و سیاست‌های فرهنگی کشور</p>
<div class="nr-grid">
 <div class="nr-card"><b>کشور فعال</b><h3 id="nr-country"></h3><span class="nr-muted">اطلاعات هر کشور جداگانه ذخیره می‌شود.</span></div>
 <div class="nr-card"><b>درصد مردم دین‌دار</b><h2 id="nr-religiosity">۶۸٪</h2><div class="nr-bar"><div class="nr-fill" id="nr-religiosity-fill"></div></div><input id="nr-religiosity-range" type="range" min="0" max="100"></div>
 <div class="nr-card"><b>آزادی و همزیستی مذهبی</b><h2 id="nr-tolerance">۷۲٪</h2><div class="nr-bar"><div class="nr-fill" id="nr-tolerance-fill"></div></div><input id="nr-tolerance-range" type="range" min="0" max="100"></div>
</div>
<div class="nr-tabs"><button class="active" data-pane="centers">مراکز دینی</button><button data-pane="society">ترکیب جمعیت</button><button data-pane="policy">سیاست‌های فرهنگی</button><button data-pane="offline">سازمان ملل آفلاین</button></div>
<div class="nr-pane" id="nr-centers">
 <div class="nr-grid" id="nr-building-grid"></div>
</div>
<div class="nr-pane" id="nr-society" hidden>
 <div class="nr-card"><b>ترکیب تقریبی جمعیت بر اساس باور</b><p class="nr-muted">این مقادیر داده‌های شبیه‌سازی بازی هستند و قابل ویرایش‌اند؛ لزوماً آمار واقعی کشورها نیستند.</p><div id="nr-faiths"></div><button id="nr-faith-save">ذخیره ترکیب جمعیت</button></div>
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
active=getCountry();const d=current();$('nr-country').textContent=active;
$('nr-religiosity').textContent=fmt(d.religiosity)+'٪';$('nr-religiosity-fill').style.width=d.religiosity+'%';$('nr-religiosity-range').value=d.religiosity;
$('nr-tolerance').textContent=fmt(d.tolerance)+'٪';$('nr-tolerance-fill').style.width=d.tolerance+'%';$('nr-tolerance-range').value=d.tolerance;
$('nr-building-grid').innerHTML=buildingDefs.map(([id,name,icon,cost,desc])=>`<article class="nr-card"><b>${icon} ${name}</b><h2>${fmt(d[id])}</h2><p class="nr-muted">${desc}</p><button data-build="${id}">ساخت · ${cost} طلا</button></article>`).join('');
$('nr-faiths').innerHTML=Object.entries(d.faiths).map(([name,v],i)=>`<label style="display:block;margin:10px 0">${esc(name)} · <b id="nr-fv-${i}">${fmt(v)}٪</b><input type="range" min="0" max="100" value="${v}" data-faith="${esc(name)}"></label>`).join('');
}
root.addEventListener('click',e=>{
const tab=e.target.closest('[data-pane]');if(tab){root.querySelectorAll('.nr-tabs button').forEach(b=>b.classList.toggle('active',b===tab));root.querySelectorAll('.nr-pane').forEach(p=>p.hidden=p.id!=='nr-'+tab.dataset.pane);return}
const build=e.target.closest('[data-build]');if(build){const d=current(),def=buildingDefs.find(x=>x[0]===build.dataset.build);if((d.treasury??1000)<def[3]){alert('بودجه کافی نیست.');return}d.treasury=(d.treasury??1000)-def[3];d[build.dataset.build]++;save(data);render();return}
const policy=e.target.closest('[data-policy]');if(policy){const d=current(),p=policy.dataset.policy,cost=p==='education'?40:35;if((d.treasury??1000)<cost){alert('بودجه کافی نیست.');return}d.treasury=(d.treasury??1000)-cost;d[p]=(d[p]||0)+1;if(p==='education')d.tolerance=Math.min(100,d.tolerance+2);else d.tolerance=Math.min(100,d.tolerance+3);save(data);render();$('nr-policy-status').textContent='طرح اجرا شد؛ شاخص همزیستی افزایش یافت.';return}
if(e.target.id==='nr-faith-save'){const d=current();root.querySelectorAll('[data-faith]').forEach(x=>d.faiths[x.dataset.faith]=+x.value);save(data);render();return}
if(e.target.id==='nr-create-motion'){offlineVote();return}
});
['nr-religiosity-range','nr-tolerance-range'].forEach(id=>$(id).addEventListener('input',e=>{const d=current(),field=id.includes('religiosity')?'religiosity':'tolerance';d[field]=+e.target.value;save(data);render()}));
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