(()=>{'use strict';
const E=(tag,t,cls)=>{const e=document.createElement(tag);if(t!=null)e.textContent=t;if(cls)e.className=cls;return e;};
const panel=$('kpAccountPanel');
const original=[...panel.children];
const d=E('div',null,'kp-settings');d.id='kpSettings';d.hidden=true;panel.append(d);
const shell=E('div',null,'kp-settings-shell');d.append(shell);let working=false, page=0;
let expanded=new Set();
function closeSettings(){stopActivityView();page++;d.hidden=true;for(const el of original)el.hidden=false;panel.classList.remove('kp-settings-active');panel.style.removeProperty('--kp-settings-height');expanded.clear();}
new MutationObserver(()=>{if(panel.hidden&&!d.hidden)closeSettings();}).observe(panel,{attributes:true,attributeFilter:['hidden']});
const msg=E('p',null,'kp-settings-msg');msg.setAttribute('role','status');
function button(t,fn,cls=''){const b=E('button',t,cls);b.type='button';b.onclick=fn;return b;}
function header(t,back){stopActivityView();page++;shell.replaceChildren();d.scrollTop=0;const h=E('div',null,'kp-settings-head');const name=E('h2',t);name.id='kpSettingsTitle';h.append(button('‹',()=>{if(!working){if(back)home();else closeSettings();}},'kp-settings-back'),name);h.firstChild.setAttribute('aria-label',back?'Hesap Ayarlarına dön':'Profil paneline dön');shell.append(h);msg.textContent='';}
function settingsIcon(t){const paths={'Güvenlik':'M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6z M9 12l2 2 4-4','Gizlilik':'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6','Hesap Yönetimi':'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4 21v-2a8 8 0 0 1 16 0v2','Şifreni değiştir':'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4 M12 15v3','Güvenlik sorusunu değiştir':'M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6z M10 10a2 2 0 1 1 3 2l-1 1v1 M12 17h.01','Aktif oturumlar':'M3 4h18v12H3z M8 20h8 M12 16v4','Giriş geçmişi':'M3 12a9 9 0 1 0 3-7 M3 3v6h6 M12 7v5l3 2','Tüm cihazlardan çıkış yap':'M10 4H5v16h5 M9 12h12m-4-4 4 4-4 4','Engellenenler':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M6 6l12 12','Çevrimiçi durumum':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4','Son görülme':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l4 2','İzleme durumum':'M3 5h18v14H3z M9 9l6 3-6 3z','Arkadaşlık istekleri':'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M2 21v-2a7 7 0 0 1 14 0v2 M19 8v6m-3-3h6','Oda davetleri':'M3 5h18v14H3z M3 5l9 8 9-8','Hesabımı sıfırla':'M3 12a9 9 0 1 0 3-7 M3 3v6h6','Hesabımı sil':'M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7'};const box=E('span',null,'kp-settings-icon');const ns='http://www.w3.org/2000/svg';const svg=document.createElementNS(ns,'svg');for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);const path=document.createElementNS(ns,'path');path.setAttribute('d',paths[t]||paths['Güvenlik']);svg.append(path);box.append(svg);return box;}
function section(t,accordion=false){const s=E(accordion?'details':'section',null,'kp-settings-section');if(accordion){const h=E('summary');const info=E('span',null,'kp-settings-summary-text');info.append(E('strong',t),E('small',({'Güvenlik':'Hesabını koru','Gizlilik':'Görünürlüğünü yönet','Hesap Yönetimi':'Hesap ve kişisel verilerin'})[t]||''));h.append(settingsIcon(t),info);s.append(h);s.open=expanded.has(t);s.addEventListener('toggle',()=>{if(s.open)expanded.add(t);else expanded.delete(t);});const body=E('div',null,'kp-settings-section-body');s.append(body);shell.append(s);return body;}s.append(E('h3',t));shell.append(s);return s;}
function row(s,t,desc,fn,danger=false){const b=button('',fn,'kp-settings-row'+(danger?' danger':''));const text=E('span');text.append(E('strong',t),E('small',desc));b.append(settingsIcon(t),text,E('span','›','kp-settings-arrow'));s.append(b);return b;}
async function verify(pw){const r=await db.auth.signInWithPassword({email:kpAccountEmail(kpAccountProfile.username),password:pw});if(r.error||r.data.user?.id!==kpAccountScope)throw Error('Mevcut şifre doğrulanamadı.');}
function formPage(title,build,save){header(title,true);const f=E('form');shell.append(f);const fields=build(f);const submit=E('button','Kaydet','red');submit.type='submit';f.append(submit,msg);f.onsubmit=async ev=>{ev.preventDefault();if(working)return;working=true;submit.disabled=true;msg.textContent='İşleniyor…';try{await save(fields);f.reset();msg.textContent='İşlem tamamlandı.';}catch(e){msg.textContent=e.message||'İşlem başarısız.';}finally{working=false;submit.disabled=false;}};}
function password(){formPage('Şifreni değiştir',f=>[kpAccountField(f,'Mevcut şifre','current','password','','current-password'),kpAccountField(f,'Yeni şifre','new','password','','new-password'),kpAccountField(f,'Yeni şifre tekrar','repeat','password','','new-password')],async([old,n,r])=>{if(n.value.length<8||n.value!==r.value)throw Error('Yeni şifre en az 8 karakter olmalı ve tekrar eşleşmeli.');await verify(old.value);const res=await db.auth.updateUser({password:n.value});if(res.error)throw res.error;});}
function question(){formPage('Güvenlik sorusunu değiştir',f=>{const p=kpAccountField(f,'Mevcut şifre','password','password','','current-password');const l=E('label','Yeni güvenlik sorusu');const q=E('select');kpQuestions.forEach((v,i)=>q.add(new Option(v,i)));l.append(q);f.append(l);return [p,q,kpAccountField(f,'Yeni güvenlik cevabı','answer','password')];},async([p,q,a])=>{await kpAccountCall({action:'renew',username:kpAccountProfile.username,password:p.value,question:Number(q.value),answer:a.value});});}
async function rpc(a,q=null){const r=await db.rpc('kp_social_action',{p_action:a,p_other:null,p_room:null,p_query:q});if(r.error)throw r.error;return r.data;}
const prefs=[['online','Çevrimiçi durumum'],['last_seen','Son görülme'],['watching','İzleme durumum'],['requests','Arkadaşlık istekleri'],['invites','Oda davetleri']];
const descriptions={online:'Arkadaşların çevrimiçi durumunu görebilsin.',last_seen:'Arkadaşların son görülmeni görebilsin.',watching:'Arkadaşların ne izlediğini görebilsin.',requests:'Arkadaşlık isteği al.',invites:'Arkadaşlarından oda daveti al.'};
function privacySwitches(s){const controls=[];const notice=E('p','Tercihler yükleniyor…','kp-settings-msg');for(const [k,t] of prefs){const r=E('div',null,'kp-privacy-row');const label=E('div',null,'kp-privacy-label');label.append(E('strong',t),E('small',descriptions[k]));const toggle=button('',null,'kp-privacy-switch');toggle.setAttribute('role','switch');toggle.setAttribute('aria-label',t);toggle.disabled=true;toggle.setAttribute('aria-checked','false');toggle.append(E('i'));r.append(settingsIcon(t),label,toggle);s.append(r);controls.push({k,toggle});}s.append(notice);const token=page;rpc('privacy_get').then(current=>{if(token!==page)return;notice.textContent='';for(const {k,toggle} of controls){if(!['friends','everyone','nobody'].includes(current?.[k])){notice.textContent='Bazı tercihler okunamadı.';continue;}toggle.setAttribute('aria-checked',String(current[k]!=='nobody'));toggle.disabled=false;toggle.onclick=async()=>{if(toggle.disabled)return;const was=toggle.getAttribute('aria-checked')==='true';toggle.disabled=true;toggle.setAttribute('aria-checked',String(!was));notice.textContent='';try{await rpc('privacy_set',JSON.stringify({key:k,value:was?'nobody':k==='requests'?'everyone':'friends'}));window.dispatchEvent(new Event('kp-privacy-updated'));}catch(e){toggle.setAttribute('aria-checked',String(was));notice.textContent=e.message||'Tercih kaydedilemedi.';}finally{toggle.disabled=false;}};}}).catch(e=>{if(token===page)notice.textContent=e.message||'Tercihler alınamadı.';});}
async function blocks(){header('Engellenenler',true);const token=page;shell.append(msg);msg.textContent='Yükleniyor…';try{const data=await rpc('state');if(token!==page||d.hidden)return;msg.textContent='';const list=E('div',null,'kp-block-list');shell.append(list);for(const x of data.blocks||[]){const r=E('div',null,'kp-block-row');const av=E('div',null,'kp-block-avatar');const url=kpSafeAvatar(x.avatar);if(url){const img=E('img');img.src=url;img.alt='';av.append(img);}else av.textContent=(x.name||x.username||'?').slice(0,1).toUpperCase();const label=E('div',null,'kp-privacy-label');label.append(E('strong',x.name||x.username),E('small','@'+x.username));const b=button('Engeli kaldır',async()=>{b.disabled=true;try{const res=await db.rpc('kp_social_action',{p_action:'unblock',p_other:x.id,p_room:null,p_query:null});if(res.error)throw res.error;if(token===page)await blocks();}catch(e){if(token===page)msg.textContent=e.message||'İşlem başarısız.';b.disabled=false;}},'kp-block-unblock');r.append(av,label,b);list.append(r);}if(!list.children.length)list.append(E('p','Engellenen kullanıcı yok.'));}catch(e){if(token===page)msg.textContent=e.message||'Liste alınamadı.';}}
function logout(){formPage('Tüm cihazlardan çıkış yap',f=>{f.append(E('p','Bu cihaz dahil tüm yenileme oturumları sonlandırılır. Diğer cihazların mevcut erişim jetonları süreleri dolana kadar geçerli olabilir.'));return kpAccountField(f,'Mevcut şifre','password','password','','current-password');},async p=>{if(roomId)throw Error('Önce ana menüye dön.');await verify(p.value);kpWatchFlush();await kpAccountFlush();if(kpAccountDirty.size)throw Error('Kaydedilmemiş verilerin var.');const r=await db.auth.signOut({scope:'global'});if(r.error)throw r.error;location.reload();});}
function reset(){formPage('Hesabımı sıfırla',f=>{f.append(E('p','İzleme geçmişi, favoriler, daha sonra izle listesi ve kişisel öneriler silinir. Profilin ve arkadaşların korunur. Diğer cihazlarda açık oturumları önce kapat.'));return [kpAccountField(f,'Mevcut şifre','password','password','','current-password'),kpAccountField(f,'SIFIRLA yaz','confirm')];},async([p,c])=>{if(roomId)throw Error('Önce ana menüye dön.');if(c.value!=='SIFIRLA')throw Error('SIFIRLA yazmalısın.');await verify(p.value);kpWatchFlush();await kpAccountFlush();if(kpAccountBusy||kpAccountDirty.size)throw Error('Veri kaydı sürüyor; tekrar dene.');await rpc('account_reset');const prefix='kp_account:'+kpAccountScope+':';for(let i=kpRawStorage.length-1;i>=0;i--){const key=kpRawStorage.key(i);if(key.startsWith(prefix)&&/^(kp_watch_v1:|kp_lib_fav$|kp_lib_later$|kp_lib_sort$|kp_taste_v1$|kp_positions$|kp_recent_v1$)/.test(key.slice(prefix.length)))kpRawStorage.removeItem(key);}location.reload();});}
async function sessions(){header('Aktif oturumlar',true);shell.append(msg);msg.textContent='Yükleniyor…';try{const data=await rpc('account_sessions');if(d.hidden||shell.querySelector('h2')?.textContent!=='Aktif oturumlar')return;msg.textContent='Listede mevcut sunucu oturumları gösterilir. Bu liste anlık çevrimiçi cihaz sayısı değildir.';const sectionEl=section('Cihazlar');for(const x of data){const a=E('div',null,'kp-session-card');a.append(E('strong',x.current?'Bu cihaz':'Diğer oturum'),E('small',String(x.user_agent||'Cihaz bilgisi yok')),E('small','Giriş: '+new Date(x.created_at).toLocaleString('tr-TR')));sectionEl.append(a);}if(!data.length)sectionEl.append(E('p','Oturum bulunamadı.'));}catch(e){msg.textContent=e.message||'Oturumlar alınamadı.';}}
function deleteAccount(){
 header('Hesabımı sil',true);
 const warning=E('div',null,'kp-delete-warning');
 warning.append(E('strong','Bu işlem geri alınamaz.'),E('p','Profilin, arkadaşlıkların, izleme geçmişin, favorilerin, ayarların ve mesajların silinir. Sahibi olduğun odalar kapanır; diğer üyeler bu odalara erişemez.'));
 shell.append(warning);
 const f=E('form');shell.append(f);
 const pw=kpAccountField(f,'Mevcut şifre','delete-password','password','','current-password');
 const confirm=kpAccountField(f,'Onaylamak için HESABIMI SİL yaz','delete-confirm');
 pw.required=true;confirm.required=true;confirm.autocomplete='off';confirm.spellcheck=false;
 const submit=E('button','Hesabımı kalıcı olarak sil','red kp-delete-submit');submit.type='submit';submit.disabled=true;
 const update=()=>{submit.disabled=working||!pw.value||confirm.value.trim()!=='HESABIMI SİL';};
 pw.addEventListener('input',update);confirm.addEventListener('input',update);
 f.append(submit,button('Vazgeç',()=>{if(!working)home();},'kp-delete-cancel'),msg);
 f.onsubmit=async ev=>{
  ev.preventDefault();if(working||confirm.value.trim()!=='HESABIMI SİL')return;
  if(roomId){msg.textContent='Önce ana menüye dön.';return;}
  const uid=kpAccountScope; if(!uid){msg.textContent='Oturum gerekli.';return;}
  working=true;update();msg.textContent='Şifren doğrulanıyor…';
  try{
   await verify(pw.value);pw.value='';
   msg.textContent='Hesap siliniyor…';
   const r=await db.rpc('kp_delete_own_account',{p_confirmation:confirm.value.trim()});
   if(r.error)throw r.error;
   if(r.data?.deleted!==true)throw Error('Silme işlemi doğrulanamadı.');
  }catch(e){msg.textContent=e.message||'İşlem başarısız.';working=false;update();return;}
  msg.textContent='Hesabın silindi. Giriş ekranına dönülüyor.';
  clearInterval(kpAccountTimer);kpAccountScope='';kpAccountProfile=null;kpAccountDirty.clear();
  try{await db.auth.signOut({scope:'local'});}catch{}
  try{const authKey='sb-'+new URL(URL_BASE).hostname.split('.')[0]+'-auth-token';for(let i=kpRawStorage.length-1;i>=0;i--){const k=kpRawStorage.key(i);if(k&&(k.startsWith('kp_account:'+uid+':')||k==='kp_dirty:'+uid||k==='kp_migration_pending:'+uid||k===authKey||k.startsWith(authKey+'.')))kpRawStorage.removeItem(k);}}catch{}
  location.reload();
 };
}
function unavailable(t){header(t,true);shell.append(E('p','Bu işlem henüz güvenli sunucu altyapısıyla desteklenmiyor. Hesabında herhangi bir değişiklik yapılmadı.'));}
const developerUid='94109e14-c015-453f-8c02-8a3b91b213ce';
function isDeveloper(){return (user?.id || kpAccountScope)===developerUid;}
let stopActivityView=()=>{};
function activityView(){
 if(!isDeveloper())return;
 header('Hesap etkinliği',true);
 const token=page;
 const back=shell.querySelector('.kp-settings-back');back.onclick=developerMenu;back.setAttribute('aria-label','Geliştirici menüsüne dön');
 const wrap=E('div',null,'ka-view'),stats=E('div',null,'ka-stats'),list=E('div',null,'ka-list'),q=E('input'),note=E('div','Yükleniyor…','ka-note'),nav=E('div',null,'ka-nav');
 q.type='search';q.placeholder='Kullanıcı ara…';q.setAttribute('aria-label','Kullanıcı ara');
 note.setAttribute('role','status');
 const refresh=button('Yenile',()=>load());
 nav.append(note,refresh);wrap.append(stats,q,nav,list);shell.append(wrap);
 const box=E('details',null,'ka-chart'),sum=E('summary','Saatlik yoğunluk'),pick=E('select'),bars=E('div',null,'ka-bars'),info=E('div',null,'ka-note');
 pick.setAttribute('aria-label','Yoğunluk tarihi');
 box.append(sum,pick,bars,info,E('div','TSİ · Her hesap saat başına bir kez sayılır. Çizgi, kayıt bulunmadığını gösterir.','ka-note'));
 stats.after(box);
 let metrics=null;
 const two=n=>String(n).padStart(2,'0');
 function draw(){
  if(!metrics)return;
  if(pick.dataset.today!==metrics.today){
   pick.dataset.today=metrics.today;pick.replaceChildren();
   for(let i=0;i<30;i++){
    const day=new Date(Date.parse(metrics.today+'T12:00:00Z')-86400000*i);
    pick.add(new Option((i===0?'Bugün · ':i===1?'Dün · ':'')+day.toLocaleDateString('tr-TR',{timeZone:'Europe/Istanbul'}),String(i)));
   }
  }
  const values=Array(24).fill(0);
  for(const [day,h,n] of metrics.hours)if(day===Number(pick.value))values[h]=n;
  const max=Math.max(...values);
  bars.replaceChildren();
  values.forEach((n,h)=>{
    const cell=E('div'),fill=E('i');
    fill.style.height=(n?Math.max(3,36*n/max):1)+'px';
    cell.append(E('b',n?String(n):'–'),fill,E('span',two(h)));
    bars.append(cell);
  });
  info.textContent=max?'En yoğun saat · '+values.map((n,h)=>n===max?two(h)+':00':null).filter(Boolean).join(', ')+' · '+max+' hesap':'Bu gün için henüz kayıt yok.';
  sum.textContent='Saatlik yoğunluk · '+(max?'Zirve '+max+' hesap':'Kayıt yok');
 }
 pick.onchange=draw;
 let data=[],mode='all',pending=false;
 const filters=[['all','Tümü'],['online','Aktif'],['offline','Çevrim dışı']];
 const buttons=filters.map(([key,label])=>{
   const b=button(label,()=>{mode=key;render()});stats.append(b);return b;
 });
 const date=new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
 function render(){
   const term=q.value.trim().replace(/^@/,'').toLowerCase();
   filters.forEach(([key,label],i)=>{
     const b=buttons[i];
     b.setAttribute('aria-pressed',String(mode===key));
     b.replaceChildren(E('b',String(key==='all'?data.length:data.filter(x=>x.state===key).length)),E('span',label));
   });
   const rows=document.createDocumentFragment();
   for(const x of data){
     if(mode!=='all'&&x.state!==mode||!x.username.toLowerCase().includes(term))continue;
     const card=E('div',null,'ka-row '+x.state);
     const top=E('div',null,'ka-line');
     top.append(E('strong','@'+x.username),E('em',({online:'Aktif',offline:'Çevrim dışı',private:'Gizli',unknown:x.login?'Durum bilinmiyor':'Kayıt yok'})[x.state]));
     card.append(top);
     const sub=x.state==='online'?(x.title?'▶ '+x.title:''):x.state==='offline'?(x.last?'Son görülme · '+date.format(new Date(x.last)):'Son görülme gizli'):x.state==='unknown'&&x.login?'Son hesap girişi · '+date.format(new Date(x.login)):'';
     if(sub)card.append(E('div',sub,'ka-sub'));
     rows.append(card);
   }
   if(!rows.childNodes.length)rows.append(E('div','Gösterilecek hesap yok.','ka-note'));
   list.replaceChildren(rows);
 }
 q.oninput=render;
 const alive=()=>token===page&&!d.hidden&&!panel.hidden&&wrap.isConnected;
 async function load(){
   if(!alive()||document.hidden||pending)return;
   pending=true;refresh.disabled=true;
   try{
     const r=await db.rpc('kp_dashboard_840').abortSignal(AbortSignal.timeout(12000));
     if(!alive())return;
     if(r.error||!Array.isArray(r.data?.accounts))throw r.error||Error();
     metrics=r.data;draw();data=r.data.accounts.filter(x=>x.username).sort((a,b)=>Number(b.state==='online')-Number(a.state==='online')||Date.parse(b.last||b.login||'1970')-Date.parse(a.last||a.login||'1970')||a.username.localeCompare(b.username,'tr'));
     render();note.textContent='Güncellendi · '+new Date().toLocaleTimeString('tr-TR')+' · TSİ kayıtları';
   }catch(e){
     if(!alive())return;
     data=[];render();list.replaceChildren();
     note.textContent=e.code==='42501'?'Geliştirici UID ve @aycl50 eşleşmesini kontrol et.':e.code==='PGRST202'?'07.sql kurulmalı.':'Liste alınamadı. Bağlantıyı kontrol et.';
   }finally{pending=false;refresh.disabled=false}
 }
 const timer=setInterval(load,15000);
 document.addEventListener('visibilitychange',load);
 stopActivityView=()=>{clearInterval(timer);document.removeEventListener('visibilitychange',load);data=[];wrap.remove();stopActivityView=()=>{}};
 load();
}

function developerMenu(){
 if(!isDeveloper())return;
 header('Geliştirici Menüsü',true);
 row(section('Hesaplar'),'Hesap etkinliği','Aktif hesaplar, son görülme ve izlenen içerik',activityView);
 const s=section('Premium yönetimi');
 const status=E('p','Üyelik kontrol ediliyor…','kp-settings-msg');
 const toggle=button('Premium Mod',null,'red');toggle.disabled=true;
 const form=E('form');
 const name=kpAccountField(form,'@Kullanıcı adı','username');name.required=true;
 const days=kpAccountField(form,'Süre (gün)','days','number','7');days.min='1';days.max='3650';days.step='1';days.required=true;days.value='7';
 const grant=E('button','Premium ver','red');grant.type='submit';grant.disabled=true;form.append(grant);
 const result=E('p','','kp-settings-msg');result.setAttribute('role','status');
 s.append(status,toggle,form,result);
 let enabled=false;
 async function run(action,username='',duration=7){
  if(working)return;working=true;toggle.disabled=grant.disabled=true;result.textContent='İşleniyor…';
  try{const r=await db.rpc('kp_premium_admin_825',{p_action:action,p_username:username,p_days:duration});if(r.error)throw r.error;
   enabled=r.data.test;toggle.textContent='Premium Mod: '+(enabled?'ON':'OFF');toggle.setAttribute('aria-pressed',String(enabled));status.textContent='Hesap durumu: '+(r.data.premium?'Premium':'Ücretsiz');
   result.textContent=action==='grant'?'Premium verildi. Bitiş: '+new Date(r.data.expires_at).toLocaleString('tr-TR'):'';
   toggle.disabled=grant.disabled=false;window.dispatchEvent(new Event('kp-atmos-refresh'));
  }catch(e){result.textContent=e.message||'İşlem başarısız.';if(action!=='status')toggle.disabled=grant.disabled=false;}
  finally{working=false;}
 }
 toggle.onclick=()=>run(enabled?'off':'on');
 form.onsubmit=e=>{e.preventDefault();const n=name.value.trim(),v=Number(days.value);if(!n||!Number.isInteger(v)||v<1||v>3650)return;if(confirm(n+' hesabına '+v+' gün Premium verilsin mi?'))run('grant',n,v);};
 run('status');
}

function home(){if(working)return;header('Hesap Ayarları');shell.append(E('p','Hesabını, güvenliğini ve gizliliğini yönet.','kp-settings-intro'));let s=section('Güvenlik',true);row(s,'Şifreni değiştir','Yeni bir şifre belirle.',password);row(s,'Güvenlik sorusunu değiştir','Kurtarma bilgilerini güncelle.',question);row(s,'Aktif oturumlar','Mevcut hesap oturumlarını görüntüle.',sessions);row(s,'Giriş geçmişi','Henüz kullanılamıyor.',()=>unavailable('Giriş geçmişi'));row(s,'Tüm cihazlardan çıkış yap','Açık oturumları sonlandır.',logout);s=section('Gizlilik',true);row(s,'Engellenenler','Engellediğin kullanıcıları yönet.',blocks);privacySwitches(s);s.append(E('p','Açık olan çevrim içi, son görülme ve izleme bilgilerini uygulama geliştiricisi de görebilir. Saatlik yoğunluk için aktif hesaplar sayılır. Geliştirici son hesap girişini de görebilir. Çevrim içi durumunu kapatırsan durumun, son görülmen ve izlediğin içerik gizlenir. Saatlik toplamda sayılmaya devam edersin.','kp-settings-msg'));s=section('Hesap Yönetimi',true);if(isDeveloper())row(s,'Geliştirici Menüsü','Hesap etkinliği ve Premium yönetimi',developerMenu);row(s,'Hesabımı sıfırla','İzleme verilerini ve listelerini temizle.',reset,true);row(s,'Hesabımı sil','Hesabını ve verilerini kalıcı olarak sil.',deleteAccount,true);}
window.kpOpenSettings=()=>{if(working)return;panel.hidden=false;$('kpProfileToggle').setAttribute('aria-expanded','true');if(d.hidden){const height=panel.getBoundingClientRect().height;if(height>0)panel.style.setProperty('--kp-settings-height',height+'px');for(const el of original)el.hidden=true;panel.classList.add('kp-settings-active');d.hidden=false;expanded.clear();}home();};
})();
