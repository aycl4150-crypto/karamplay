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
const imagePath=(id,small=false)=>'atmosphere/'+id+(small?'-sm':'')+'.webp?v=830';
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
function smartTheme(){
 if(!room||room.source_type==='none')return 'default';
 const {source_type:type,source_url:url}=room;
 let title='';
 try{
  const catalog=type==='youtube'?[...kpSeries,...kpMovies].find(d=>Object.values(d[3]).includes(url)):type==='url'?kpCloudFilms.find(d=>url===kpCloudBase+'/media/'+d[3][1]+'.mp4'):null;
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
 if(choice==='auto'&&!busy)info.textContent='Seçilen atmosfer: '+names[id];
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
 img.style.objectPosition=({fire:'13%',war:'19%',space:'18%',sea:'8%',love:'18%'})[id]||'50%';
 img.onload=()=>{
  if(v!==stamp)return;
  document.body.style.setProperty('--kpa-cover','url("'+img.src+'")');
  document.body.prepend(bg);document.body.classList.add('kpa-on');
  const previous=bg.querySelectorAll('img');
  bg.insertBefore(img,canvas);
  img.getBoundingClientRect();img.style.opacity='1';
  setTimeout(()=>previous.forEach(i=>i.remove()),700);setQuality();
 };
 img.onerror=()=>{if(v===stamp){display('default');open.textContent='Oda Atmosferi · Görsel yüklenemedi'}};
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
 if(auto&&now-start>=3000){
  const next=media?.getVideoPlaybackQuality?.();
  const total=next?.totalVideoFrames-sample?.totalVideoFrames;
  const lost=next?.droppedVideoFrames-sample?.droppedVideoFrames;
  slow=(count*1000/(now-start)<38||(total>35&&lost/total>.045))?slow+1:0;
  start=now;count=0;sample=next;
  if(slow>=2){quality--;restart();return}
 }
 frame=requestAnimationFrame(loop);
}
let resizeTimer;
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(restart,180)});
document.addEventListener('visibilitychange',()=>{restart();if(!document.hidden)load()});
document.addEventListener('fullscreenchange',restart);
new MutationObserver(restart).observe(document.body,{attributes:true,attributeFilter:['class']});
lowMotion.addEventListener?.('change',setQuality);
function glow(x,y,r,color,alpha){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color+'00');
 ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}
