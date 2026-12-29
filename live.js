// نمای زنده: شهر، کشورک‌ها، ساختمان‌ها، ارتش و استان‌بندی
(()=>{
const KEY='nc.live.v1',view=document.getElementById('view'),map=document.getElementById('map');
let S={prov:{}};try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}},n=v=>Math.round(v).toLocaleString('fa-IR');
B.housing=['مسکن',100,'جمعیت +'];
const stage=Object.assign(document.createElement('div'),{id:'nc-live',hidden:true});view.after(stage);
const css=document.head.appendChild(document.createElement('style'));css.textContent='#nc-live{margin:8px;display:grid;gap:8px}#nc-live[hidden]{display:none}#nc-live svg{width:100%;height:auto;max-height:70vh;border-radius:14px;background:#12314f}#nc-live text{fill:#fff;font:bold 12px Tahoma;text-anchor:middle;stroke:none}#nc-live .walk{animation:ncw linear infinite alternate}@keyframes ncw{to{transform:translateX(90px)}}#nc-live path{stroke-width:1}';
let cur=null,editing=false;
const ball=(o,x,y,r)=>`<g transform="translate(${x},${y})"><image href="${D[o].flag}" x="${-r}" y="${-r}" width="${2*r}" height="${2*r}" preserveAspectRatio="xMidYMid slice" style="clip-path:circle(50%)"/><circle r="${r}" fill="none" stroke="#111" stroke-width="1.5"/>${[-1,1].map(k=>`<circle cx="${k*r*.36}" cy="${-r*.15}" r="${r*.27}" fill="#fff" stroke="#111"/><circle cx="${k*r*.36}" cy="${-r*.1}" r="${r*.12}" fill="#111"/>`).join('')}</g>`;
// [رنگ، عرض، ارتفاع، نشان]
const LOOK={market:['#e0a040',60,45,'🏪'],farm:['#7fae4a',80,22,'🌾'],barracks:['#6b7b52',70,40,'🎖'],fort:['#8d8d95',60,70,'🏰'],port:['#3f7fb5',70,35,'⚓'],factory:['#a4553f',80,60,'🏭'],nuclear:['#c9ced6',60,85,'☢️'],housing:['#d9c2a0',40,60,'🏠']};
function city(i){const r=R[i],war=r.o!==me&&atWar(me,r.o);let x=20,row=0,h='';
 const list=Object.keys(r.b).flatMap(k=>k==='housing'?Array(Math.min(8,+r.b[k])).fill(k):[k]);
 for(const k of list){const[col,w,ht,icon]=LOOK[k]||['#999',50,40,'🏢'];if(x+w>880){x=20;row++}const base=300-row*105;
  h+=`<rect x="${x}" y="${base-ht}" width="${w}" height="${ht}" rx="4" fill="${col}" stroke="#222"/>${[0,1,2].map(j=>`<rect x="${x+6+j*(w-18)/2}" y="${base-ht+8}" width="7" height="9" fill="#ffe9a3"/>`).join('')}<text x="${x+w/2}" y="${base-ht-6}" style="font-size:18px">${icon}</text>`;x+=w+14}
 for(let j=0;j<Math.max(3,Math.min(12,Math.round(r.pop/8)));j++)h+=`<g class="walk" style="animation-duration:${4+j%5}s">${ball(r.o,30+(j*137)%740,325+(j%3)*26,13)}</g>`;
 for(let j=0;j<Math.min(8,Math.ceil(r.a/12));j++){const sx=40+j*42;h+=ball(r.o,sx,415,11)+`<path d="M${sx-12} 405q12-18 24 0z" fill="#3d5c2e"/><rect x="${sx+9}" y="402" width="3" height="24" fill="#222"/>`}
 for(let j=0;j<Math.min(4,Math.floor(r.a/30)+(r.b.factory?1:0));j++){const tx=470+j*100;h+=`<rect x="${tx}" y="418" width="60" height="14" rx="7" fill="#222"/><rect x="${tx+8}" y="404" width="44" height="16" fill="#587a3a"/><rect x="${tx+18}" y="392" width="24" height="14" rx="5" fill="#46652d"/><rect x="${tx+40}" y="396" width="34" height="5" fill="#222"/>`+ball(r.o,tx+28,388,8)}
 return`<svg viewBox="0 0 900 450" role="img" aria-label="نمای زنده ${D[i].name}"><rect width="900" height="300" fill="${war?'#7a4a46':'#6fb3dc'}"/><rect y="300" width="900" height="150" fill="#6f9f55"/><rect y="370" width="900" height="70" fill="#5b5f66"/>${h}${war?'<text x="450" y="30" style="font-size:22px">🔥 در جنگ 🔥</text>':''}</svg>`}
