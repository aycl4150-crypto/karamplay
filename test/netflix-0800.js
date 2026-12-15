(()=>{'use strict';
const origin=location.origin, status=$('kpNetflixStatus'), open=$('kpNetflixOpen'), host=$('kpNetflixHost');
let linked='', lastRoom='', busy=false, lastRevision=-1, lastCommand=0, suppressUntil=0, bridgeSeen=0, lastHostEvent=0;
const source=()=>room?.source_type==='url'?kpNetflixLink(room.source_url):'';
const send=(kind,data={})=>window.postMessage({kpConnect:'app',kind,...data},origin);
function detach(){if(linked)send('detach');linked='';lastRevision=-1;}
window.kpNetflixRender=()=>{const url=source();host.hidden=!room||room.host_id!==user?.id;open.hidden=!url; if(lastRoom!==roomId||linked&&linked!==url){detach();lastRoom=roomId;}if(!url)status.textContent='Netflix izleme bağlantısını odaya ekleyin.';else if(!linked)status.textContent='Her cihazda Connect eklentisini kurup Netflix sekmesini bağlayın.';};
$('kpNetflixSelect').onclick=async()=>{try{if(!room||room.host_id!==user?.id)throw Error('Yalnızca oda kurucusu kaynak seçebilir.');const url=kpNetflixLink($('kpNetflixURL').value.trim());if(!url)throw Error('Netflix /watch/ bağlantısı girin.');await setState('url',url,false,0);window.kpNetflixRender();}catch(e){status.textContent=e.message||String(e);}};
open.onclick=()=>{const url=source();if(!url)return;linked=url;lastRevision=-1;bridgeSeen=0;status.textContent='Connect eklentisi bekleniyor…';send('open',{url});setTimeout(()=>{if(linked===url&&!bridgeSeen){status.textContent='Eklenti yanıt vermedi. Kurup KaramPlay sayfasını yenileyin.';linked='';}},5000);};
window.addEventListener('message',async e=>{if(e.source!==window||e.origin!==origin||e.data?.kpConnect!=='extension')return;const p=e.data; if(!linked||linked!==source())return;bridgeSeen=Date.now();if(p.kind==='status'){status.textContent=String(p.message||'').slice(0,180);return;}if(p.kind!=='state'||p.url!==linked||!Number.isFinite(p.time)||p.time<0||typeof p.playing!=='boolean')return;
status.textContent='Netflix sekmesi bağlı · '+(p.playing?'Oynatılıyor':'Duraklatıldı');
if(room.host_id!==user?.id||busy||Date.now()<suppressUntil||!p.changed||Date.now()-lastHostEvent<200)return;
lastHostEvent=Date.now();busy=true;try{await setState('url',linked,p.playing,p.time);lastRevision=Number(room.revision);}catch(e){status.textContent='Senkronizasyon hatası: '+e.message;}finally{busy=false;}
});
setInterval(()=>{if(!roomId||!source()){if(linked)detach();return;}if(lastRoom!==roomId||linked!==source()){window.kpNetflixRender();return;}if(!linked||!bridgeSeen)return;const rev=Number(room.revision), isHost=room.host_id===user?.id;if(!isHost||rev!==lastRevision&&!busy){if(rev!==lastRevision||!isHost&&Date.now()-lastCommand>4000){lastRevision=rev;lastCommand=Date.now();suppressUntil=Date.now()+1200;send('apply',{url:linked,time:target(),playing:!!room.is_playing});}}},500);
window.addEventListener('kp-room-changed',()=>{detach();window.kpNetflixRender();});window.addEventListener('pagehide',detach);window.kpNetflixRender();
})();