const {sin,cos,PI}=Math;
function paint(t){
 const w=canvas.width,h=canvas.height;
 ctx.clearRect(0,0,w,h);
 const size=Math.max(w,h*2),left=(w-size)*(({fire:.13,war:.19,space:.18,sea:.08,love:.18})[active]??.5),top=(h-size/2)/2;
 const n=10+quality*7;
 const palette={crime:['#ffb05a','#547db1'],police:['#ff193c','#225dff'],action:['#8ebcff','#ff9c4c'],mystery:['#8ba8c0','#506d80'],comedy:['#ffba62','#ff8498'],drama:['#789bbd','#d5a16a'],family:['#ff9c45','#ffd28a'],nostalgia:['#ffb56b','#d19a65'],youth:['#e78eff','#ffbe76'],fantasy:['#32caff','#ffce62'],history:['#ffb04b','#ffd27a'],adventure:['#e5c68a','#8bbca6'],western:['#ff8c39','#ffd088'],music:['#b13aff','#5b9dff'],motorsport:['#b4d9ff','#ff344b']};
 if(palette[active]){
  const [a,b]=palette[active];ctx.save();ctx.globalCompositeOperation='lighter';
  const pulse=active==='police'?.07+.07*Math.pow(Math.sin(t*2),2):.055+.025*Math.sin(t*.8);
  glow(w*.23,h*.35,w*.32,a,pulse);glow(w*.78,h*.42,w*.30,b,pulse);
  for(let j=0;j<n;j++){const x=w*((j*.618+t*.009)%1),y=h*((j*.371-t*.012+100)%1);ctx.globalAlpha=.10+.10*Math.sin(t+j);ctx.fillStyle=j%2?a:b;
   if(['police','drama','motorsport'].includes(active)){ctx.fillRect(x,(y+t*32)%h,1,5+quality*2);}else{ctx.beginPath();ctx.arc(x,y,1+quality*.2,0,Math.PI*2);ctx.fill();}}
  ctx.restore();return;
 }
 const fire=active==='fire',mist=active==='horror',sea=active==='sea';
 const light=.25+.06*sin(8*t)+.04*sin(14*t)+.03*sin(22.6*t);
 const x0=left+size*.159,y0=top+size*.309;
 ctx.save();ctx.globalCompositeOperation='lighter';
 if(fire){
  glow(x0,y0,size*.32,'#ff6614',light);
  glow(x0,y0,size*.09,'#ffbd32',light*1.65);
  glow(left+size*.63,top+size*.43,size*.29,'#ff7d20',light*.42);
 }
 if(active==='gaming'||active==='cinema'||active==='football'){
  const gaming=active==='gaming',stadium=active==='football';
  for(const side of [0,1]){
   const a=sin(t*.75+side*PI);
   const color=gaming?(side?'#fa168e':'#18ecff'):stadium?'#bbdcff':'#ff982e';
   glow(side*w,h*(.32+.14*a),w*.45,color,.14+.06*a);
   ctx.beginPath();ctx.moveTo(w*side,0);ctx.lineTo(w*(.44+.12*a),h);ctx.lineTo(w*(.58+.12*a),h);
   ctx.globalAlpha=.036;ctx.fillStyle=color;ctx.fill();
  }
 }
 if(active==='war'||mist){
  for(let i=0;i<5;i++)glow(w*((i*.243+t*.016)%1.5-.25),h*(.67+.08*sin(t*.5+i)),w*.32,mist?'#b0d8d7':'#c2a49a',.08);
  if(!mist)glow(left+size*.88,top+size*.24,size*.16,'#ff7020',light*.6);
 }
 for(let i=0;i<n;i++){
  const seed=i*53.29,depth=.28+.72*((i*.618)%1);
  const x=w*((i*.381966+.011)%1),y=h*((i*.75487+.1)%1);
  ctx.globalAlpha=.25+.2*sin(seed+t*1.5);
  switch(active){
   case 'fire':case 'war':{
    const u=(seed+t*(.09+.19*depth))%1;
    ctx.fillStyle='#ffb341';ctx.globalAlpha=(1-u)*.78;
    ctx.fillRect((fire?x0+size*.05*sin(seed):x)+sin(t*2+seed)*u*19,
     (fire?y0:h*.85)-u*(fire?size*.14:h*.8),1.6*depth,3*depth);break;
   }
   case 'rain':{
    const v=(y+t*(12+depth*45)+5*sin(t*2+i))%(h+60)-30;
    ctx.strokeStyle='#bde5ff';ctx.lineWidth=depth*1.7;
    ctx.beginPath();ctx.moveTo(x,v);ctx.lineTo(x-1,v+depth*23);ctx.stroke();
    ctx.fillStyle='#def6ff';ctx.fillRect(x-2,v+depth*23,2*depth,3*depth);break;
   }
   case 'love':{
    ctx.save();ctx.translate(x+18*sin(t+i),(y+t*(10+depth*16))%(h+32)-16);
    ctx.rotate(.6*sin(i+t));ctx.scale(depth,depth);ctx.fillStyle='#ff4062';
    ctx.beginPath();ctx.moveTo(0,5);ctx.bezierCurveTo(-13,-4,-3,-10,0,-4);
    ctx.bezierCurveTo(3,-10,13,-4,0,5);ctx.fill();ctx.restore();break;
   }
   case 'space':case 'football':case 'cinema':case 'horror':
    ctx.fillStyle=active==='cinema'?'#ffcd85':'#d2edff';
    ctx.fillRect((x+depth*t*3)%w,y+3*sin(t+i),depth*2,depth*2);break;
   case 'sea':{
    const u=(i*.618+t*.055)%1;
    ctx.fillStyle='#ffd79a';ctx.globalAlpha=.23*sin(PI*u);
    ctx.fillRect(left+size*(.095+.12*sin(seed)*u)+cos(t+i)*6,top+size*(.249+.24*u*u),2+u*18,1.4);break;
   }
  }
 }
 if(sea)glow(left+size*.085,top+size*.225,size*.33,'#ff9a45',.14+.04*sin(t));
 ctx.restore();
}
if(typeof roomId!=='undefined'&&roomId)reset();
})();
