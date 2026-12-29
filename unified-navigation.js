/* Unified navigation: reuse the existing national command-center navigation.
   No second launcher grid or floating buttons are created. */
(()=>{
'use strict';
if(document.getElementById('nc-unified-content'))return;
const boot=()=>{
const hub=document.getElementById('nationcraft-hub');
const nav=hub?.querySelector('#nh-nav');
const contentHost=hub?.querySelector('#nh-content');
if(!hub||!nav||!contentHost)return false;
if(document.getElementById('nc-unified-content'))return true;
const body=document.createElement('section');body.id='nc-unified-content';body.setAttribute('aria-live','polite');
const style=document.createElement('style');
style.textContent=`
#nationcraft-hub #nh-nav{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:7px!important}
#nationcraft-hub #nh-nav button{min-width:0!important;width:100%!important;min-height:44px!important;height:auto!important;white-space:normal!important;overflow-wrap:anywhere!important;font-size:12px!important;padding:9px!important}
#nationcraft-hub #nh-nav button[data-ncu]{border-color:#557b91;background:#1a354b}
#nationcraft-hub #nh-nav button[data-ncu].active{background:#176b58;border-color:#55d6a8;color:#fff}
#nc-unified-content{margin-top:10px;min-width:0;direction:rtl}
#nc-unified-content>section,#nc-unified-content>div{display:none!important;position:static!important;inset:auto!important;transform:none!important;float:none!important;width:100%!important;max-width:100%!important;max-height:none!important;height:auto!important;margin:0!important;overflow:visible!important;box-shadow:none!important}
#nc-unified-content>*.ncu-active{display:block!important}
#nc-unified-content [hidden]{display:none!important}
#nc-unified-content #nci-panel,#nc-unified-content #ncp-panel,#nc-unified-content #nc-government-panel,#nc-unified-content .nx{background:#0d2032!important;border:0!important;padding:8px!important}
#nc-industry,#nc-population-root,#nc-companies-ui,#nc-utilities-ui,#nc-infrastructure-ui,#nc-economy-root{position:static!important;inset:auto!important;width:100%!important;height:auto!important}
#nci-open,#ncp-open,#ncc-open,#ncu-open,#nci2-open,#nce-open,.nxb,.nfb,.ebb{display:none!important}
@media(max-width:360px){#nationcraft-hub #nh-nav{grid-template-columns:1fr!important}}
`;
document.head.append(style);
const byId=id=>document.getElementById(id);
const entries=[
 ['government','🏛 حکمرانی و سیاست',()=>byId('nc-government-panel'),()=>byId('nc-government-panel')?.previousElementSibling],
 ['population','👥 جمعیت و جامعه',()=>byId('ncp-panel'),()=>byId('ncp-open')],
 ['industry','🏭 صنعت و منابع',()=>byId('nci-panel'),()=>byId('nci-open')],
 ['infrastructure','🏗 زیرساخت و عمران',()=>byId('nci2-panel'),()=>byId('nci2-open')],
 ['utilities','💧 انرژی و خدمات پایه',()=>byId('ncu-panel'),()=>byId('ncu-open')],
 ['economy','🌐 اقتصاد و تجارت',()=>byId('nce-panel'),()=>byId('nce-open')],
 ['companies','🏢 شرکت‌ها و بورس',()=>byId('ncc-panel'),()=>byId('ncc-open')],
 ['culture','🎭 فرهنگ و هویت',()=>byId('nc-culture-panel'),()=>byId('nc-culture-panel')?.previousElementSibling],
 ['diplomacy','🤝 دیپلماسی و اتحادها',()=>byId('nc-diplomacy-panel'),()=>byId('nc-diplomacy-panel')?.previousElementSibling],
 ['un','🇺🇳 سازمان ملل',()=>byId('nc-un-panel'),()=>byId('nc-un-panel')?.previousElementSibling],
 ['expansion','🗺 توسعه سرزمین',()=>document.querySelector('body>.nx:not(.nf):not(.eb)'),()=>document.querySelector('body>.nxb')],
 ['embassy','🏛 سفارتخانه',()=>document.querySelector('body>.nx.eb'),()=>document.querySelector('body>.ebb')],
 ['features','📰 رویدادها و امکانات',()=>document.querySelector('body>.nx.nf'),()=>document.querySelector('body>.nfb')]
];
const panels=new Map(),buttons=new Map();let active=null;
function open(id){
 const p=panels.get(id);if(!p)return;
 for(const [key,node] of panels){node.classList.toggle('ncu-active',key===id);node.hidden=key!==id;}
 for(const [key,b] of buttons){b.classList.toggle('active',key===id);b.setAttribute('aria-pressed',String(key===id));}
 active=id;
}
function mount(){
 let changed=false;
 for(const [id,label,getPanel,getLauncher] of entries){
  if(panels.has(id))continue;
  const p=getPanel();if(!p||p===body||p===contentHost)continue;
  const launcher=getLauncher();
  if(launcher){launcher.style.display='none';if(p.hidden)launcher.click();}
  p.dataset.ncuMoved='1';p.hidden=true;body.append(p);panels.set(id,p);
  const b=document.createElement('button');b.type='button';b.dataset.ncu=id;b.textContent=label;b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>open(id));nav.append(b);buttons.set(id,b);changed=true;
 }
 if(!body.isConnected&&panels.size)contentHost.after(body);
 if(changed&&!active)open('government');
}
mount();
const observer=new MutationObserver(mount);observer.observe(document.body,{childList:true,subtree:true});setTimeout(()=>observer.disconnect(),30000);
return true;
};
if(!boot()){
 const wait=new MutationObserver(()=>{if(boot())wait.disconnect();});
 wait.observe(document.documentElement,{childList:true,subtree:true});
 setTimeout(()=>wait.disconnect(),60000);
}
})();
