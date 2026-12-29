/* One in-page navigation for legacy floating feature panels. */
(()=>{
'use strict';
const hub=document.getElementById('nationcraft-hub');
if(!hub||document.getElementById('nc-unified-features'))return;
const nav=document.createElement('div'),body=document.createElement('section');
nav.id='nc-unified-features';body.id='nc-unified-content';
nav.innerHTML='<h3>سامانه‌های یکپارچه کشور</h3><p>همه ابزارهای مدیریتی در همین بخش؛ بدون دکمه شناور روی نقشه.</p><div class="ncu-tabs"></div>';
const tabs=nav.querySelector('.ncu-tabs');
const style=document.createElement('style');
style.textContent=`
#nc-unified-features{margin:16px 0;padding:12px;border:1px solid #355b78;border-radius:14px;background:#10263b;color:#edf5ff;direction:rtl}
#nc-unified-features h3{margin:0 0 5px;color:#f0d18e}
#nc-unified-features p{margin:0 0 10px;color:#a9bfd1;font-size:12px;line-height:1.8}
#nc-unified-features .ncu-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#nc-unified-features button{min-width:0;min-height:44px;white-space:normal;border:1px solid #496783;background:#203c57;color:#f2f6fb;border-radius:10px;padding:9px;font:inherit}
#nc-unified-features button.active{background:#bd9147;color:#111;border-color:#f1d18f}
#nc-unified-content{margin-top:10px;min-width:0}
#nc-unified-content>*{display:none!important;position:static!important;inset:auto!important;transform:none!important;float:none!important;width:100%!important;max-width:100%!important;max-height:none!important;height:auto!important;margin:0!important;overflow:visible!important;box-shadow:none!important}
#nc-unified-content>*.ncu-active{display:block!important}
#nc-unified-content #nci-panel,#nc-unified-content #ncp-panel,#nc-unified-content #nc-government-panel,#nc-unified-content .nx,#nc-unified-content .nf{background:#0d2032!important;border:0!important;padding:8px!important}
#nc-unified-content #nci-panel[hidden],#nc-unified-content #ncp-panel[hidden],#nc-unified-content #nc-government-panel[hidden],#nc-unified-content .nx[hidden],#nc-unified-content .nf[hidden]{display:none!important}
#nc-industry,#nc-population-root{position:static!important;inset:auto!important;width:100%!important;height:auto!important}
#nci-open,#ncp-open,.nxb,.nfb,#nc-government-panel+button{display:none!important}
#nc-unified-content .nci-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
@media(max-width:520px){#nc-unified-features .ncu-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
document.head.append(style);
const entries=[
 {id:'government',label:'🏛 حکمرانی و سیاست',panel:()=>document.getElementById('nc-government-panel'),launcher:()=>{const p=document.getElementById('nc-government-panel');return p?.previousElementSibling}},
 {id:'population',label:'👥 جمعیت و جامعه',panel:()=>document.getElementById('ncp-panel'),launcher:()=>document.getElementById('ncp-open')},
 {id:'industry',label:'🏭 صنعت و منابع',panel:()=>document.getElementById('nci-panel'),launcher:()=>document.getElementById('nci-open')},
 {id:'expansion',label:'⚡ توسعه و پروژه‌ها',panel:()=>document.querySelector('body>.nx'),launcher:()=>document.querySelector('body>.nxb')},
 {id:'features',label:'✨ امکانات و رویدادها',panel:()=>document.querySelector('body>.nf'),launcher:()=>document.querySelector('body>.nfb')}
];
const panels=new Map();
function open(id){
 const item=entries.find(x=>x.id===id);if(!item)return;
 for(const [key,p] of panels){p.classList.toggle('ncu-active',key===id);if('hidden'in p)p.hidden=key!==id;}
 tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.ncu===id));
 const p=panels.get(id),launch=item.launcher();
 if(p&&p.hidden&&launch)launch.click();
 if(p){p.hidden=false;p.classList.add('ncu-active');}
}
function mount(){
 let added=0;
 for(const item of entries){
  let p=item.panel();if(!p)continue;
  if(!p.dataset.ncuMoved){const launch=item.launcher();if(launch){launch.style.display='none';if(p.hidden&&item.id!=='government')launch.click();}
   p.dataset.ncuMoved='1';body.append(p);panels.set(item.id,p);
   const b=document.createElement('button');b.type='button';b.dataset.ncu=item.id;b.textContent=item.label;b.addEventListener('click',()=>open(item.id));tabs.append(b);added++;
  }
 }
 if(added&&!nav.isConnected){hub.append(nav,body);open('government');}
}
mount();
const observer=new MutationObserver(()=>mount());
observer.observe(document.body,{childList:true,subtree:true});
setTimeout(()=>observer.disconnect(),10000);
})();
