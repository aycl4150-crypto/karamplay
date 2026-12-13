/* KaramPlay six-second cinematic intro — refined rabbit, smaller hero scale, smoother 3D details. */
(()=>{
'use strict';
const splash=document.getElementById('kpSplash'), canvas=document.getElementById('kpIntroCanvas'), final=document.getElementById('kpFinalLogo'), brand=document.getElementById('kpIntroBrand'), sound=document.getElementById('kpIntroSound');
if(!splash||!canvas)return;
const start=performance.now(), duration=6000;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const easeOutCubic=x=>1-Math.pow(1-clamp(x),3);
const mix=(a,b,t)=>a+(b-a)*t;
let gl, program, sphere, box, smile, ribbon, ribbonDark, frame=0, ended=false, audio=null, audioStarted=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;

function buildSphere(lat=30,lon=40){
  const v=[], idx=[];
  for(let j=0;j<=lat;j++){
    const a=Math.PI*j/lat;
    for(let i=0;i<=lon;i++){
      const b=2*Math.PI*i/lon;
      v.push(Math.sin(a)*Math.cos(b), Math.cos(a), Math.sin(a)*Math.sin(b));
    }
  }
  for(let j=0;j<lat;j++) for(let i=0;i<lon;i++){
    const k=j*(lon+1)+i;
    idx.push(k,k+1,k+lon+1,k+1,k+lon+2,k+lon+1);
  }
  return {verts:v, idx};
}
function buildBox(){
  const p=[
    // front
    -1,-1, 1, 0,0,1,   1,-1, 1, 0,0,1,   1, 1, 1, 0,0,1,  -1, 1, 1, 0,0,1,
    // back
     1,-1,-1, 0,0,-1, -1,-1,-1,0,0,-1, -1, 1,-1,0,0,-1,  1, 1,-1,0,0,-1,
    // left
    -1,-1,-1,-1,0,0,  -1,-1, 1,-1,0,0,  -1, 1, 1,-1,0,0, -1, 1,-1,-1,0,0,
    // right
     1,-1, 1,1,0,0,    1,-1,-1,1,0,0,    1, 1,-1,1,0,0,    1, 1, 1,1,0,0,
    // top
    -1, 1, 1,0,1,0,    1, 1, 1,0,1,0,    1, 1,-1,0,1,0,   -1, 1,-1,0,1,0,
    // bottom
    -1,-1,-1,0,-1,0,   1,-1,-1,0,-1,0,   1,-1, 1,0,-1,0,  -1,-1, 1,0,-1,0,
  ];
  const idx=[];
  for(let f=0;f<6;f++){
    const k=f*4; idx.push(k,k+1,k+2,k,k+2,k+3);
  }
  return {verts:p, idx, interleaved:true};
}
function smileGeometry(){
 const verts=[],idx=[];for(const side of [-1,1]){const base=verts.length/6;for(let i=0;i<=32;i++){const u=i/32,x=side*(.012+.175*u),y=.015-.052*Math.sin(Math.PI*u)+.046*u,z=.505;const dx=side*.175,dy=-.052*Math.PI*Math.cos(Math.PI*u)+.046,len=Math.hypot(dx,dy);for(let j=0;j<=12;j++){const a=j/12*Math.PI*2,nx=-dy/len*Math.cos(a),ny=dx/len*Math.cos(a),nz=Math.sin(a);verts.push(x+.023*nx,y+.023*ny,z+.023*nz,nx,ny,nz);}}for(let i=0;i<32;i++)for(let j=0;j<12;j++){let k=base+i*13+j;idx.push(k,k+1,k+13,k+1,k+14,k+13);}}return {verts,idx,interleaved:true};}
function ribbonGeometry(dark=false){const verts=[],idx=[];const N=192;function patch(a,b,y0,y1,rad){const k=verts.length/6;for(const [t,y] of [[a,y0],[b,y0],[b,y1],[a,y1]]){const x=Math.sin(t),z=Math.cos(t);verts.push(x*rad,y,z*rad*.73,x,0,z/.73);}idx.push(k,k+1,k+2,k,k+2,k+3);}
 for(let i=0;i<N;i++){const a=i/N*Math.PI*2,b=(i+1)/N*Math.PI*2,j=i%12;if(!dark){patch(a,b,-.15,-.115,1);patch(a,b,.115,.15,1);if(j<3||j>8){patch(a,b,-.115,-.075,1);patch(a,b,.075,.115,1);}patch(a,b,-.075,.075,1);}else if(j>=2&&j<=9){patch(a,b,-.060,.060,1.005);}}return {verts,idx,interleaved:true};}
function initGL(){
  gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
  if(!gl) throw Error('WebGL unavailable');
  const shader=(type,src)=>{const s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s;};
  const vs=`attribute vec3 p;attribute vec3 n;uniform mat4 model;uniform mat4 view;uniform vec3 scale;varying vec3 N;varying vec3 W;void main(){vec4 w=model*vec4(p*scale,1.0);W=w.xyz;N=normalize(mat3(model)*(n/max(scale,vec3(.001))));gl_Position=view*w;}`;
  const fs=`precision mediump float;varying vec3 N;varying vec3 W;uniform vec3 color;uniform float shine;uniform float gloss;void main(){vec3 n=normalize(N);vec3 l1=normalize(vec3(-2.8,4.5,5.8));vec3 l2=normalize(vec3(2.2,1.8,3.2));vec3 v=normalize(vec3(0.,0.,1.2));float d1=max(dot(n,l1),0.0);float d2=max(dot(n,l2),0.0);float amb=.51;float diff=.38*d1+.15*d2;float rim=pow(1.0-max(dot(n,v),0.0),2.8);vec3 h1=normalize(l1+v), h2=normalize(l2+v);float s1=pow(max(dot(n,h1),0.0),42.0)*shine;float s2=pow(max(dot(n,h2),0.0),18.0)*gloss;vec3 refl=vec3(.055,.048,.055)*rim;vec3 c=color*(amb+diff)+refl+vec3(s1*.55+s2*.30);gl_FragColor=vec4(c,1.0);}`;
  program=gl.createProgram(); gl.attachShader(program,shader(gl.VERTEX_SHADER,vs)); gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs)); gl.linkProgram(program); if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program)); gl.useProgram(program);
  const mk=(geom)=>{const inter=!!geom.interleaved; const arr=new Float32Array(geom.verts); const ind=new Uint16Array(geom.idx); const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW); const e=gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ind,gl.STATIC_DRAW); return {b,e,count:ind.length,interleaved:inter,stride:inter?24:0};};
  sphere=mk(buildSphere()); box=mk(buildBox()); smile=mk(smileGeometry()); ribbon=mk(ribbonGeometry()); ribbonDark=mk(ribbonGeometry(true));
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clearColor(0,0,0,0);
}
const white=[.99,.985,1], black=[.03,.03,.045], red=[.96,.06,.14], deepRed=[.60,.0,.10], glowRed=[1,.18,.26];
let rootX=0, rootY=0, yaw=0, zoom=1, camY=0, heroScale=.76;
const uniformCache={};const U=k=>uniformCache[k]||(uniformCache[k]=gl.getUniformLocation(program,k));
function draw(mesh,x,y,z,sx,sy,sz,col,rz=0,ry=0,shine=.3,gloss=.12,localTiltX=0){
  const cy=Math.cos(yaw), syaw=Math.sin(yaw), cz=Math.cos(rz), szn=Math.sin(rz), cyr=Math.cos(ry), syr=Math.sin(ry), cx=Math.cos(localTiltX), sxn=Math.sin(localTiltX);
  const xx=rootX+(x*cy+z*syaw)*heroScale, zz=(-x*syaw+z*cy)*heroScale;
  // R = Y(yawChar)*Z(rz)*Y(ry)*X(rx)
  const m00=(cy*cz*cyr-syaw*syr), m01=(cy*(cz*syr*sxn-szn*cx)-syaw*cyr*sxn), m02=(cy*(cz*syr*cx+szn*sxn)+syaw*cyr*cx);
  const m10=(szn*cyr),              m11=(szn*syr*sxn+cz*cx),              m12=(szn*syr*cx-cz*sxn);
  const m20=(-syaw*cz*cyr-cy*syr),  m21=(-syaw*(cz*syr*sxn-szn*cx)-cy*cyr*sxn), m22=(-syaw*(cz*syr*cx+szn*sxn)+cy*cyr*cx);
  const m=[m00,m10,m20,0,m01,m11,m21,0,m02,m12,m22,0,xx,y*heroScale+rootY,zz,1];
  gl.uniformMatrix4fv(U('model'),false,new Float32Array(m)); gl.uniform3f(U('scale'),sx*heroScale,sy*heroScale,sz*heroScale); gl.uniform3fv(U('color'),col); gl.uniform1f(U('shine'),shine); gl.uniform1f(U('gloss'),gloss);
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh.b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.e);
  const ap=gl.getAttribLocation(program,'p'), an=gl.getAttribLocation(program,'n'); gl.enableVertexAttribArray(ap); gl.enableVertexAttribArray(an);
  if(mesh.interleaved){ gl.vertexAttribPointer(ap,3,gl.FLOAT,false,24,0); gl.vertexAttribPointer(an,3,gl.FLOAT,false,24,12);} else { gl.vertexAttribPointer(ap,3,gl.FLOAT,false,0,0); gl.vertexAttribPointer(an,3,gl.FLOAT,false,0,0); }
  gl.drawElements(gl.TRIANGLES,Math.floor(mesh.count*(mesh.visible??1)/6)*6,gl.UNSIGNED_SHORT,0);
}
const orb=(...args)=>draw(sphere,...args);
const cube=(...args)=>draw(box,...args);

