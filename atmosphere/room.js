// Loaded after the existing KaramPlay client. The player is observed, never controlled.
(()=>{
'use strict';
const names={default:'Varsayılan',auto:'Akıllı Atmosfer',love:'Aşk',football:'Futbol',war:'Savaş',space:'Uzay',rain:'Yağmurlu Gece',fire:'Şömine',sea:'Deniz',gaming:'Gaming',horror:'Korku',cinema:'Sinema',crime:"Mafya ve Suç",police:"Polisiye",action:"Aksiyon",mystery:"Gerilim ve Gizem",comedy:"Komedi",drama:"Dram",family:"Aile",nostalgia:"Nostalji",youth:"Gençlik",fantasy:"Fantastik",history:"Tarih",adventure:"Macera",western:"Western",music:"Müzik",motorsport:"Motor Sporları"};
const open=$('kpAtmosOpen');
if(!open)return;
const panel=document.createElement('section');panel.id='kpa-inline';
panel.innerHTML=`<div class="kpa-toggle-row"><span><strong>Akıllı Oda Atmosferi</strong><small>PREMIUM</small></span><button type="button" id="kpa-toggle" role="switch" aria-label="Akıllı Oda Atmosferi" aria-checked="false">OFF</button></div><div id="kpa-controls" hidden><label>Uygulama alanı<select id="kpa-scope"><option value="personal">Yalnızca bana</option><option value="room">Tüm odaya</option></select></label><label>Canlı efektler<select id="kpa-level"><option value="auto">Otomatik</option><option value="4">Ultra</option><option value="3">Yüksek</option><option value="2">Orta</option><option value="1">Düşük</option><option value="0">Kapalı</option></select></label></div><p id="kpa-info" role="status"></p>`;
open.replaceWith(panel);
const toggle=$('kpa-toggle'),controls=$('kpa-controls'),info=$('kpa-info'),scope=$('kpa-scope'),level=$('kpa-level');
const bg=document.createElement('div'),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
bg.id='kpa-bg';bg.setAttribute('aria-hidden','true');bg.append(canvas);
const imagePath=(id,small=false)=>'atmosphere/'+id+(small?'-sm':'')+'.webp?v=831';
let state=null,selected='default',active='default',session=0,revision=0,busy=false,readPending=false;
let expiry=0,poll=0,refresh=0,stamp=0,quality=0;
const prefs=()=> 'kp_atmos_quality_'+(user?.id||'guest');
const lowMotion=matchMedia('(prefers-reduced-motion:reduce)');
const initial=()=>lowMotion.matches?0:innerWidth<760?2:3;
function options(){
 const enabled=state?.personal==='auto'||(state?.personal==='default'&&state?.shared==='auto');
 toggle.setAttribute('aria-checked',String(!!enabled));toggle.textContent=enabled?'ON':'OFF';
 toggle.disabled=busy||!state?.premium||(!state.host&&state.personal!=='auto'&&state.shared==='auto');
 controls.hidden=!enabled;scope.disabled=busy||!state?.premium||!state.host;
 scope.options[1].disabled=!state?.host;
 scope.value=state?.personal==='auto'?'personal':state?.shared==='auto'?'room':'personal';
 level.value=kpStore(prefs())||'auto';level.disabled=busy;
 info.textContent=!state?'Üyelik bilgisi bekleniyor…':!state.premium?'Premium üyelik gerekli.':enabled?'Seçilen atmosfer: '+names[smartTheme()]:'';
 if(enabled&&state?.shared==='auto'&&!state.host&&state.personal!=='auto')info.textContent='Ortak akıllı atmosfer oda sahibi tarafından yönetiliyor.';
}
function present(data){
 state=data;clearTimeout(expiry);
 if(data.ttl!=null&&data.ttl<86400)expiry=setTimeout(()=>{state=null;display('default');options();load()},Math.max(100,Math.ceil(data.ttl*1000)));
 updateSmart();options();
}
async function request(mode='read',theme='default'){
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);let response;try{response=await db.rpc('kp_atmosphere_824',{p_room:roomId,p_scope:mode,p_theme:theme}).abortSignal(controller.signal);}finally{clearTimeout(timer);}const {data,error}=response;
 if(error||!data)throw error||Error();
 return data;
}
async function load(){
 if(!roomId||!user||busy||readPending)return;
 const token=++revision;readPending=true;
 try{
  const data=await request();
  if(token===revision)present(data);
 }catch{
  if(token===revision)info.textContent='Üyelik doğrulanamadı. Bağlantıyı ve Premium kurulumunu kontrol et.';
 }finally{if(token===revision)readPending=false}
}
async function changeSmart(mode,enabled,move=false){
 if(!state?.premium||busy)return;
 const s=session;busy=true;revision++;readPending=false;options();
 let notify=false,failed=false;
 try{
  let data=state;
  if(move&&mode==='personal'&&state.shared==='auto'&&state.host){data=await request('room','default');notify=true;if(session!==s)return;}
  data=await request(mode,enabled?'auto':'default');if(session!==s)return;
  notify=notify||mode==='room';present(data);
 }catch{failed=true;}
 finally{if(session===s){busy=false;options();if(notify&&kpPresence)kpPresence.send({type:'broadcast',event:'kp-atmosphere',payload:{}}).catch(()=>{});if(failed){info.textContent='Kaydedilemedi. Tekrar dene.';load();}}}
}
toggle.onclick=()=>{const enabled=toggle.getAttribute('aria-checked')==='true';changeSmart(enabled?scope.value:'personal',!enabled)};
scope.onchange=()=>changeSmart(scope.value,true,true);
level.onchange=()=>{kpStore(prefs(),level.value);setQuality()};
const catalogThemes={"Ulan İstanbul": "comedy", "Ezel": "crime", "İçerde": "crime", "Poyraz Karayel": "crime", "Avrupa Yakası": "comedy", "Leyla ile Mecnun": "comedy", "Kiralık Aşk": "love", "Erkenci Kuş": "love", "Aşk Yeniden": "love", "Kurtlar Vadisi": "crime", "Arka Sokaklar": "police", "Yargı": "police", "Deli Yürek": "crime", "Deha": "crime", "Yalan Dünya": "comedy", "Geniş Aile": "comedy", "Kardeş Payı": "comedy", "Çocuklar Duymasın": "comedy", "Cennet Mahallesi": "comedy", "Avrupa Avrupa": "comedy", "Bir Demet Tiyatro": "comedy", "Kaygısızlar": "comedy", "Alemin Kıralı": "comedy", "Aşk Laftan Anlamaz": "love", "İnadına Aşk": "love", "Çilek Kokusu": "love", "Bay Yanlış": "love", "Tatlı İntikam": "love", "Baht Oyunu": "love", "Benim Tatlı Yalanım": "love", "Aşk-ı Memnu": "love", "Yaprak Dökümü": "drama", "Kuzey Güney": "drama", "Kara Sevda": "love", "Medcezir": "love", "Adını Feriha Koydum": "love", "Fatmagül’ün Suçu Ne?": "drama", "Öyle Bir Geçer Zaman ki": "nostalgia", "Ufak Tefek Cinayetler": "mystery", "Masumlar Apartmanı": "drama", "Anne": "drama", "Kardeşlerim": "drama", "Bir Zamanlar Çukurova": "drama", "Hercai": "love", "Güneşin Kızları": "youth", "Kızılcık Şerbeti": "drama", "Yalı Çapkını": "love", "Muhteşem Yüzyıl": "history", "Muhteşem Yüzyıl: Kösem": "history", "Gönül Dağı": "family", "Ekmek Teknesi": "nostalgia", "Hayat Bilgisi": "nostalgia", "Kavak Yelleri": "youth", "Asmalı Konak": "nostalgia", "Sihirli Annem": "fantasy", "Bez Bebek": "fantasy", "Acemi Cadı": "fantasy", "Güneşi Beklerken": "youth", "Tozluyaka": "youth", "4N1K İlk Aşk": "youth", "Pis Yedili": "youth", "Behzat Ç.": "police", "A.B.İ.": "comedy", "Taşacak Bu Deniz": "sea", "Gaddar": "action", "Eşref Rüya": "crime", "Arıza": "action", "Akasya Durağı": "nostalgia", "Eşkiya Dünyaya Hükümdar Olmaz": "crime", "Halka": "crime", "Babam ve Oğlum": "family", "A.R.O.G.": "adventure", "Nefes: Vatan Sağolsun": "war", "Kabadayı": "crime", "Kader": "drama", "Neredesin Firuze": "music", "Beyaz Melek": "drama", "Kurtlar Vadisi: Irak": "war", "7. Koğuştaki Mucize": "drama", "Dağ II": "war", "Ayla": "war", "Ölümlü Dünya": "comedy", "Müslüm": "music", "Mucize": "love", "Mucize 2: Aşk": "love", "Av Mevsimi": "police", "Aşk Tesadüfleri Sever": "love", "Eltilerin Savaşı": "comedy", "İllegal Hayatlar": "comedy", "Biz Böyleyiz": "family", "Amelie": "love", "Hücre 211": "mystery", "Aşk ve Gurur": "love", "Whiplash": "music", "Zafere Hücum": "motorsport", "Leon: Sevginin Gücü": "action", "Florida Projesi": "drama", "Süperstar": "music", "Kefernahum": "drama", "Force of Nature: The Dry 2": "mystery", "Milyonluk Bela": "comedy", "Dipte": "sea", "İntikam Vakti": "action", "Kasap Geçidi": "western", "Lamborghini: The Man Behind the Legend": "motorsport", "Dogman": "action", "Yan Yana": "comedy", "Dayı: Bir Adamın Hikâyesi": "crime", "Uncharted": "adventure", "Özgür Adam": "space", "Görevimiz Tehlike: Son Hesaplaşma": "action", "Yedi": "mystery", "Şeytanın Avukatı": "mystery"};
function classify(title){
 if(Object.prototype.hasOwnProperty.call(catalogThemes,title))return catalogThemes[title];
 const t=String(title||'').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
 const rules=[['police',/\b(polisiye|police|dedektif|detective)\b/],['crime',/\b(mafya|mafia|gangster|suc|crime)\b/],['mystery',/\b(gerilim|gizem|thriller|mystery)\b/],['motorsport',/\b(formula 1|motorsport|rally)\b/],['history',/\b(tarih|historical|ottoman)\b/],['music',/\b(muzik|music|konser|concert)\b/],['action',/\b(aksiyon|action)\b/],['comedy',/\b(komedi|comedy)\b/],['football',/\b(futbol|football|soccer|super lig|champions league|galatasaray|fenerbahce|besiktas|premier league)\b/],['gaming',/\b(gaming|gameplay|minecraft|fortnite|valorant|oyun|roblox)\b/],['horror',/\b(korku|horror|zombi|zombie|paranormal)\b/],['space',/\b(bilim kurgu|sci fi|science fiction|uzay|space|interstellar|star wars|galaksi|astronomi)\b/],['war',/\b(savas|war|military|askeri|ww2|battlefield)\b/],['love',/\b(romantik|romance|romantic|ask|love)\b/],['sea',/\b(deniz|ocean|okyanus|underwater|sualti|sea)\b/],['rain',/\b(yagmur|rain|rainy|thunderstorm)\b/],['family',/\b(aile|family)\b/],['drama',/\b(dram|drama)\b/],['fire',/\b(somine|fireplace)\b/]];
 return rules.find(([,re])=>re.test(t))?.[0]||'cinema';
}
let cachedCatalog;
function smartTheme(){
 if(!room||room.source_type==='none')return 'default';
 const {source_type:type,source_url:url}=room;
 let title='';
 try{
  if(!cachedCatalog||cachedCatalog.url!==url||cachedCatalog.type!==type||cachedCatalog.movies!==kpMovies||cachedCatalog.series!==kpSeries||cachedCatalog.cloud!==kpCloudFilms){
   const entry=type==='youtube'?(kpEpisodeContext()?.d||kpMovies.find(d=>Object.values(d[3]).includes(url))):type==='url'?kpCloudFilms.find(d=>url===kpCloudBase+'/media/'+d[3][1]+'.mp4'):null;
   cachedCatalog={type,url,movies:kpMovies,series:kpSeries,cloud:kpCloudFilms,entry};
  }
  const catalog=cachedCatalog.entry;
  if(catalog)return catalogThemes[catalog[0]]||classify(catalog[1]);
  else title=kpRecentTitle(type,url);
 }catch{}
 return classify(title);
}
function updateSmart(){
 if(!state)return;
 const choice=state.personal==='default'?state.shared:state.personal;
 const id=choice==='auto'?smartTheme():choice;
 display(Object.prototype.hasOwnProperty.call(names,id)&&id!=='auto'?id:'default');
 if(choice==='auto'&&!busy&&info.textContent!=='Seçilen atmosfer: '+names[id])info.textContent='Seçilen atmosfer: '+names[id];
}
// Observe metadata only; never change playback or fetch video pixels.
setInterval(()=>{if(roomId&&state&&!document.hidden&&(state.personal==='auto'||(state.personal==='default'&&state.shared==='auto')))updateSmart()},2000);
function reset(){
 session++;revision++;busy=readPending=false;state=null;
 clearInterval(poll);clearTimeout(refresh);clearTimeout(expiry);
 display('default');options();
 if(roomId&&user){
  load();poll=setInterval(()=>{if(!document.hidden)load()},30000);
 }
}
window.addEventListener('kp-room-changed',reset);
// A broadcast only invalidates the cache. Never trust a theme or privilege sent by a peer.
window.addEventListener('kp-atmos-refresh',()=>{
 if(refresh)return;
 refresh=setTimeout(()=>{refresh=0;load()},450);
});
window.addEventListener('online',load);
function display(id){
 if(active===id)return;
 active=id;const v=++stamp;
 stop();
 if(id==='default'){
  document.body.style.removeProperty('--kpa-cover');document.body.classList.remove('kpa-on');bg.remove();
  bg.querySelectorAll('img').forEach(i=>i.remove());canvas.width=1;canvas.height=1;return;
 }
 const img=new Image();img.alt='';
 img.style.objectPosition=(({crime:94,police:91,love:85,drama:78,adventure:78,action:26,comedy:72,family:77,history:63,nostalgia:88,western:85,fantasy:81,mystery:79,music:41,war:83,youth:74,football:88,motorsport:62,horror:82,cinema:67,rain:42,gaming:79,fire:86,space:75,sea:88})[id]??50)+'%';
 img.onload=()=>{
  if(v!==stamp)return;
  document.body.style.setProperty('--kpa-cover','url("'+img.src+'")');
  document.body.prepend(bg);document.body.classList.add('kpa-on');
  const previous=bg.querySelectorAll('img');
  bg.insertBefore(img,canvas);
  img.getBoundingClientRect();img.style.opacity='1';
  setTimeout(()=>previous.forEach(i=>i.remove()),700);setQuality();
 };
 img.onerror=()=>{if(v===stamp){display('default');info.textContent='Oda Atmosferi · Görsel yüklenemedi'}};
 img.src=imagePath(id);
}

// Static light and shadows stay at source resolution. Only the transparent effects layer is redrawn.
let frame=0,last=0,start=0,count=0,slow=0,sample=null,auto=true;
const fps=[0,15,24,30,30],widths=[1,480,720,960,1440];
function stop(){cancelAnimationFrame(frame);frame=0;last=start=count=slow=0;sample=null}
function setQuality(){
 if(!roomId||!user||!bg.isConnected)return;
 const q=kpStore(prefs())||'auto';
 auto=q==='auto';quality=auto?initial():Number(q);
 restart();
}
function restart(){
 stop();canvas.hidden=true;
 if(!quality||!ctx||!bg.isConnected||document.hidden||document.fullscreenElement||
 document.body.matches('.kp-cinema-lock,.kp-library-view')||$('room').hidden)return;
 const scale=Math.min(1,widths[quality]/Math.max(innerWidth,innerHeight));
 canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale);
 canvas.hidden=false;frame=requestAnimationFrame(loop);
}
function loop(now){
 if(!start){start=last=now;sample=media?.getVideoPlaybackQuality?.()}
 count++;
 // Keep the original cadence across uneven browser refresh intervals.
 const step=1000/fps[quality];
 if(now-last>=step-.4){
  last+=Math.max(1,Math.floor((now-last+.4)/step))*step;
  paint(now*.001);
 }
 if(auto&&now-start>=2000){
  const next=media?.getVideoPlaybackQuality?.();
  const total=next?.totalVideoFrames-sample?.totalVideoFrames;
  const lost=next?.droppedVideoFrames-sample?.droppedVideoFrames;
  slow=(count*1000/(now-start)<38||(total>25&&lost/total>.02))?slow+1:0;
  start=now;count=0;sample=next;
  if(slow>=2||(total>25&&lost/total>.08)){quality--;restart();return}
 }
 frame=requestAnimationFrame(loop);
}
let resizeTimer;
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(restart,180)});
document.addEventListener('visibilitychange',()=>{restart();if(!document.hidden)load()});
document.addEventListener('fullscreenchange',restart);
new MutationObserver(restart).observe(document.body,{attributes:true,attributeFilter:['class']});
lowMotion.addEventListener?.('change',setQuality);
// Scene coordinates are fractions of the uncropped image. Canvas follows object-fit:cover.
const sprites=new Map();
function sprite(color){
 if(sprites.has(color))return sprites.get(color);
 const c=document.createElement('canvas');c.width=c.height=128;
 const p=c.getContext('2d'),g=p.createRadialGradient(64,64,0,64,64,64);
 for(const [offset,a] of [[0,'ff'],[.18,'b0'],[.45,'4f'],[.74,'12'],[1,'00']])g.addColorStop(offset,color+a);
 p.fillStyle=g;p.fillRect(0,0,128,128);sprites.set(color,c);return c;
}
const {sin,cos,PI}=Math;
const fract=x=>x-Math.floor(x),rand=x=>fract(sin(x*129.43+32)*18742.576);
function paint(t){
 const w=canvas.width,h=canvas.height;
 ctx.clearRect(0,0,w,h);
 const im=bg.querySelector('img:last-of-type');if(!im?.naturalWidth)return;
 const aspect=im.naturalWidth/im.naturalHeight,W=Math.max(w,h*aspect),H=W/aspect,
 L=(w-W)*parseFloat(im.style.objectPosition)/100,T=(h-H)*.5;
 const count=[0,16,28,42,70][quality];
 ctx.save();ctx.translate(L,T);ctx.scale(W,H);ctx.globalCompositeOperation='lighter';
 const warm='#ffac52',ice='#87cfff',gold='#ffda8c';
 function light(x,y,rx,ry,c,a){
  if(a<=0||L+(x-rx)*W>w||L+(x+rx)*W<0)return;
  ctx.globalAlpha=Math.min(1,a);ctx.drawImage(sprite(c),x-rx,y-ry,2*rx,2*ry);
 }
 function line(x,y,u,v,c,a,size=1){
  ctx.strokeStyle=c;ctx.lineWidth=size/W;ctx.globalAlpha=a;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
 }
 function beam(x,y,to,end,r,c,a){
  const g=ctx.createLinearGradient(x,y,to,end);g.addColorStop(0,c);g.addColorStop(1,c+'00');
  for(let i=1;i<=5;i++){
   const b=r*i/5;
   ctx.fillStyle=g;ctx.globalAlpha=a*.24;ctx.beginPath();ctx.moveTo(x-.003,y);ctx.lineTo(x+.003,y);ctx.lineTo(to+b,end);ctx.lineTo(to-b,end);ctx.fill();
  }
 }
 function veil(y,c,a,speed=.014){
  for(let i=0;i<9;i++){
   const x=fract(rand(i)+speed*t)*1.8-.4;
   light(x,y+.068*sin(t*.27+13*i),.21+.14*rand(i+3),.08+.1*rand(i+4),c,a*(.7+.3*sin(t*.31+i)));
  }
 }
 function shimmer(x,y,depth,span,c,intensity){
  for(let i=0;i<count*2;i++){
   const d=fract(rand(i)+t*.023),p=t*(1.5+rand(i+5))+i*12;
   light(x+(rand(i+83)-.5)*span*(.4+d)+.004*sin(p),y+depth*d,.0015+d*.017,.001+d*.0016,c,intensity*(.5+.5*sin(p))*sin(PI*d));
  }
 }
 function flame(x,y,r,c=warm){
  const pulse=.73+.12*sin(t*7+x)+.09*cos(t*12.2+y)+.06*sin(t*17.8);
  light(x,y,r,r*1.6,c,.26*pulse);light(x+.001*sin(t*7),y,.18*r,.28*r,gold,.34*pulse);
 }
 function rain(speed,slope,color,drops=false){
  for(let i=0;i<count*3;i++){
   const z=rand(i+12),v=fract(rand(i)+t*speed*(.22+z)),y=v*1.15-.1,
   x=fract(rand(i+41)+slope*v+.001*sin(t+i)),len=.006+z*.046;
   line(x-slope*len,y-len,x,y,color,.035+.18*z,z*1.45+.36);
   if(drops){light(x,y,.0009+.0016*z,.002+.004*z,color,.42*z);line(x,y,x+.0006,y+.001,'#ffffff',.46*z,1.2)}
  }
 }
 function motes(c,mode,rate=.018){
  for(let i=0;i<count;i++){
   const z=.28+.72*rand(i+11),u=fract(rand(i)+t*rate*z),p=i+1.3*t*z;
   const x=fract(rand(i+29)+.026*sin(p)+u*.08),y=mode==='fall'?u:1-u,a=sin(PI*u)*z;
   if(mode==='fall'){
    ctx.save();ctx.globalCompositeOperation='source-over';ctx.translate(x,y);ctx.scale(1,W/H);ctx.rotate(sin(p)*1.6+i);
    ctx.globalAlpha=.73*a;ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(0,0,.0045*z,.002*z*(1+.8*cos(p*2)),0,0,2*PI);ctx.fill();
    ctx.globalAlpha=.5*a;ctx.fillStyle='#ffcf8e';ctx.fillRect(-.003*z,0,.006*z,.00045);ctx.restore();
   }else{
    const k=a*(.5+.49*sin(p*1.5));
    light(x,y,.007*z,.012*z,c,k*.39);light(x,y,.0018*z,.003*z,c,k);
   }
  }
 }
 function road(x,y,u,v,c,speed,num){
  for(let i=0;i<num;i++){
   const d=fract(rand(i)+speed*t),k=sin(PI*d),a=x+d*(u-x),b=y+d*(v-y);
   light(a,b,.009,.013,c,k*.42);line(a,b,a-(u-x)*.028,b-(v-y)*.028,c,k*.8,1.6);
  }
 }
 function bulbs(pts,c,f=.85){
  pts.forEach(([x,y],i)=>light(x,y,.044,.079,c,.13+.09*sin(f*t+i*2.2)));
 }
 function sparks(x,y,span){
 for(let i=0;i<count;i++){
 const k=fract(t*(.26+.23*rand(i))+rand(i+4)),u=x+span*(rand(i)-.5)+.026*sin(i+4*k),v=y-k*.35;
 light(u,v,.003,.005,warm,.93*sin(PI*k));line(u,v,u+.001,v+.007,gold,.66*sin(PI*k),1.1)
 }
}
function cascade(x,y,b,span){
 for(let i=0;i<count;i++){
  const z=rand(i+20),k=fract(t*(.64+.45*z)+rand(i)),v=y+(b-y)*k,u=x+(rand(i+7)-.5)*span-.057*k;
  line(u,v,u-.004,v+.029,ice,.23*sin(PI*k),1.5*z+.5);
  light(x-.057+(rand(i)-.5)*span*2,b-.029*k,.028,.028,ice,.043*sin(PI*k));
 }
}
switch(active){
case 'crime':
 road(.764,.277,.984,.24,gold,.063,6);road(.978,.252,.766,.286,'#ff383a',.051,5);
 shimmer(.924,.412,.26,.105,'#ff2952',.86);flame(.37,.452,.068);bulbs([[.915,.068],[.941,.079]],'#ff1640',2);break;
case 'action':
 road(.015,.965,.198,.573,warm,.22,9);road(.211,.585,.036,.99,ice,.18,7);veil(.125,'#ff5725',.075,.032);rain(.56,-.095,ice);break;
case 'adventure':
 beam(.658,.025,.817+.022*sin(t*.33),.42,.08,gold,.23);cascade(.747,.26,.54,.054);veil(.59,'#cbf1ff',.095);break;
case 'comedy':
 bulbs([[.24,.084],[.307,.15],[.367,.19],[.412,.23],[.96,.16]],gold);shimmer(.33,.57,.25,.18,warm,.67);motes('#ff829c','fall',.031);break;
case 'drama':
 rain(.078,-.005,ice,true);shimmer(.718,.56,.21,.077,gold,.64);flame(.153,.375,.065);break;
case 'family':
 beam(.885,.1,.516+.035*cos(.46*t),.917,.22,gold,.17);motes(gold,'dust',.012);light(.88,.101,.116,.21,warm,.115+.04*cos(t));break;
case 'fantasy':
 cascade(.801,.28,.59,.064);motes('#ccff6d','fly',.047);shimmer(.82,.67,.298,.214,'#4defff',.7);light(.142,.592,.099,.14,'#0dffef',.21+.14*sin(t));break;
case 'mystery':
 veil(.615,'#7bd6cd',.14);flame(.817,.188,.084);shimmer(.65,.788,.208,.19,ice,.42);break;
case 'nostalgia':
 motes('#dc6727','fall',.06);flame(.925,.158,.064);beam(.096,.13,.326,.76,.12,gold,.15);break;
case 'western':
 veil(.71,'#ffad54',.105,.054);light(.84,.164,.24,.25,warm,.117+.042*sin(t*.67));break;
case 'youth':
 bulbs([[.681,.236],[.744,.248],[.822,.22],[.896,.183],[.938,.142]],gold,1.45);shimmer(.535,.635,.31,.23,'#ff99d0',.57);break;
case 'football':
 for(const [x,y] of [[.07,.19],[.871,.124]]){
  beam(x,y,.49+.165*cos(t*.28+x*4),.774,.219,ice,.19);light(x,y,.138,.19,ice,.16+.036*cos(t*1.2));
 }
 veil(.45,ice,.045);break;
case 'history':
 flame(.608,.173,.109);flame(.528,.347,.044);flame(.081,.476,.055);motes(gold,'dust',.009);break;
case 'love':
 motes('#ca102b','fall',.053);flame(.856,.49,.056);flame(.899,.603,.045);light(.19,.35,.212,.25,warm,.094+.035*sin(t*.68));break;
case 'motorsport':
 road(.008,.54,.658,.46,'#ff200e',.54,4);road(.68,.48,.028,.686,ice,.46,3);rain(.66,-.13,ice);break;
case 'music':
 for(const [x,c] of [[.45,'#bf4cff'],[.59,warm],[.83,'#923fff'],[.97,warm]]){
  let to=.58+.31*sin(t*.63+12*x);beam(x,.067,to,.75,.116,c,.34);light(to,.82,.114,.046,c,.22);
 }motes(gold,'dust');break;
case 'police':
 rain(.74,-.055,ice);for(const [x,c,p] of [[.842,'#ff1430',0],[.906,'#156aff',PI]]){
  const a=.5+.5*sin(t*4.4+p);light(x,.389,.156,.155,c,a*.52);light(x,.883,.093,.216,c,a*.26);shimmer(x,.764,.23,.07,c,a*.93)
 }break;
case 'war':
 veil(.274,'#ac9992',.125,.026);flame(.887,.211,.127);flame(.655,.379,.065);
 sparks(.767,.38,.409);break;

case 'rain':
 rain(.128,-.013,ice,true);shimmer(.237,.564,.431,.13,'#05eaff',.71);shimmer(.437,.571,.385,.068,warm,.8);bulbs([[.444,.216],[.953,.218]],warm);break;
case 'space':
 for(let i=0;i<count*2;i++){
  const x=rand(i),y=rand(i+71);if(x>.57&&y<.625)continue;
  const a=.48+.46*sin(t*(.6+rand(i))+i);
  light(x,y,.0018,.0032,ice,a);light(x,y,.006,.011,ice,a*.3)
 }
 light(.411,.14,.146,.184,gold,.165+.066*sin(t*.72));break;
case 'fire':
 flame(.841,.52,.162);flame(.81,.53,.077);flame(.527,.731,.042);sparks(.835,.563,.087);
 light(.83,.83,.24,.091,warm,.09+.038*sin(t*6)+.021*cos(t*11));break;
case 'sea':
 shimmer(.86,.472,.4,.104,gold,.93);
 for(let i=0;i<count*3;i++){
  const k=fract(.137*t+rand(i)),x=rand(i+55)*.536+.203;
  light(x,.514+.16*k+(x-.185)*(.106+.374*k)+.015*sin(22*x+t),.023,.0034,'#d4faff',.34*sin(PI*k));
 }light(.859,.404,.137,.16,warm,.116+.04*cos(t*.59));break;
case 'gaming':{
 const phase=.5+.5*sin(1.38*t);
 light(.767,.339,.233,.165,'#09bcff',.22*phase);light(.784,.178,.201,.043,'#ff159c',.35*(1-phase));
 light(.751,.704,.15,.055,'#16dcff',.22*phase);
 for(const [x,y,u,v] of [[.628,.185,.846,.134],[.187,.0,.367,.075],[.28,.714,.402,.78]]){
 const d=.5+.5*sin(t*1.4+x*3);light(x+d*(u-x),y+d*(v-y),.058,.031,'#fa18bc',.45)
 } break;
}

case 'horror':
 veil(.527,'#79cb9a',.129,.021);veil(.405,'#89a7a6',.083,-.01);
 shimmer(.786,.754,.183,.091,'#cfff88',.78);flame(.848,.366,.026);break;
case 'cinema':
 bulbs([[.05,.22],[.169,.312],[.276,.336],[.403,.397],[.968,.271]],warm,.58);
 beam(.271,.122,.35,.827,.21,gold,.118);motes(gold,'dust',.013);
 light(.656+.065*sin(t*.43),.559,.229,.326,'#ff470f',.167);break;

 }ctx.restore();
}
if(typeof roomId!=='undefined'&&roomId)reset();
})();