/* NATIONCRAFT — compact hierarchical navigation with live menu search */
(()=>{
'use strict';
const HUB='nationcraft-hub';
const entries=[
 ['government','🏛 حکمرانی و سیاست','مدیریت کشور'],
 ['population','👥 جمعیت و جامعه','مدیریت کشور'],
 ['culture','🎭 فرهنگ و هویت','مدیریت کشور'],
 ['industry','🏭 صنعت و منابع','اقتصاد و توسعه'],
 ['infrastructure','🏗 زیرساخت و عمران','اقتصاد و توسعه'],
 ['utilities','💧 انرژی و خدمات پایه','اقتصاد و توسعه'],
 ['economy','🌐 اقتصاد و تجارت','اقتصاد و توسعه'],
 ['companies','🏢 شرکت‌ها و بورس','اقتصاد و توسعه'],
 ['expansion','🗺 توسعه سرزمین','اقتصاد و توسعه'],
 ['diplomacy','🤝 دیپلماسی و اتحادها','روابط بین‌الملل'],
 ['un','🇺🇳 سازمان ملل','روابط بین‌الملل'],
 ['embassy','🏛 سفارتخانه','روابط بین‌الملل'],
 ['features','📰 رویدادها و امکانات','روابط بین‌الملل']
];
const groups=['مدیریت کشور','اقتصاد و توسعه','روابط بین‌الملل'];
const keywords={industry:'معدن کارخانه تولید مواد اولیه انبار منابع پالایشگاه صادرات واردات',infrastructure:'جاده راه آهن بندر فرودگاه بیمارستان مدرسه پروژه',utilities:'برق آب انرژی اینترنت خدمات',economy:'بازار تجارت قرارداد صادرات واردات قیمت',companies:'شرکت سهام بورس سرمایه گذاری',population:'جمعیت اشتغال رفاه خانوار مهاجرت',government:'دولت وزارتخانه انتخابات سیاست',diplomacy:'اتحاد پیمان روابط خارجی',un:'سازمان ملل رای گیری قطعنامه',culture:'هنر زبان میراث فرهنگ'};
const byId=id=>document.getElementById(id);
let hub=null,nav=null,host=null,content=null,active='government',observer=null,navObserver=null;
const panelFor={
 government:()=>byId('nc-government-panel'),
 population:()=>byId('ncp-panel'),
 industry:()=>byId('nci-panel'),
 infrastructure:()=>byId('nci2-panel'),
 utilities:()=>byId('ncu-panel'),
 economy:()=>byId('nce-panel'),
 companies:()=>byId('ncc-panel'),
 culture:()=>byId('nc-culture-panel'),
 diplomacy:()=>byId('nc-diplomacy-panel'),
 un:()=>byId('nc-un-panel'),
 expansion:()=>document.querySelector('body>.nx:not(.nf):not(.eb)'),
 embassy:()=>document.querySelector('body>.nx.eb'),
 features:()=>document.querySelector('body>.nx.nf')
};
const launcherFor={
 industry:()=>byId('nci-open'),population:()=>byId('ncp-open'),
 infrastructure:()=>byId('nci2-open'),utilities:()=>byId('ncu-open'),
 economy:()=>byId('nce-open'),companies:()=>byId('ncc-open'),
 expansion:()=>document.querySelector('body>.nxb'),
 embassy:()=>document.querySelector('body>.ebb'),
 features:()=>document.querySelector('body>.nfb')
};
const styleText=`
#nationcraft-hub #nh-nav{display:block!important;margin:10px 0!important}
#nc-menu-search{width:100%;padding:11px 13px!important;border:1px solid #55758d!important;border-radius:12px!important;background:#071726!important;color:#fff!important;font:inherit!important;box-sizing:border-box!important;margin:0 0 9px!important}
#nc-menu-groups{display:grid;grid-template-columns:1fr 1fr;gap:7px;align-items:start}
#nc-menu-groups details{min-width:0;border:1px solid #34536d;border-radius:12px;background:#10263a;overflow:hidden}
#nc-menu-groups summary{cursor:pointer;list-style:none;padding:11px 12px;color:#f0d18e;font-weight:700;font-size:13px}
#nc-menu-groups summary::-webkit-details-marker{display:none}
#nc-menu-groups details[open] summary{background:#193750;border-bottom:1px solid #34536d}
#nc-menu-groups .nc-menu-items{display:grid;gap:5px;padding:7px}
#nc-menu-groups button{width:100%;min-width:0;text-align:right;white-space:normal;overflow-wrap:anywhere;padding:8px 10px!important;min-height:38px!important;border-radius:9px!important;background:#183149!important;border:1px solid #34536d!important;color:#eaf2fa!important;font-size:12px!important}
#nc-menu-groups button.active{background:#17634f!important;border-color:#55cba0!important;color:#fff!important}
#nc-menu-groups button[hidden],#nc-menu-groups details[hidden]{display:none!important}
#nc-unified-content{margin-top:10px;min-width:0;direction:rtl}
#nc-unified-content>section,#nc-unified-content>div{display:none!important;position:static!important;inset:auto!important;transform:none!important;float:none!important;width:100%!important;max-width:100%!important;max-height:none!important;height:auto!important;margin:0!important;overflow:visible!important;box-shadow:none!important}
#nc-unified-content>*.ncu-active{display:block!important}
#nc-unified-content [hidden]{display:none!important}
#nc-unified-content #nci-panel,#nc-unified-content #ncp-panel,#nc-unified-content #nc-government-panel,#nc-unified-content .nx{background:#0d2032!important;border:0!important;padding:8px!important}
#nc-industry,#nc-population-root,#nc-companies-ui,#nc-utilities-ui,#nc-infrastructure-ui,#nc-economy-root{position:static!important;inset:auto!important;width:100%!important;height:auto!important}
#nci-open,#ncp-open,#ncc-open,#ncu-open,#nci2-open,#nce-open,.nxb,.nfb,.ebb{display:none!important}
@media(max-width:520px){#nc-menu-groups{grid-template-columns:1fr}#nc-menu-groups summary{padding:10px 11px}}
`;
function ensureShell(){
 hub=byId(HUB);nav=hub?.querySelector('#nh-nav');host=hub?.querySelector('#nh-content');
 if(!hub||!nav||!host)return false;
 let s=byId('nc-menu-style');if(!s){s=document.createElement('style');s.id='nc-menu-style';s.textContent=styleText;document.head.append(s);}
 let search=byId('nc-menu-search'),groupsEl=byId('nc-menu-groups');
 if(!search){search=document.createElement('input');search.id='nc-menu-search';search.type='search';search.placeholder='جست‌وجو بین منوها… مثل صنعت، معدن، تجارت';search.setAttribute('aria-label','جست‌وجو بین منوها');search.addEventListener('input',()=>filterMenus(search.value));}
 if(!groupsEl){groupsEl=document.createElement('div');groupsEl.id='nc-menu-groups';}
 if(!search.isConnected||!groupsEl.isConnected)nav.replaceChildren(search,groupsEl);
 content=byId('nc-unified-content');
 if(!content){content=document.createElement('section');content.id='nc-unified-content';content.setAttribute('aria-live','polite');host.append(content);}
 buildMenu();
 return true;
}
function buildMenu(){
 const groupRoot=byId('nc-menu-groups');if(!groupRoot)return;
 const query=(byId('nc-menu-search')?.value||'').trim().toLocaleLowerCase();
 groupRoot.innerHTML='';
 for(const group of groups){
  const d=document.createElement('details');d.dataset.group=group;
  d.open=!!query||group==='اقتصاد و توسعه';
  const summary=document.createElement('summary');summary.textContent=(group==='مدیریت کشور'?'▾ ':group==='اقتصاد و توسعه'?'▾ ':'▾ ')+group;d.append(summary);
  const list=document.createElement('div');list.className='nc-menu-items';
  for(const item of entries.filter(x=>x[2]===group)){
   const b=document.createElement('button');b.type='button';b.dataset.menuId=item[0];b.dataset.search=(item[1]+' '+(keywords[item[0]]||'')).toLocaleLowerCase();b.textContent=item[1];b.classList.toggle('active',active===item[0]);
   b.addEventListener('click',()=>openEntry(item[0]));list.append(b);
  }
  d.append(list);groupRoot.append(d);
 }
 // The original six command-center tabs are kept, but placed under a compact fourth group.
 const legacy=[['society','👥 جامعه و رفاه عمومی'],['media','📡 رسانه و فضای مجازی'],['culture','🎭 فرهنگ و هنر'],['defense','🛡️ امنیت و دفاع ملی'],['energy','⚛️ انرژی و فناوری'],['budget','💰 بودجه و خزانه']];
 const d=document.createElement('details');d.dataset.group='سیاست‌های ملی';d.open=!!query;
 const summary=document.createElement('summary');summary.textContent='▾ سیاست‌های ملی';d.append(summary);
 const list=document.createElement('div');list.className='nc-menu-items';
 legacy.forEach(([id,label])=>{const b=document.createElement('button');b.type='button';b.dataset.tab=id;b.textContent=label;b.classList.toggle('active',active==='legacy:'+id);b.addEventListener('click',()=>{active='legacy:'+id;});list.append(b);});
 d.append(list);groupRoot.append(d);
 filterMenus(query);
}
function filterMenus(value){
 const q=String(value||'').trim().toLocaleLowerCase();
 const root=byId('nc-menu-groups');if(!root)return;
 root.querySelectorAll('details').forEach(d=>{
  let shown=0;d.querySelectorAll('button').forEach(b=>{const ok=!q||(b.dataset.search||b.textContent).toLocaleLowerCase().includes(q);b.hidden=!ok;if(ok)shown++;});
  d.hidden=shown===0;d.open=!!q||d.dataset.group==='اقتصاد و توسعه';
 });
}
function openEntry(id){
 const p=panelFor[id]?.();if(!p){const b=launcherFor[id]?.();if(b){b.click();setTimeout(()=>mountPanels(),80);}return;}
 const launch=launcherFor[id]?.();
 if(launch&&p.hidden){launch.click();}
 p.hidden=false;
 if(p.parentElement!==content){p.dataset.ncuMoved='1';content.append(p);}
 for(const child of [...content.children]){child.classList.toggle('ncu-active',child===p);child.hidden=child!==p;}
 active=id;buildMenu();
}
function mountPanels(){
 if(!content||!content.isConnected)return;
 for(const [id] of entries){
  const p=panelFor[id]?.();if(!p||p===content||p.dataset.ncuMoved==='1')continue;
  const launch=launcherFor[id]?.();
  if(launch&&p.hidden){launch.click();}
  p.dataset.ncuMoved='1';p.hidden=true;content.append(p);
 }
 if(!content.querySelector('.ncu-active')){
  const first=panelFor.government?.()||panelFor.industry?.();
  if(first){first.hidden=false;first.classList.add('ncu-active');active=first===panelFor.industry?.()?'industry':'government';}
 }
}
function boot(){
 if(!ensureShell())return false;
 mountPanels();
 // Industry can initialize after navigation; observe until its panel is mounted.
 if(observer)observer.disconnect();
 observer=new MutationObserver(()=>{mountPanels();});
 observer.observe(document.body,{childList:true,subtree:true});
 if(navObserver)navObserver.disconnect();
 navObserver=new MutationObserver(()=>{if(!byId('nc-menu-search'))ensureShell();});
 navObserver.observe(nav,{childList:true});
 return true;
}
if(!boot()){
 const wait=new MutationObserver(()=>{if(boot())wait.disconnect();});
 wait.observe(document.documentElement,{childList:true,subtree:true});
 document.addEventListener('DOMContentLoaded',()=>{if(boot())wait.disconnect();},{once:true});
}
})();