// Rounded connected limbs: use a capsule-like ellipsoid aligned between joints.
function limb(a,b,r,depth,col=white){
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
 const len=Math.hypot(dx,dy,dz), rz=Math.atan2(-dx,Math.hypot(dy,dz)), rx=Math.atan2(dz,-dy);
 orb((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len/2+r*.64,depth,col,rz,0,.24,.08,rx);
}
function render(t){
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.7),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const aspect=w/h,extent=Math.max(2.12,2.12/aspect),xextent=extent*aspect;
 const entry=clamp(t/2.02),travel=entry<.78?entry/.91:mix(.78/.91,1,ease((entry-.78)/.22));
 const turn=ease((t-1.78)/.72),trans=ease((t-2.52)/1.9),walk=1-ease((t-1.67)/.39);
 const phase=t*Math.PI*3.6; rootX=mix(-xextent-1.15,0,travel);yaw=mix(1.03,0,turn);rootY=.018*(1-Math.cos(phase*2))*walk;camY=mix(.06,.57,trans);zoom=mix(1,1.33,trans);
 gl.uniformMatrix4fv(U('view'),false,new Float32Array([zoom/xextent,0,0,0,0,zoom/extent,0,0,0,0,-.072,0,0,-camY*zoom/extent,0,1]));
 // Layered soft contact shadow, held on the floor instead of bobbing with the rig.
 const oy=rootY,ya=yaw;rootY=0;yaw=0;
 for(let i=0;i<8;i++){let a=i/7;orb(0,-1.565+i*.0004,-.08,.93-a*.49,.008,.51-a*.29,[.065-a*.047,.018-a*.010,.035-a*.022],0,0,0,0);}
 rootY=oy;yaw=ya;
 const bob=.009*(1-Math.cos(phase*2))*walk;
 // Torso overlaps hips and shoulders; no separate belly plate.
 orb(0,-.65+bob,0,.45,.65,.37,white,0,0,.25,.08,.025);
 for(const side of [-1,1]){
  const a=phase+(side===1?0:Math.PI), stride=Math.sin(a)*walk, lift=Math.max(0,Math.cos(a))*walk;
  const hip=[side*.19,-.99+bob,0], knee=[side*.20,-1.19+.055*lift,.12*stride], ankle=[side*.22,-1.43+.11*lift,.24*stride];
  limb(hip,knee,.19,.19);limb(knee,ankle,.17,.17);
  orb(ankle[0],ankle[1]-.005,ankle[2]+.085,.22,.135,.29,white,0,0,.24,.06,-.09*stride);
  const shoulder=[side*.34,-.31+bob,0], elbow=[side*.46,-.53+bob,-.14*stride], wrist=[side*.46,-.76+bob,-.27*stride];
  limb(shoulder,elbow,.14,.16);limb(elbow,wrist,.132,.14);
 }
 const headBob=.014*Math.sin(phase*2)*walk;
 orb(0,.34+headBob,0,.66,.58,.52,white,0,0,.42,.14);
 for(const side of [-1,1]){
  const sway=side*.18+.045*Math.sin(phase-side*.8)*walk;
  orb(side*.28,1.14+headBob,.02,.21,.76,.18,white,-sway,0,.34,.08);
  orb(side*.28,1.15+headBob,.17,.11,.56,.07,black,-sway,0,.14,.03);
 }
 const blink=1-.95*Math.exp(-Math.pow((t-2.26)/.08,2));
 for(const side of [-1,1]){
  orb(side*.24,.36+headBob,.46,.125,.145*blink,.085,black,0,0,.62,.20);
  if(blink>.35)orb(side*.205,.42+headBob,.53,.028,.034,.020,[1,1,1],0,0,.4,.14);
 }
 orb(0,.12+headBob,.51,.096,.062,.056,black,0,0,.2,.06);
 orb(0,.065+headBob,.522,.025,.055,.021,black,0,0,.08,.02);
 draw(smile,0,headBob,0,1,1,1,black,0,0,.1,.02);
 // Film enters as a continuous partial arc, rotates around the character in depth,
 // then closes into the final curved film band. Perforations are real cutouts.
 if(t>2.45){
  const q=ease((t-2.45)/1.65),settle=ease((t-3.35)/.95),oldYaw=yaw;yaw=0;
  const radius=mix(2.65,.95,settle),angle=(1-q)*Math.PI*2.8;
  const yy=mix(-.70,-.27,settle)+.16*Math.sin(angle)*(1-settle),tilt=.42*(1-settle);
  ribbon.visible=Math.max(0.025,ease((t-2.45)/1.08));ribbonDark.visible=ribbon.visible;
  draw(ribbon,0,yy,0,radius,1.10,radius,red,tilt,angle,.9,.32,.25*(1-settle));
  draw(ribbonDark,0,yy,0,radius,1.10,radius,deepRed,tilt,angle,.38,.16,.25*(1-settle));
  yaw=oldYaw;
 }
}