// خانه‌ی ورونوی هر استان: برش مستطیل با عمودمنصف‌ها
function cell(s,all,box){let poly=box;for(const o of all){if(o===s)continue;const a=o[0]-s[0],b=o[1]-s[1],c=(o[0]**2+o[1]**2-s[0]**2-s[1]**2)/2,side=p=>a*p[0]+b*p[1]-c,out=[];
 poly.forEach((p,j)=>{const q=poly[(j+1)%poly.length],u=side(p),v=side(q);if(u<=0)out.push(p);if(u*v<0){const t=u/(u-v);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}});poly=out}return poly}
function country(i){const c=D[i],m=Math.max(c.w,c.h)*.08+1,x=c.x-c.w/2-m,y=c.y-c.h/2-m,w=c.w+2*m,h=c.h+2*m,u=Math.max(w,h*1.8)/100,seeds=S.prov[i]||[],box=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
 return`<svg id="nc-cmap" viewBox="${x} ${y} ${w} ${h}" style="cursor:${editing?'crosshair':'default'}"><clipPath id="nc-clip"><path d="${c.d}"/></clipPath><path d="${c.d}" fill="#c9b98a" stroke="#fff" style="stroke-width:${u*.5}"/><g clip-path="url(#nc-clip)">${seeds.map((s,j)=>`<polygon points="${cell(s,seeds,box).join(' ')}" fill="hsl(${j*67%360} 50% 55%)" stroke="#fff" stroke-width="${u*.4}"/>`).join('')}</g>${seeds.map(s=>`<circle cx="${s[0]}" cy="${s[1]}" r="${u*.7}" fill="#111"/><text x="${s[0]}" y="${s[1]-u*1.5}" style="font-size:${u*3}px">${s[2].replace(/[<&]/g,'')}</text>`).join('')}</svg>`}
function draw(){const i=cur,r=R[i],own=r.o===me,cnt=+r.b.housing||0,cost=100+cnt*40;
 stage.innerHTML=`<div class="bar"><b>${D[i].name}</b><span>جمعیت ${n(r.pop)} · سرباز ${n(r.a)} · مسکن ${n(cnt)} · استان ${n((S.prov[i]||[]).length)}</span><button data-l="close">🌍 بازگشت به نقشه</button></div>${city(i)}${own?`<div class="bar"><button data-l="house" ${N[me].gold<cost?'disabled':''}>🏠 ساخت مسکن (${n(cost)} طلا · جمعیت +)</button>${['market','farm','factory','barracks','nuclear'].map(k=>`<button data-l="b:${k}" ${r.b[k]||N[me].gold<B[k]?.[1]?'disabled':''}>${LOOK[k][3]} ${B[k]?.[0]} (${n(B[k]?.[1])})</button>`).join('')}</div>`:''}<b>نقشه و استان‌ها</b>${own?`<div class="bar"><button data-l="edit">${editing?'✓ پایان استان‌بندی':'✏️ استان‌بندی (روی نقشه بزن)'}</button><button data-l="undo">حذف آخرین استان</button></div>`:''}${country(i)}`}
function open(i){cur=i;editing=false;stage.hidden=false;view.hidden=true;view.style.display='none';draw();stage.scrollIntoView({block:'start'})}
const close=()=>{stage.hidden=true;view.hidden=false;view.style.display=''};
stage.onclick=e=>{const k=e.target.closest('[data-l]')?.dataset.l,i=cur,r=R[i];
 if(k==='close')return close();
 const s=e.target.closest('#nc-cmap');if(s&&editing&&r.o===me){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(s.getScreenCTM().inverse());if(!s.querySelector('path:not(clipPath path)').isPointInFill(p))return;const name=prompt('نام استان:',`استان ${n((S.prov[i]||[]).length+1)}`);if(!name)return;(S.prov[i]||=[]).push([+p.x.toFixed(2),+p.y.toFixed(2),name.slice(0,20)]);save();return draw()}
 if(!k||r.o!==me)return;
 if(k==='edit')editing=!editing;if(k==='undo'){S.prov[i]?.pop();save()}
 if(k==='house'){const c=+r.b.housing||0,cost=100+c*40;if(N[me].gold<cost)return;N[me].gold-=cost;r.b.housing=c+1;r.pop+=6}
 if(k.startsWith('b:'))build(me,i,k.slice(2));render();draw()};
// دکمه‌ی قبلی «نمای زنده» به این نما وصل می‌شود؛ کلیک دوباره روی کشور انتخاب‌شده هم بازش می‌کند.
setTimeout(()=>{const old=document.getElementById('city3-open');if(!old)return;const btn=old.cloneNode(true);old.replaceWith(btn);btn.onclick=()=>stage.hidden?open(target??sel??R.findIndex(r=>r.o===me)):close()},1500);
let last=null;map.addEventListener('click',e=>{const j=paths.indexOf(e.target);if(j>=0&&j===last)open(j);last=j});
let t=turn;setInterval(()=>{if(!R||turn===t)return;if(turn<t){S={prov:{}};save();close()}else R.forEach(r=>{if(r.b.housing)r.pop+=.4*r.b.housing});t=turn;if(!stage.hidden&&!editing)draw()},700);
})();
