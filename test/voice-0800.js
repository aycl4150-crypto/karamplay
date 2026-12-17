/* KaramPlay Voice Chat · Alpha 0.8.8
   Ephemeral WebRTC mesh signaling over Supabase Realtime Broadcast/Presence. */
(()=>{
 'use strict';
 console.log('[KaramPlay Voice] Alpha 0.8.8 ses modülü yüklendi');
 const $=id=>document.getElementById(id);
 const state={channel:null,room:null,uid:null,userId:null,stream:null,peers:new Map(),remote:new Map(),enabled:false,starting:false,muted:false,volume:1,subscribed:false,iceQueue:new Map(),lastError:'',generation:0,retry:new Map(),queues:new Map(),micIntent:0,wantMic:false,levels:new Map(),audioRoutes:new Map()};
 const btn=document.createElement('button');btn.type='button';btn.id='kpVoiceToggle';btn.className='kp-voice-toggle';btn.title='Mikrofonu aç';btn.setAttribute('aria-label','Mikrofonu aç');btn.setAttribute('aria-pressed','false');btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7"/><path class="kp-mic-slash" d="M3 3l18 18"/></svg>';
 const speakerIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/></svg>';
 const muteIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/></svg>';
 const volBtn=document.createElement('button');volBtn.type='button';volBtn.id='kpVoiceSettings';volBtn.className='kp-voice-toggle';volBtn.innerHTML=speakerIcon;volBtn.title='Ses ayarları';volBtn.setAttribute('aria-label','Ses ayarları');volBtn.setAttribute('aria-expanded','false');volBtn.setAttribute('aria-controls','kpVoicePanel');
 const panel=document.createElement('div');panel.id='kpVoicePanel';panel.className='kp-voice-panel';panel.hidden=true;panel.innerHTML='<div class="kp-voice-fader"><div class="kp-voice-rail" aria-hidden="true"></div><input id="kpVoiceVolume" aria-label="Karşı tarafın sesi" type="range" min="0" max="100" step="1" value="100"></div><button id="kpVoiceMute" type="button" aria-label="Karşı tarafın sesini sustur" aria-pressed="false">'+speakerIcon+'</button>';
 const alertBox=document.createElement('div');alertBox.id='kpVoiceAlert';alertBox.hidden=true;alertBox.innerHTML='<span id="kpVoiceStatus" role="status"></span><button id="kpVoiceRetry" type="button" hidden>Tekrar bağlan</button>';
 const style=document.createElement('style');style.textContent=`
 #player.kp-cinema{--kp-voice-left:max(12px,env(safe-area-inset-left));--kp-voice-width:var(--kp34-btn,42px);--kp-voice-glass:linear-gradient(155deg,rgba(38,39,45,.88),rgba(15,15,20,.94));--kp-voice-stroke:rgba(255,255,255,.16)}
 #player.kp-cinema.kp34-mobile{--kp-voice-left:max(7px,env(safe-area-inset-left))}
 #player.kp-cinema .kp-voice-toggle{position:absolute;z-index:8;top:max(7px,env(safe-area-inset-top));left:var(--kp-voice-left);width:var(--kp-voice-width);height:var(--kp-voice-width);padding:0;border-radius:13px;display:grid;place-items:center;background:var(--kp-voice-glass);border:1px solid var(--kp-voice-stroke);color:#f4f4f6;opacity:.88;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;box-shadow:0 3px 12px #0005,inset 0 1px 0 #ffffff09;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);transition:opacity .18s,background .18s,border-color .18s,box-shadow .18s}
 #player.kp-cinema #kpVoiceSettings{top:calc(max(7px,env(safe-area-inset-top)) + var(--kp-voice-width) + 7px)}
 #player.kp-cinema.kp-show-controls .kp-voice-toggle,#player.kp-cinema .kp-voice-toggle:is(:hover,:focus-visible,[aria-expanded=true],[aria-pressed=true]){opacity:1}
 #player.kp-cinema #kpVoiceSettings[aria-expanded=true]{border-color:#ffffff42;background:linear-gradient(145deg,#36373cdb,#1c1b21f0)}
 .kp-voice-toggle svg,#kpVoiceMute svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
 #kpVoiceToggle[aria-pressed=false] svg{opacity:.85}#kpVoiceToggle[aria-pressed=true] .kp-mic-slash{display:none}
 #player.kp-cinema #kpVoiceToggle[aria-pressed=true]{background:linear-gradient(150deg,#ab153b,#720d28);border-color:#ef507466;color:#fff}
 #player.kp-cinema #kpVoiceToggle.kp-speaking{background:linear-gradient(150deg,#21744d,#12442e);border-color:#70e5a6bb;box-shadow:0 0 0 2px #51dd8420,0 0 12px #31c77a44}
 #kpVoiceSettings.kp-remote-speaking{border-color:#62e8a0!important;box-shadow:0 0 10px #31c77a66!important}
 #kpVoiceToggle.kp-voice-busy{opacity:.55!important}#kpVoiceSettings.kp-muted{color:#ff829a}
 .kp-voice-panel[hidden],#kpVoiceRetry[hidden],#kpVoiceAlert[hidden]{display:none!important}
 .kp-voice-panel{--kp-vol:100%;pointer-events:auto;position:absolute;z-index:12;top:calc(max(7px,env(safe-area-inset-top)) + 2 * var(--kp-voice-width) + 14px);left:var(--kp-voice-left);width:var(--kp-voice-width);padding:0 0 3px;margin:0;display:flex;flex-direction:column;align-items:stretch;gap:0;border:1px solid var(--kp-voice-stroke);border-radius:14px;overflow:hidden;background:var(--kp-voice-glass);box-shadow:0 8px 25px #0006,inset 0 1px 0 #ffffff0a;box-sizing:border-box;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);animation:kp-voice-enter .15s ease-out}
 @keyframes kp-voice-enter{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:translateY(0)}}
 /* A decorative narrow rail leaves the full panel width available to touch. */
 .kp-voice-fader{position:relative;height:clamp(88px,28dvh,150px);flex:none;min-width:0;touch-action:none}
 .kp-voice-rail{pointer-events:none;position:absolute;top:13px;bottom:13px;left:50%;transform:translateX(-50%);width:6px;border-radius:8px;background:linear-gradient(to bottom,#ff3158 0%,#e50935 var(--kp-vol),#53535c var(--kp-vol),#53535c 100%);box-shadow:inset 0 0 0 1px #ffffff12}
 .kp-voice-rail::after{content:'';position:absolute;top:var(--kp-vol);left:50%;transform:translate(-50%,-50%);width:12px;height:12px;border-radius:50%;background:#f8f8fa;border:1px solid #ffffffb3;box-shadow:0 2px 5px #0009}
 #player.kp-cinema #kpVoiceVolume{position:absolute;inset:0;appearance:none;-webkit-appearance:none;writing-mode:vertical-lr;direction:ltr;display:block;box-sizing:border-box;width:100%;height:100%;margin:0;padding:7px 0;border:0;opacity:0;touch-action:none;cursor:pointer;background:transparent}
 #kpVoiceVolume::-webkit-slider-runnable-track{background:transparent;border:0;width:100%}
 #kpVoiceVolume::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:12px;height:12px;border-radius:50%;background:#fff;border:0}
 #kpVoiceVolume::-moz-range-track{background:transparent;border:0}#kpVoiceVolume::-moz-range-thumb{width:12px;height:12px;border-radius:50%;background:#fff;border:0}
 .kp-voice-fader:focus-within .kp-voice-rail::after{box-shadow:0 0 0 3px #ffffff25,0 2px 5px #0009}
 #player.kp-cinema #kpVoiceMute{flex:none;width:calc(100% - 6px);height:28px;min-width:0;margin:0 3px;padding:0;display:grid;place-items:center;border:0;border-radius:9px;background:transparent;box-shadow:none;color:#dddde2;transition:background .16s,color .16s}
 #player.kp-cinema #kpVoiceMute:is(:hover,:focus-visible){background:#ffffff12;color:#fff}
 #player.kp-cinema #kpVoiceMute svg{width:18px;height:18px}
 #player.kp-cinema #kpVoiceMute[aria-pressed=true]{color:#ff6686;background:#e5093517}
 .kp-voice-panel.kp-muted .kp-voice-rail{background:#53535c}.kp-voice-panel.kp-muted .kp-voice-rail::after{background:#bbbcc4;border-color:#bbbcc4}
 @media(prefers-reduced-motion:reduce){.kp-voice-panel{animation:none}.kp-voice-toggle{transition:none}}
 #kpVoiceAlert{position:absolute;top:max(7px,env(safe-area-inset-top));left:calc(var(--kp-voice-left) + var(--kp-voice-width) + 6px);width:min(215px,calc(100% - 120px));padding:6px 8px;border-radius:8px;z-index:15;background:#17171ef2;color:#fff;font:11px system-ui;pointer-events:auto}
 #player.kp-cinema #kpVoiceRetry{display:block;margin:5px 0 0;width:100%;padding:5px;font-size:11px}
 #player.kp-cinema.kp34-chat-open :is(.kp-voice-toggle,.kp-voice-panel,#kpVoiceAlert){visibility:hidden;pointer-events:none}
 @media(max-height:320px){.kp-voice-fader{height:78px}}
 `;document.head.append(style);
 function showPanel(on){panel.hidden=!on;volBtn.setAttribute('aria-expanded',String(on));}
 const log=(...a)=>console.log('[KaramPlay Voice]',...a);
 const warn=(...a)=>console.warn('[KaramPlay Voice]',...a);
 function context(){return window.kpVoiceContext?.()||{};}
 let alertTimer=0;
 function status(s){state.lastError=s;log(s);const retry=$('kpVoiceRetry');const failure=/TURN|bağlantısı:|başarısız/i.test(s);const error=failure||/açılamadı|dokunun|katılın/i.test(s);$('kpVoiceStatus').textContent=s;retry.hidden=!failure;clearTimeout(alertTimer);alertBox.hidden=!error;if(error&&!failure)alertTimer=setTimeout(()=>{alertBox.hidden=true;},6000);}
 function validPeer(id){return typeof id==='string'&&id!==state.uid&&!!state.channel?.presenceState()?.[id]?.some(m=>context().members?.has(m.user_id));}
 function render(){const talking=[...state.peers.values()].some(p=>p.talking);volBtn.classList.toggle('kp-remote-speaking',talking);volBtn.title=talking?'Karşı taraf konuşuyor · Ses ayarları':'Ses ayarları';}
 async function send(p,kind,fields={}){
   if(!state.subscribed||state.peers.get(p.id)!==p)return false;
   const result=await state.channel.send({type:'broadcast',event:'kp-voice-signal',payload:{from:state.uid,to:p.id,room:state.room,call:p.call,kind,...fields}});
   if(result!=='ok')throw Error(kind+' gönderilemedi: '+result);
   if(kind!=='ice')log(kind+' gönderildi');
   return true;
 }
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 let audioCtx=null, gainRequested=false;
 function removeRoute(a){const r=state.audioRoutes.get(a);if(r){try{r.source.disconnect();r.gain.disconnect();}catch{}state.audioRoutes.delete(a);}a.muted=state.muted;}
 function applyAudio(a){
   const r=state.audioRoutes.get(a);if(r){r.gain.gain.value=state.muted?0:state.volume;a.muted=true;return;}
   a.muted=state.muted||state.volume===0;try{a.volume=state.volume;}catch{}
 }
 async function enableGain(){
   if(!ios||!gainRequested)return;
   try{
     const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
     if(!audioCtx){audioCtx=new AC();audioCtx.onstatechange=()=>{if(audioCtx.state!=='running'){for(const a of [...state.audioRoutes.keys()]){removeRoute(a);applyAudio(a);a.play().catch(()=>{});}}};}await audioCtx.resume();if(audioCtx.state!=='running')return;
     for(const a of state.remote.values()){
       if(!a.srcObject||state.audioRoutes.has(a))continue;
       const source=audioCtx.createMediaStreamSource(a.srcObject),gain=audioCtx.createGain();gain.gain.value=state.muted?0:state.volume;
       source.connect(gain);gain.connect(audioCtx.destination);state.audioRoutes.set(a,{source,gain});applyAudio(a);
     }
   }catch(e){warn('iOS ses seviyesi:',e.message);}
 }
 function updateVolume(){
   panel.style.setProperty('--kp-vol',Math.round(state.volume*100)+'%');
   panel.classList.toggle('kp-muted',state.muted||state.volume===0);
   $('kpVoiceVolume').setAttribute('aria-valuetext',state.muted?'Sessiz':Math.round(state.volume*100)+'%');
   $('kpVoiceMute').innerHTML=state.muted?muteIcon:speakerIcon;$('kpVoiceMute').setAttribute('aria-pressed',String(state.muted));$('kpVoiceMute').setAttribute('aria-label',state.muted?'Karşı tarafın sesini aç':'Karşı tarafın sesini sustur');
   volBtn.classList.toggle('kp-muted',state.muted||state.volume===0);volBtn.innerHTML=state.muted||state.volume===0?muteIcon:speakerIcon;
   for(const a of state.remote.values())applyAudio(a);
   if(state.muted||state.volume===0)releaseDuck();
 }
 function playRemote(){if(gainRequested)void enableGain();for(const a of state.remote.values())a.play().catch(e=>warn('Ses oynatma izni:',e.name));}
 function audioFor(p,e){
   if(state.peers.get(p.id)!==p)return;
   let a=state.remote.get(p.id);
   if(!a){a=document.createElement('audio');a.autoplay=true;a.playsInline=true;a.setAttribute('playsinline','');a.style.cssText='position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';$('player').append(a);state.remote.set(p.id,a);}
   removeRoute(a);a.srcObject=e.streams?.[0]||new MediaStream([e.track]);applyAudio(a);
   a.play().then(()=>log('Uzak ses oynatılıyor')).catch(()=>status('Sesi dinlemek için hoparlöre dokunun'));
   e.track.onunmute=()=>{log('Uzak ses akışı başladı');a.play().catch(()=>{});};
   if(gainRequested)void enableGain();log('Uzak ses kanalı alındı');render();
 }
 function dropPeer(id){
   const p=state.peers.get(id);if(p){for(const key of state.levels.keys())if(key.startsWith(id+':'))state.levels.delete(key);state.peers.delete(id);p.pc.ontrack=null;p.pc.onicecandidate=null;p.pc.onconnectionstatechange=null;p.pc.close();}
   const a=state.remote.get(id);if(a){removeRoute(a);a.pause();a.srcObject=null;a.remove();state.remote.delete(id);}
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
       if(last>=2){status(/OPR\//.test(navigator.userAgent||'')?'Opera bağlantısı kurulamadı · Edge veya Chrome deneyin · TURN gerekebilir':'Doğrudan bağlantı kurulamadı · TURN gerekebilir');continue;}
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
 function showMic(on){btn.setAttribute('aria-pressed',String(on));btn.title=on?'Mikrofonu kapat':'Mikrofonu aç / basılı tutarak konuş';btn.setAttribute('aria-label',btn.title);if(!on)btn.classList.remove('kp-speaking');}
 async function replaceMic(track){
   // Invoke all sender updates immediately; later mic intents win in sender order.
   await Promise.all([...state.peers.values()].filter(p=>p.transceiver).map(async p=>{try{await p.transceiver.sender.replaceTrack(track);}catch(e){warn('Mikrofon kanalı:',e.message);}}));
 }
 async function enable(){
   if(state.wantMic)return;
   const generation=state.generation,intent=++state.micIntent;state.wantMic=true;state.starting=true;btn.classList.add('kp-voice-busy');
   try{
     const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
     if(generation!==state.generation||intent!==state.micIntent||!state.wantMic){stream.getTracks().forEach(t=>t.stop());return;}
     state.stream=stream;state.enabled=true;showMic(true);status('Mikrofon açık');
     stream.getAudioTracks()[0].onended=()=>{if(state.stream===stream)void disable();};
     await replaceMic(stream.getAudioTracks()[0]);if(intent!==state.micIntent||generation!==state.generation)return;await trackVoice().catch(warn);sync();playRemote();
   }catch(e){if(generation===state.generation&&intent===state.micIntent){state.wantMic=false;status('Mikrofon açılamadı: '+e.name);showPanel(true);showMic(false);}warn(e.message);}
   finally{if(generation===state.generation&&intent===state.micIntent){state.starting=false;btn.classList.remove('kp-voice-busy');}}
 }
 async function disable(){
   const intent=++state.micIntent,generation=state.generation;
   state.wantMic=false;state.starting=false;state.enabled=false;const stream=state.stream;state.stream=null;stream?.getTracks().forEach(t=>t.stop());showMic(false);btn.classList.remove('kp-voice-busy');status('Mikrofon kapalı · Ses alımı açık');
   await replaceMic(null);if(intent===state.micIntent&&generation===state.generation)await trackVoice().catch(warn);
 }
 function leave(){
   cancelHold();state.micIntent++;state.wantMic=false;state.generation++;const ch=state.channel;state.channel=null;state.subscribed=false;state.starting=false;state.enabled=false;state.stream?.getTracks().forEach(t=>t.stop());state.stream=null;
   for(const id of [...state.peers.keys()])dropPeer(id);state.retry.clear();state.queues.clear();state.levels.clear();state.localTalkingUntil=0;state.room=null;state.uid=null;state.userId=null;showMic(false);btn.classList.remove('kp-voice-busy');showPanel(false);alertBox.hidden=true;clearTimeout(alertTimer);resetDuck();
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
 let hold=null,suppressClick=false;
 function cancelHold(){
   if(!hold)return;const h=hold;hold=null;clearTimeout(h.timer);
   if(h.long){suppressClick=true;if(h.temporary)void disable();}
 }
 btn.addEventListener('pointerdown',e=>{
   if(e.button!==0||hold)return;suppressClick=false;e.stopPropagation();
   const h={id:e.pointerId,long:false,temporary:false,timer:0};hold=h;
   try{btn.setPointerCapture(e.pointerId);}catch{}
   h.timer=setTimeout(()=>{if(hold!==h)return;h.long=true;suppressClick=true;playRemote();if(!state.channel){showPanel(true);status('Önce bir odaya katılın');return;}if(!state.wantMic){h.temporary=true;void enable();}},350);
 });
 for(const name of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(name,e=>{if(hold?.id===e.pointerId){e.stopPropagation();cancelHold();}});
 btn.addEventListener('contextmenu',e=>e.preventDefault());
 btn.addEventListener('click',e=>{e.stopPropagation();if(suppressClick&&e.detail!==0){suppressClick=false;return;}suppressClick=false;playRemote();if(!state.channel){showPanel(true);status('Önce bir odaya katılın');return;}if(state.wantMic)void disable();else void enable();});
 volBtn.addEventListener('click',e=>{e.stopPropagation();showPanel(panel.hidden);playRemote();});
 panel.querySelector('#kpVoiceVolume').addEventListener('input',e=>{state.volume=Number(e.target.value)/100;state.muted=false;gainRequested||=ios&&state.volume>0&&state.volume<1;updateVolume();if(gainRequested)void enableGain();});
 panel.querySelector('#kpVoiceMute').addEventListener('click',()=>{state.muted=!state.muted;if(!state.muted&&state.volume===0){state.volume=1;$('kpVoiceVolume').value=100;}updateVolume();playRemote();});
 
 function retryConnection(){state.retry.clear();if(!state.subscribed||[...state.peers].some(([id,p])=>p.pc.connectionState!=='connected'&&state.uid.localeCompare(id)>0)){leave();join();return;}for(const [id,p] of state.peers)if(p.pc.connectionState!=='connected'&&state.uid.localeCompare(id)<0)dropPeer(id);status('Bağlantı yeniden deneniyor');sync();}
 alertBox.querySelector('#kpVoiceRetry').addEventListener('click',retryConnection);

 for(const name of ['click','pointerdown','pointerup','pointercancel','touchstart','touchend']){panel.addEventListener(name,e=>e.stopPropagation());alertBox.addEventListener(name,e=>e.stopPropagation());}
 window.addEventListener('blur',cancelHold);
 window.addEventListener('online',()=>{if(state.channel){state.retry.clear();sync();}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelHold();});
 new MutationObserver(()=>{if(!$('player').classList.contains('kp-cinema')||$('player').classList.contains('kp34-chat-open')){cancelHold();showPanel(false);}}).observe($('player'),{attributes:true,attributeFilter:['class']});
 function mount(){const tools=$('cinemaTools');if(tools&&!btn.isConnected)tools.append(btn,volBtn,panel,alertBox);}
 // Local movie ducking follows actual incoming speech, never the local mic switch.
 const DUCK_FACTOR=.6,HOLD_MS=2000,VOICE_LEVEL=.035;
 let movieFactor=1,movieTarget=1,fadeTimer=0,restoreTimer=0,lastSpeechAt=0;
 function setMovieFactor(value){movieFactor=value;window.kpVoiceFilmFactor?.(value);}
 function fadeMovie(target){
   if(movieTarget===target)return;movieTarget=target;clearTimeout(fadeTimer);
   const from=movieFactor,start=Date.now(),duration=target<from?220:450;
   const frame=()=>{const t=Math.min(1,(Date.now()-start)/duration),ease=t*t*(3-2*t);setMovieFactor(from+(target-from)*ease);if(t<1)fadeTimer=setTimeout(frame,50);else fadeTimer=0;};
   frame();
 }
 function releaseDuck(){clearTimeout(restoreTimer);restoreTimer=0;lastSpeechAt=0;fadeMovie(1);}
 function resetDuck(){clearTimeout(restoreTimer);clearTimeout(fadeTimer);restoreTimer=fadeTimer=0;lastSpeechAt=0;movieTarget=1;setMovieFactor(1);}
 function remoteSpeech(now){
   lastSpeechAt=now;fadeMovie(DUCK_FACTOR);clearTimeout(restoreTimer);
   const check=()=>{const remaining=HOLD_MS-(Date.now()-lastSpeechAt);if(remaining>0){restoreTimer=setTimeout(check,remaining);return;}restoreTimer=0;fadeMovie(1);};
   restoreTimer=setTimeout(check,HOLD_MS);
 }
 let meterBusy=false;
 function level(stat,key){
   const prev=state.levels.get(key);state.levels.set(key,{energy:stat.totalAudioEnergy,duration:stat.totalSamplesDuration,bytes:stat.bytesReceived});
   if(stat.type==='inbound-rtp'&&prev&&Number.isFinite(stat.bytesReceived)&&stat.bytesReceived===prev.bytes&&!(stat.totalSamplesDuration>prev.duration))return 0;
   if(Number.isFinite(stat.audioLevel))return stat.audioLevel;
   if(!prev||!Number.isFinite(stat.totalAudioEnergy)||!(stat.totalSamplesDuration>prev.duration))return 0;
   return Math.sqrt(Math.max(0,(stat.totalAudioEnergy-prev.energy)/(stat.totalSamplesDuration-prev.duration)));
 }
 setInterval(async()=>{
   if(meterBusy)return;meterBusy=true;let local=0;const gen=state.generation,intent=state.micIntent;
   try{
     for(const [id,p] of state.peers){
       if(p.pc.connectionState!=='connected'){p.talking=false;continue;}
       let remote=0;
       try{
         for(const stat of (await p.pc.getStats()).values()){
           if(stat.kind!=='audio'&&stat.mediaType!=='audio')continue;
           if(stat.type==='media-source')local=Math.max(local,level(stat,id+':'+stat.id));
           if(stat.type==='inbound-rtp')remote=Math.max(remote,level(stat,id+':'+stat.id));
         }
         if(gen!==state.generation||state.peers.get(id)!==p)continue;
         const now=Date.now(),a=state.remote.get(id);
         if(remote>VOICE_LEVEL){p.talkingUntil=now+450;if(a&&!state.muted&&state.volume>0&&(!a.paused||state.audioRoutes.has(a)))remoteSpeech(now);}
         p.talking=(p.talkingUntil||0)>now;
       }catch{}
     }
     if(gen===state.generation){if(state.enabled&&intent===state.micIntent&&local>VOICE_LEVEL)state.localTalkingUntil=Date.now()+450;btn.classList.toggle('kp-speaking',state.enabled&&intent===state.micIntent&&(state.localTalkingUntil||0)>Date.now());render();}
   }finally{meterBusy=false;}
 },200);
 document.addEventListener('click',playRemote);
 window.addEventListener('kp-room-changed',()=>{if(context().roomId)join();else leave();});
 window.addEventListener('pagehide',leave);
 setInterval(()=>{if(!context().roomId&&state.channel)leave();else if(context().roomId&&!state.channel)join();else sync();},2500);
 setInterval(async()=>{for(const p of state.peers.values()){if(p.pc.connectionState!=='connected')continue;try{let tx=0,rx=0;for(const stat of (await p.pc.getStats()).values()){if(stat.kind!=='audio'&&stat.mediaType!=='audio')continue;if(stat.type==='inbound-rtp')rx+=stat.bytesReceived||0;if(stat.type==='outbound-rtp')tx+=stat.bytesSent||0;}log('Ses paketleri · Gönderilen:',tx,'Alınan:',rx);}catch{}}},5000);
 mount();updateVolume();if(context().roomId)join();
 log('Arayüz ve oda olayları hazır');
})();