function playAudio(){
  if(ended||audioStarted)return; const AC=window.AudioContext||window.webkitAudioContext; if(!AC)return;
  try{
    audio=audio||new AC();
    const schedule=()=>{ if(ended||audioStarted||audio.state!=='running')return; audioStarted=true; sound.hidden=true; const elapsed=(performance.now()-start)/1000, base=audio.currentTime-elapsed+.02, master=audio.createGain(), comp=audio.createDynamicsCompressor(); master.gain.value=.32; master.connect(comp).connect(audio.destination);
      const tone=(at,dur,f,to,amp,type='sine')=>{ if(at<elapsed)return; let o=audio.createOscillator(),g=audio.createGain(),s=base+at; o.type=type; o.frequency.setValueAtTime(f,s); o.frequency.exponentialRampToValueAtTime(to,s+dur); g.gain.setValueAtTime(.0001,s); g.gain.exponentialRampToValueAtTime(amp,s+.025); g.gain.exponentialRampToValueAtTime(.0001,s+dur); o.connect(g).connect(master); o.start(s); o.stop(s+dur+.02); };
      const noise=(at,dur,f1,f2,amp)=>{ if(at<elapsed)return; let s=base+at,b=audio.createBuffer(1,Math.ceil(audio.sampleRate*dur),audio.sampleRate),d=b.getChannelData(0); for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length*.35); let o=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(); o.buffer=b; f.type='bandpass'; f.Q.value=.7; f.frequency.setValueAtTime(f1,s); f.frequency.exponentialRampToValueAtTime(f2,s+dur); g.gain.setValueAtTime(.0001,s); g.gain.exponentialRampToValueAtTime(amp,s+dur*.22); g.gain.exponentialRampToValueAtTime(.0001,s+dur); o.connect(f).connect(g).connect(master); o.start(s); o.stop(s+dur); };
      for(let at=.27;at<1.92;at+=.28){ tone(at,.14,88,41,.12); noise(at,.11,420,160,.07); }
      tone(.10,2.20,44,60,.22); noise(2.5,1.6,260,3800,.24); tone(2.6,1.55,96,180,.10,'triangle'); tone(4.14,1.48,70,34,.58); tone(4.22,.72,150,68,.22,'triangle'); [130.81,196,261.63,392].forEach((f,i)=>tone(4.28+i*.055,1.25,f,f,.10,'triangle')); tone(4.46,.66,1046,1588,.08); noise(4.20,.30,1200,280,.14);
    };
    if(audio.state==='running') schedule(); else audio.resume().then(schedule).catch(()=>{});
  }catch{}
}
sound.addEventListener('click',playAudio); playAudio();
function finish(){ if(ended)return; ended=true; cancelAnimationFrame(frame); splash.hidden=true; if(audio)audio.close().catch(()=>{}); if(gl){ gl.getExtension('WEBGL_lose_context')?.loseContext(); } }
try{ if(!reduced) initGL(); }catch(e){ gl=null; console.warn('KaramPlay intro fallback',e); }
function tick(now){
  if(ended)return; const t=clamp((now-start)/1000,0,6); if(t>=6){ finish(); return; }
  const reveal=ease((t-4.08)/.47);splash.style.setProperty('--kp-light-angle',`${-12+24*ease(t/5)}deg`);splash.style.setProperty('--kp-glint',`${100-100*ease((t-4.55)/.75)}%`);splash.style.setProperty('--kp-glint-alpha',String(ease((t-4.55)/.18)*(1-ease((t-5.15)/.25)))); splash.style.setProperty('--kp-bloom',String(ease((t-.05)/1.4))); splash.style.setProperty('--kp-rays',String(ease((t-1.95)/1.55)));
  if(gl && t<4.6){ try{ render(t); }catch(e){ gl=null; console.warn(e);} }
  canvas.style.opacity=String(gl?1-reveal:0);
  final.style.opacity=String(gl?reveal:ease((t-.4)/1.5));
  final.style.clipPath=gl?`inset(${(1-reveal)*12}% round ${(1-reveal)*24+8}px)`:'none';
  final.style.transform=`translate(-50%,-50%) scale(${mix(.94,1,reveal)})`;
  brand.style.opacity=String(ease((t-4.55)/.45));
  brand.style.transform=`translateY(${(1-ease((t-4.55)/.45))*9}px)`;
  splash.style.opacity=String(1-ease((t-5.5)/.5));
  frame=requestAnimationFrame(tick);
}
frame=requestAnimationFrame(tick); setTimeout(finish,duration);
})();
