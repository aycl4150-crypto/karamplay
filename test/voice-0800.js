/* KaramPlay Voice Chat · Alpha 0.8.5
   Ephemeral WebRTC mesh signaling over Supabase Realtime Broadcast/Presence. */
(()=>{
 'use strict';
 console.log('[KaramPlay Voice] Alpha 0.8.5 ses modülü yüklendi');
 const $=id=>document.getElementById(id);
 const state={channel:null,room:null,uid:null,userId:null,stream:null,peers:new Map(),remote:new Map(),enabled:false,starting:false,muted:false,volume:1,subscribed:false,iceQueue:new Map(),lastError:'',generation:0,retry:new Map(),queues:new Map()};
 const btn=document.createElement('button');btn.type='button';btn.id='kpVoiceToggle';btn.className='kp-voice-toggle';btn.title='Mikrofonu aç';btn.setAttribute('aria-label','Mikrofonu aç');btn.setAttribute('aria-pressed','false');btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7"/></svg>';
 const panel=document.createElement('div');panel.id='kpVoicePanel';panel.className='kp-voice-panel';panel.hidden=true;panel.innerHTML='<div class="kp-voice-panel-title">Sesli sohbet <span id="kpVoiceStatus">Kapalı</span></div><label class="kp-voice-volume"><span>Karşı tarafın sesi</span><input id="kpVoiceVolume" type="range" min="0" max="1" step="0.01" value="1"></label><div id="kpVoicePeers" class="kp-voice-peers">Henüz ses bağlantısı yok.</div><button id="kpVoiceListen" type="button" style="margin-top:8px;width:100%">Sesi dinle</button><button id="kpVoiceClose" type="button" style="margin-top:5px;width:100%">Paneli kapat</button>';
 const style=document.createElement('style');style.textContent=`
 #player.kp-cinema .kp-voice-toggle{position:absolute;z-index:8;top:calc(12px + env(safe-area-inset-top));left:calc(64px + env(safe-area-inset-left));width:44px;height:44px;padding:10px;border-radius:50%;display:grid;place-items:center;background:#141419c9;border:1px solid #ffffff30;color:#fff;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
 .kp-voice-toggle svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.kp-voice-toggle[aria-pressed=true]{background:#b50932;border-color:#ff5576}.kp-voice-toggle.kp-voice-busy{opacity:.55}
 .kp-voice-panel{pointer-events:auto;position:absolute;z-index:12;top:calc(64px + env(safe-area-inset-top));left:calc(12px + env(safe-area-inset-left));width:min(270px,calc(100vw - 24px));padding:13px;border-radius:14px;background:#17171eeF;border:1px solid #ffffff25;box-shadow:0 8px 28px #0008;color:#fff;font:13px system-ui;backdrop-filter:blur(12px)}.kp-voice-panel-title{display:flex;justify-content:space-between;gap:8px;font-weight:750;margin-bottom:12px}.kp-voice-panel-title span{font-weight:500;color:#aaa}.kp-voice-volume{display:grid;gap:7px;color:#bbb}.kp-voice-volume input{width:100%;accent-color:#e50935}.kp-voice-peers{margin-top:10px;color:#bbb;font-size:12px;line-height:1.6}.kp-voice-peer{display:flex;align-items:center;gap:7px}.kp-voice-dot{width:7px;height:7px;border-radius:50%;background:#777}.kp-voice-dot.on{background:#54d88c;box-shadow:0 0 8px #54d88c}
 `;document.head.append(style);
 const log=(...a)=>console.log('[KaramPlay Voice]',...a);
 const warn=(...a)=>console.warn('[KaramPlay Voice]',...a);
 function context(){return window.kpVoiceContext?.()||{};}
 function status(s){$('kpVoiceStatus').textContent=s;state.lastError=s;log(s);}
 function validPeer(id){return typeof id==='string'&&id!==state.uid&&!!state.channel?.presenceState()?.[id]?.some(m=>context().members?.has(m.user_id));}
 function render(){
   const el=$('kpVoicePeers');if(!el)return;
   el.replaceChildren();
   for(const [id,p] of state.peers){
     const line=document.createElement('div');line.className='kp-voice-peer';
     const dot=document.createElement('i');dot.className='kp-voice-dot'+(p.pc.connectionState==='connected'?' on':'');
     const text=document.createElement('span');text.textContent='Katılımcı · '+({connected:'Bağlı',connecting:'Bağlanıyor',failed:'Bağlantı başarısız',disconnected:'Bağlantı kesildi',new:'Hazırlanıyor'}[p.pc.connectionState]||p.pc.connectionState);
     line.append(dot,text);el.append(line);
   }
   if(!el.childNodes.length)el.textContent='Ses bağlantısı bekleniyor…';
 }
 async function send(p,kind,fields={}){
   if(!state.subscribed||state.peers.get(p.id)!==p)return false;
   const result=await state.channel.send({type:'broadcast',event:'kp-voice-signal',payload:{from:state.uid,to:p.id,room:state.room,call:p.call,kind,...fields}});
   if(result!=='ok')throw Error(kind+' gönderilemedi: '+result);
   if(kind!=='ice')log(kind+' gönderildi');
   return true;
 }
 function playRemote(){for(const a of state.remote.values())a.play().catch(e=>warn('Ses oynatma izni:',e.name));}
 function audioFor(p,e){
   if(state.peers.get(p.id)!==p)return;
   let a=state.remote.get(p.id);
   if(!a){a=document.createElement('audio');a.autoplay=true;a.playsInline=true;a.setAttribute('playsinline','');a.style.cssText='position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';$('player').append(a);state.remote.set(p.id,a);}
   a.srcObject=e.streams?.[0]||new MediaStream([e.track]);a.volume=state.volume;
   a.play().then(()=>log('Uzak ses oynatılıyor')).catch(()=>status('Sesi dinle düğmesine dokunun'));
   e.track.onunmute=()=>{log('Uzak ses akışı başladı');a.play().catch(()=>{});};
   log('Uzak ses kanalı alındı');render();
 }
 function dropPeer(id){
   const p=state.peers.get(id);if(p){state.peers.delete(id);p.pc.ontrack=null;p.pc.onicecandidate=null;p.pc.onconnectionstatechange=null;p.pc.close();}
   const a=state.remote.get(id);if(a){a.pause();a.srcObject=null;a.remove();state.remote.delete(id);}
   render();
 }
 function makePeer(id,call,initiator){
   dropPeer(id);
   const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}]});
   const p={id,call,pc,started:Date.now(),sent:false,iceOut:[],iceIn:[],transceiver:null,disconnectedAt:0};state.peers.set(id,p);
   // Both directions are negotiated once, even without a local microphone.
   // The answering side reuses the transceiver created by the remote offer.
   if(initiator){const track=state.stream?.getAudioTracks()[0];p.transceiver=pc.addTransceiver(track||'audio',{direction:'sendrecv'});}
   pc.onicecandidate=e=>{if(!e.candidate||state.peers.get(id)!==p)return;const candidate=e.candidate.toJSON();if(!p.sent)p.iceOut.push(candidate);else send(p,'ice',{candidate}).catch(warn);};
   pc.ontrack=e=>audioFor(p,e);
   pc.onconnectionstatechange=()=>{
     if(state.peers.get(id)!==p)return;
     log('WebRTC:',pc.connectionState,'ICE:',pc.iceConnectionState);
     if(pc.connectionState==='connected'){p.disconnectedAt=0;state.retry.delete(id);status(state.enabled?'Mikrofon açık · Bağlı':'Mikrofon kapalı · Bağlı');}
     if(pc.connectionState==='disconnected'||pc.connectionState==='failed')p.disconnectedAt||=Date.now();
     render();
   };
   pc.oniceconnectionstatechange=()=>log('ICE:',pc.iceConnectionState);
   render();return p;
 }
 async function flushLocal(p){p.sent=true;for(const candidate of p.iceOut.splice(0))await send(p,'ice',{candidate});}
 async function flushRemote(p){for(const candidate of p.iceIn.splice(0)){try{await p.pc.addIceCandidate(candidate);}catch(e){warn('ICE adayı:',e.name);}}}
 async function startOffer(id){
   if(!state.subscribed||!validPeer(id)||state.uid.localeCompare(id)>=0||state.peers.has(id))return;
   const p=makePeer(id,crypto.randomUUID(),true);
   try{
     await p.pc.setLocalDescription(await p.pc.createOffer());
     if(await send(p,'offer',{description:p.pc.localDescription.toJSON()}))await flushLocal(p);
   }catch(e){warn('Offer:',e.message);p.disconnectedAt=Date.now();}
 }
 async function processSignal(data){
   if(!data||data.room!==state.room||data.to!==state.uid||!validPeer(data.from)||typeof data.call!=='string')return;
   let p=state.peers.get(data.from);
   if(data.kind==='offer'){
     if(state.uid.localeCompare(data.from)<0||p?.call===data.call)return;
     p=makePeer(data.from,data.call,false);
     log('offer alındı');
     await p.pc.setRemoteDescription(data.description);
     if(state.peers.get(p.id)!==p)return;
     p.transceiver=p.pc.getTransceivers().find(x=>x.receiver.track.kind==='audio');
     if(!p.transceiver)throw Error('Ses kanalı bulunamadı');
     p.transceiver.direction='sendrecv';
     await p.transceiver.sender.replaceTrack(state.stream?.getAudioTracks()[0]||null);
     await p.pc.setLocalDescription(await p.pc.createAnswer());
     if(await send(p,'answer',{description:p.pc.localDescription.toJSON()}))await flushLocal(p);
     await flushRemote(p);
   }else if(p&&p.call===data.call&&data.kind==='answer'){
     if(p.pc.signalingState!=='have-local-offer')return;
     log('answer alındı');await p.pc.setRemoteDescription(data.description);await flushRemote(p);
   }else if(p&&p.call===data.call&&data.kind==='ice'&&data.candidate){
     if(!p.pc.remoteDescription)p.iceIn.push(data.candidate);
     else await p.pc.addIceCandidate(data.candidate);
   }
 }
 function signal(data){
   const id=data?.from;if(!id)return;
   const generation=state.generation;
   const previous=state.queues.get(id)||Promise.resolve();
   const pending=previous.catch(()=>{}).then(()=>{if(generation===state.generation)return processSignal(data);}).catch(e=>warn('Sinyal hatası:',e.message));
   state.queues.set(id,pending);pending.finally(()=>{if(state.queues.get(id)===pending)state.queues.delete(id);});
 }
 function sync(){
   if(!state.subscribed)return;
   const ids=Object.keys(state.channel.presenceState()).filter(validPeer);
   for(const id of state.peers.keys())if(!ids.includes(id))dropPeer(id);
   for(const id of ids){
     if(state.uid.localeCompare(id)>=0)continue;
     const p=state.peers.get(id);
     if(p&&(p.pc.connectionState==='failed'||p.disconnectedAt&&Date.now()-p.disconnectedAt>7000||p.pc.connectionState!=='connected'&&Date.now()-p.started>25000)){
       dropPeer(id);const last=state.retry.get(id)||0;state.retry.set(id,last+1);
       if(last>=2){status('Doğrudan bağlantı kurulamadı · TURN gerekebilir');continue;}
     }
     if(!state.peers.has(id)&&(state.retry.get(id)||0)<3)void startOffer(id);
   }
   render();
 }
 async function trackVoice(){
   if(!state.subscribed)return;
   const result=await state.channel.track({user_id:state.userId,client_id:state.uid,voice:state.enabled});
   if(result!=='ok')warn('Presence:',result);
 }
 function showMic(on){btn.setAttribute('aria-pressed',String(on));btn.title=on?'Mikrofonu kapat':'Mikrofonu aç';btn.setAttribute('aria-label',btn.title);}
 async function replaceMic(track){
   for(const p of state.peers.values())if(p.transceiver)try{await p.transceiver.sender.replaceTrack(track);}catch(e){warn('Mikrofon kanalı:',e.message);}
 }
 async function enable(){
   if(state.starting||state.enabled)return;
   const generation=state.generation;state.starting=true;btn.classList.add('kp-voice-busy');panel.hidden=false;
   try{
     const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
     if(generation!==state.generation){stream.getTracks().forEach(t=>t.stop());return;}
     state.stream=stream;state.enabled=true;showMic(true);status('Mikrofon açık');
     stream.getAudioTracks()[0].onended=()=>{if(state.stream===stream)void disable();};
     await replaceMic(stream.getAudioTracks()[0]);await trackVoice();sync();playRemote();
   }catch(e){if(generation===state.generation)status('Mikrofon açılamadı: '+e.name+' · Ses dinlenebilir');warn(e.message);}
   finally{if(generation===state.generation){state.starting=false;btn.classList.remove('kp-voice-busy');}}
 }
 async function disable(){
   state.enabled=false;const stream=state.stream;state.stream=null;stream?.getTracks().forEach(t=>t.stop());showMic(false);status('Mikrofon kapalı · Ses alımı açık');
   await replaceMic(null);await trackVoice();
 }
 function leave(){
   state.generation++;const ch=state.channel;state.channel=null;state.subscribed=false;state.starting=false;state.enabled=false;state.stream?.getTracks().forEach(t=>t.stop());state.stream=null;
   for(const id of [...state.peers.keys()])dropPeer(id);state.retry.clear();state.queues.clear();state.room=null;state.uid=null;state.userId=null;showMic(false);btn.classList.remove('kp-voice-busy');panel.hidden=true;
   if(ch)context().db?.removeChannel(ch).catch(()=>{});
 }
 function join(){
   const c=context();if(!c.roomId||!c.user||!c.db)return;if(state.room===c.roomId&&state.channel)return;
   leave();state.room=c.roomId;state.userId=c.user.id;state.uid=crypto.randomUUID();
   const ch=c.db.channel('kp-voice-v085-'+c.roomId,{config:{broadcast:{ack:true,self:false},presence:{key:state.uid}}});state.channel=ch;
   ch.on('broadcast',{event:'kp-voice-signal'},({payload})=>{if(ch===state.channel)signal(payload);})
   .on('presence',{event:'sync'},()=>{if(ch===state.channel){log('Presence peers:',Object.keys(ch.presenceState()).filter(validPeer).length);sync();}})
   .subscribe(async s=>{if(ch!==state.channel)return;log('Realtime channel:',s);state.subscribed=s==='SUBSCRIBED';if(state.subscribed){try{await trackVoice();sync();}catch(e){warn(e.message);}}else status('Ses sinyal bağlantısı: '+s);});
 }
 btn.addEventListener('click',()=>{panel.hidden=false;playRemote();if(!state.channel){status('Önce bir odaya katılın');return;}if(state.enabled)void disable();else void enable();});
 panel.querySelector('#kpVoiceVolume').addEventListener('input',e=>{state.volume=Number(e.target.value);for(const a of state.remote.values())a.volume=state.volume;});
 panel.querySelector('#kpVoiceListen').addEventListener('click',playRemote);
 panel.querySelector('#kpVoiceClose').addEventListener('click',()=>{panel.hidden=true;});
 panel.addEventListener('click',e=>e.stopPropagation());
 function mount(){const tools=$('cinemaTools');if(tools&&!btn.isConnected)tools.append(btn,panel);}
 document.addEventListener('click',playRemote);
 window.addEventListener('kp-room-changed',()=>{if(context().roomId)join();else leave();});
 window.addEventListener('pagehide',leave);
 setInterval(()=>{if(!context().roomId&&state.channel)leave();else if(context().roomId&&!state.channel)join();else sync();},2500);
 setInterval(async()=>{for(const p of state.peers.values()){if(p.pc.connectionState!=='connected')continue;try{let tx=0,rx=0;for(const stat of (await p.pc.getStats()).values()){if(stat.kind!=='audio'&&stat.mediaType!=='audio')continue;if(stat.type==='inbound-rtp')rx+=stat.bytesReceived||0;if(stat.type==='outbound-rtp')tx+=stat.bytesSent||0;}log('Ses paketleri · Gönderilen:',tx,'Alınan:',rx);}catch{}}},5000);
 mount();if(context().roomId)join();
 log('Arayüz ve oda olayları hazır');
})();
