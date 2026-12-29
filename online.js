import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Public Supabase client configuration: set once here, not in the player's UI.
// Never put a service_role key in this file.
const SUPABASE_URL = 'https://gxpkempxygvbpwfmybxe.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_ks7ZUZts3OKJCdpovEX00g_wAWxFnbZ';

const root = document.getElementById('nc-online-root');
if (root) {
  root.innerHTML = `<style>
#nc-online{font-family:Tahoma,sans-serif;background:radial-gradient(circle at 10% 0%,#1d4262 0,#0b1929 48%,#081321 100%)!important;border:1px solid #3e668b!important;box-shadow:0 18px 48px #0008}
#nc-online h2{font-size:22px;color:#b8e2ff;margin:4px 0 14px}
#nc-online input,#nc-online textarea{background:#091827;color:#eef7ff;border:1px solid #345675;border-radius:9px;padding:10px;max-width:100%}
#nc-online button{background:linear-gradient(135deg,#1b527b,#173a5a);border:1px solid #4e86ad;border-radius:10px;padding:9px 14px;cursor:pointer}
#nc-online button:hover{filter:brightness(1.25)}
#nc-online .nc-connect-card{padding:13px;border-radius:12px;background:#102b42;border:1px solid #315a78;margin-bottom:12px}
#nc-online .nc-tab{padding:12px;background:#0a1928;border-radius:12px}
</style>
  <section id="nc-online" style="margin:12px;padding:14px;border:1px solid #36516d;border-radius:16px;background:#0e2033;color:#e8eef5">
    <h2>🌐 مرکز آنلاین و سازمان ملل</h2>
    <div class="nc-connect-card"><b>اتصال به شبکه جهانی NATIONCRAFT</b><p id="nc-status">در حال بررسی اتصال...</p></div>
    <div id="nc-auth" style="display:flex;gap:8px;flex-wrap:wrap">
      <input id="nc-email" type="email" placeholder="ایمیل">
      <input id="nc-password" type="password" placeholder="رمز عبور">
      <button id="nc-signup">ثبت‌نام</button><button id="nc-login">ورود</button><button id="nc-logout">خروج</button>
    </div>
    <div id="nc-profile" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
      <input id="nc-display" placeholder="نام بازیکن"><input id="nc-country" maxlength="3" placeholder="کد کشور (مثلاً IR)">
      <button id="nc-save-profile">ثبت کشور بازیکن</button>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0">
      <button data-tab="global">چت عمومی</button><button data-tab="private">چت خصوصی</button><button data-tab="un">سازمان ملل</button>
    </div>
    <div id="nc-global" class="nc-tab">
      <div id="nc-global-feed" style="height:180px;overflow:auto;background:#091725;padding:8px;border-radius:8px"></div>
      <input id="nc-global-text" maxlength="2000" placeholder="پیام عمومی"><button id="nc-global-send">ارسال</button>
    </div>
    <div id="nc-private" class="nc-tab" hidden>
      <input id="nc-recipient" placeholder="شناسه کاربری گیرنده (UUID)"><div id="nc-private-feed" style="height:150px;overflow:auto"></div>
      <input id="nc-private-text" maxlength="2000" placeholder="پیام خصوصی"><button id="nc-private-send">ارسال خصوصی</button>
    </div>
    <div id="nc-un" class="nc-tab" hidden>
      <h3>قطعنامه‌های مجمع عمومی</h3>
      <input id="nc-resolution-title" placeholder="عنوان قطعنامه"><textarea id="nc-resolution-body" placeholder="متن پیشنهاد" rows="3"></textarea>
      <button id="nc-propose">ثبت پیشنهاد</button><div id="nc-resolutions"></div>
      <hr><h3>ثبت اعتراض دیپلماتیک</h3><input id="nc-against" placeholder="کد کشور مورد اعتراض"><input id="nc-complaint-title" placeholder="موضوع">
      <textarea id="nc-complaint-body" rows="3" placeholder="شرح مستند اعتراض (حداقل ۲۰ نویسه)"></textarea><button id="nc-complaint-send">ثبت اعتراض</button>
    </div>
  </section>`;
  const $ = id => document.getElementById(id);
  let sb=null, user=null, profile=null, channel=null;
  const status = t => $('nc-status').textContent=t;
  const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const need = () => { if(!sb||!user) throw Error('ابتدا به Supabase متصل شوید و وارد حساب شوید.'); };
  if(SUPABASE_URL.startsWith('https://') && !SUPABASE_ANON_KEY.includes('PASTE_')) {
    sb=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
    sb.auth.getSession().then(async({data})=>{user=data.session?.user||null;status(user?'اتصال برقرار است؛ وارد حساب شده‌اید.':'اتصال برقرار است؛ ایمیل خود را وارد کنید.');await refresh();});
  } else {
    status('تنظیمات Supabase باید یک‌بار در فایل online.js وارد شود.');
  }
  $('nc-signup').onclick=async()=>{try{if(!sb)throw Error('ابتدا اتصال را برقرار کنید.');const {error}=await sb.auth.signUp({email:$('nc-email').value,password:$('nc-password').value});if(error)throw error;status('ثبت‌نام انجام شد؛ در صورت فعال بودن تأیید ایمیل، ایمیل خود را تأیید کنید.')}catch(e){status(e.message)}};
  $('nc-login').onclick=async()=>{try{if(!sb)throw Error('ابتدا اتصال را برقرار کنید.');const {data,error}=await sb.auth.signInWithPassword({email:$('nc-email').value,password:$('nc-password').value});if(error)throw error;user=data.user;await refresh();status('ورود موفق بود.')}catch(e){status(e.message)}};
  $('nc-logout').onclick=async()=>{if(sb)await sb.auth.signOut();user=null;profile=null;status('خارج شدید.');};
  async function refresh(){if(!sb||!user)return;const {data,error}=await sb.from('nc_players').select('*').eq('id',user.id).maybeSingle();if(error){status(error.message);return}profile=data;if(profile){$('nc-display').value=profile.display_name;$('nc-country').value=profile.country_code}await loadGlobal();await loadResolutions();subscribe();}
  $('nc-save-profile').onclick=async()=>{try{need();const row={id:user.id,display_name:$('nc-display').value.trim()||'Player',country_code:$('nc-country').value.trim().toUpperCase()};if(!/^[A-Z]{2,3}$/.test(row.country_code))throw Error('کد کشور باید ۲ یا ۳ حرف انگلیسی باشد.');const {data,error}=await sb.from('nc_players').upsert(row).select().single();if(error)throw error;profile=data;status('پروفایل بازیکن ذخیره شد.');}catch(e){status(e.message)}};
  async function loadGlobal(){if(!sb||!user)return;const {data,error}=await sb.from('nc_chat_messages').select('id,body,created_at,sender_id').eq('room','global').order('created_at',{ascending:true}).limit(100);if(error){status(error.message);return}$('nc-global-feed').innerHTML=(data||[]).map(m=>'<p>'+esc(m.sender_id.slice(0,8))+' · '+esc(new Date(m.created_at).toLocaleString())+'<br>'+esc(m.body)+'</p>').join('');}
  $('nc-global-send').onclick=async()=>{try{need();const body=$('nc-global-text').value.trim();if(!body)return;const {error}=await sb.from('nc_chat_messages').insert({sender_id:user.id,room:'global',body});if(error)throw error;$('nc-global-text').value='';await loadGlobal()}catch(e){status(e.message)}};
  $('nc-private-send').onclick=async()=>{try{need();const recipient=$('nc-recipient').value.trim(),body=$('nc-private-text').value.trim();if(!recipient||!body)throw Error('شناسه گیرنده و متن پیام لازم است.');const {error}=await sb.from('nc_chat_messages').insert({sender_id:user.id,recipient_id:recipient,room:'private',body});if(error)throw error;$('nc-private-text').value='';await loadPrivate()}catch(e){status(e.message)}};
  async function loadPrivate(){if(!sb||!user)return;const recipient=$('nc-recipient').value.trim();if(!recipient)return;const {data,error}=await sb.from('nc_chat_messages').select('*').eq('room','private').or('sender_id.eq.'+user.id+',recipient_id.eq.'+user.id).order('created_at').limit(100);if(error){status(error.message);return}$('nc-private-feed').innerHTML=(data||[]).filter(m=>m.sender_id===recipient||m.recipient_id===recipient).map(m=>'<p>'+esc(m.sender_id.slice(0,8))+': '+esc(m.body)+'</p>').join('');}
  async function loadResolutions(){if(!sb||!user)return;const {data,error}=await sb.from('nc_un_resolutions').select('*').order('created_at',{ascending:false}).limit(50);if(error){status(error.message);return}$('nc-resolutions').innerHTML=(data||[]).map(r=>'<article style="padding:10px;margin:8px 0;background:#142b42;border-radius:8px"><b>'+esc(r.title)+'</b><p>'+esc(r.body)+'</p><small>'+esc(r.status)+' · '+esc(r.chamber)+'</small><br>'+['yes','no','abstain'].map(v=>'<button data-vote="'+r.id+'" data-choice="'+v+'">'+({yes:'موافق',no:'مخالف',abstain:'ممتنع'}[v])+'</button>').join('')+'</article>').join('');}
  $('nc-propose').onclick=async()=>{try{need();if(!profile)throw Error('ابتدا پروفایل و کشور را ثبت کنید.');const {error}=await sb.from('nc_un_resolutions').insert({title:$('nc-resolution-title').value.trim(),body:$('nc-resolution-body').value.trim(),created_by:user.id});if(error)throw error;await loadResolutions();status('قطعنامه ثبت شد.')}catch(e){status(e.message)}};
  $('nc-resolutions').onclick=async e=>{const b=e.target.closest('[data-vote]');if(!b)return;try{need();const {error}=await sb.rpc('nc_cast_vote',{p_resolution:b.dataset.vote,p_choice:b.dataset.choice});if(error)throw error;status('رأی کشور شما در سرور ثبت شد.');}catch(e){status(e.message)}};
  $('nc-complaint-send').onclick=async()=>{try{need();if(!profile)throw Error('ابتدا پروفایل را ثبت کنید.');const {error}=await sb.from('nc_un_complaints').insert({filed_by:user.id,country_code:profile.country_code,against_country:$('nc-against').value.trim().toUpperCase(),subject:$('nc-complaint-title').value.trim(),details:$('nc-complaint-body').value.trim()});if(error)throw error;status('اعتراض دیپلماتیک ثبت شد.')}catch(e){status(e.message)}};
  document.querySelectorAll('#nc-online [data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('#nc-online .nc-tab').forEach(x=>x.hidden=true);$('nc-'+b.dataset.tab).hidden=false;if(b.dataset.tab==='private')loadPrivate()});
  function subscribe(){if(channel||!sb)return;channel=sb.channel('nc-live').on('postgres_changes',{event:'*',schema:'public',table:'nc_chat_messages'},()=>{loadGlobal();loadPrivate()}).on('postgres_changes',{event:'*',schema:'public',table:'nc_un_resolutions'},loadResolutions).subscribe();}
  // Supabase client configuration is loaded from this source file.
}
