/* One shared navigation for every former floating system launcher. */
(()=>{
'use strict';
const hub=document.getElementById('nationcraft-hub');
if(!hub||document.getElementById('nc-unified-features'))return;
const nav=document.createElement('div'),body=document.createElement('section');
nav.id='nc-unified-features';body.id='nc-unified-content';
nav.innerHTML='<h3>سامانه‌های یکپارچه کشور</h3><p>همه ابزارهای مدیریتی در یک محل؛ دکمه شناور جداگانه روی نقشه وجود ندارد.</p><div class="ncu-tabs"></div>';
const tabs=nav.querySelector('.ncu-tabs');
const style=document.createElement('style');
style.textContent=`
#nc-unified-features{margin:16px 0;padding:12px;border:1px solid #355b78;border-radius:14px;background:#10263b;color:#edf5ff;direction:rtl}
#nc-unified-features h3{margin:0 0 5px;color:#f0d18e}#nc-unified-features p{margin:0 0 10px;color:#a9bfd1;font-size:12px;line-height:1.8}
#nc-unified-features .ncu-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#nc-unified-features button{min-width:0;min-height:44px;white-space:normal;border:1px solid #496783;background:#203c57;color:#f2f6fb;border-radius:10px;padding:9px;font:inherit}
#nc-unified-features button.active{background:#bd9147;color:#111;border-color:#f1d18f}
#nc-unified-content{margin-top:10px;min-width:0}
#nc-unified-content>section,#nc-unified-content>div{display:none!important;position:static!important;inset:auto!important;transform:none!important;float:none!important;width:100%!important;max-width:100%!important;max-height:none!important;height:auto!important;margin:0!important;overflow:visible!important;box-shadow:none!important}
#nc-unified-content>*.ncu-active{display:block!important}
#nc-unified-content [hidden]{display:none!important}
#nc-unified-content #nci-panel,#nc-unified-content #ncp-panel,#nc-unified-content #nc-government-panel,#nc-unified-content .nx{background:#0d2032!important;border:0!important;padding:8px!important}
#nc-industry,#nc-population-root,#nc-companies-ui,#nc-utilities-ui,#nc-infrastructure-ui,#nc-economy-root{position:static!important;inset:auto!important;width:100%!important;height:auto!important}
#nci-open,#ncp-open,#ncc-open,#ncu-open,#nci2-open,#nce-open,.nxb,.nfb,.ebb{display:none!important}
#nc-unified-content .nci-grid,#nc-unified-content .ncp-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
@media(max-width:520px){#nc-unified-features .ncu-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
document.head.append(style);
const byId=id=>document.getElementById(id);
const entries=[
 ['government','🏛 حکمرانی و سیاست',()=>byId('nc-government-panel'),()=>byId('nc-government-panel')?.previousElementSibling],
 ['population','👥 جمعیت و جامعه',()=>byId('ncp-panel'),()=>byId('ncp-open')],
 ['industry','🏭 صنعت و منابع',()=>byId('nci-panel'),()=>byId('nci-open')],
 ['infrastructure','🏗 زیرساخت و عمران',()=>byId('nci2-panel'),()=>byId('nci2-open')],
 ['utilities','💧 انرژی و خدمات پایه',()=>byId('ncu-panel'),()=>byId('ncu-open')],
 ['economy','🌐 اقتصاد ملی',()=>byId('nce-panel'),()=>byId('nce-open')],
 ['companies','🏢 شرکت‌ها و بورس',()=>byId('ncc-panel'),()=>byId('ncc-open')],
 ['culture','🎭 فرهنگ و هویت',()=>byId('nc-culture-panel'),()=>byId('nc-culture-panel')?.previousElementSibling],
 ['diplomacy','🤝 دیپلماسی و اتحادها',()=>byId('nc-diplomacy-panel'),()=>byId('nc-diplomacy-panel')?.previousElementSibling],
 ['un','🇺🇳 سازمان ملل',()=>byId('nc-un-panel'),()=>byId('nc-un-panel')?.previousElementSibling],
 ['expansion','⚡ توسعه و پروژه‌ها',()=>document.querySelector('body>.nx:not(.nf):not(.eb)'),()=>document.querySelector('body>.nxb')],
 ['embassy','🏛 سفارتخانه',()=>document.querySelector('body>.nx.eb'),()=>document.querySelector('body>.ebb')],
 ['features','✨ امکانات و رویدادها',()=>document.querySelector('body>.nx.nf'),()=>document.querySelector('body>.nfb')]
];
const panels=new Map(),buttons=new Map();
function open(id){
 for(const [key,p] of panels){p.classList.toggle('ncu-active',key===id);if('hidden'in p)p.hidden=key!==id;}
 for(const [key,b] of buttons)b.classList.toggle('active',key===id);
 const item=entries.find(x=>x[0]===id),p=panels.get(id),launch=item?.[3]();
 if(p&&p.hidden&&launch)launch.click();
 if(p){p.hidden=false;p.classList.add('ncu-active');}
}
function mount(){
 let added=false;
 for(const [id,label,getPanel,getLauncher] of entries){
  if(panels.has(id))continue;
  const p=getPanel();if(!p)continue;
  const launch=getLauncher();
  if(launch){launch.style.display='none';if(p.hidden)launch.click();}
  p.dataset.ncuMoved='1';body.append(p);panels.set(id,p);
  const b=document.createElement('button');b.type='button';b.dataset.ncu=id;b.textContent=label;b.addEventListener('click',()=>open(id));tabs.append(b);buttons.set(id,b);added=true;
 }
 if(added&&!nav.isConnected){hub.append(nav,body);open('government');}
}
mount();
const observer=new MutationObserver(mount);observer.observe(document.body,{childList:true,subtree:true});setTimeout(()=>observer.disconnect(),12000);
})();
