/* KaramPlay original six-second, procedural WebGL brand sequence. */
(()=>{
'use strict';
const splash=document.getElementById('kpSplash'), canvas=document.getElementById('kpIntroCanvas'), final=document.getElementById('kpFinalLogo'), brand=document.getElementById('kpIntroBrand'), sound=document.getElementById('kpIntroSound');
if(!splash||!canvas)return;
const start=performance.now(), duration=6000, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=x=>{x=clamp(x);return x*x*(3-2*x)}, mix=(a,b,t)=>a+(b-a)*t;
let gl, program, sphere, frame=0, ended=false, audio=null, audioStarted=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function initGL(){
 gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});if(!gl)throw Error('WebGL unavailable');
 const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,`attribute vec3 p;attribute vec3 n;uniform mat4 model;uniform mat4 view;uniform vec3 scale;varying vec3 normal;varying vec3 world;void main(){vec4 w=model*vec4(p*scale,1.);world=w.xyz;normal=normalize(mat3(model)*(n/max(scale,vec3(.001))));gl_Position=view*w;}`));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 normal;varying vec3 world;uniform vec3 color;uniform float shine;void main(){vec3 N=normalize(normal);vec3 L=normalize(vec3(-3.,5.,6.));vec3 V=vec3(0.,0.,1.);float d=max(dot(N,L),0.);float rim=pow(1.-max(dot(N,V),0.),2.);float s=pow(max(dot(N,normalize(L+V)),0.),38.)*shine;vec3 c=color*(.31+.65*d)+vec3(.20,.015,.045)*rim+vec3(s);gl_FragColor=vec4(c,1.);}`));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const v=[],idx=[];for(let j=0;j<=24;j++){let a=Math.PI*j/24;for(let i=0;i<=32;i++){let b=2*Math.PI*i/32;v.push(Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b));}}for(let j=0;j<24;j++)for(let i=0;i<32;i++){let k=j*33+i;idx.push(k,k+33,k+1,k+1,k+33,k+34)}
 const mesh=(verts,indices)=>{let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);let e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);return {b,e,count:indices.length}};sphere=mesh(v,idx);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
}
const white=[.98,.97,1], black=[.024,.022,.028], red=[.95,.015,.075], darkred=[.19,.004,.025];
let rootX=0,yaw=0,rootY=0,camY=0,zoom=1;
const U=(k)=>gl.getUniformLocation(program,k);
function ball(x,y,z,sx,sy,sz,col,rz=0,ry=0,shine=.3){
 const cy=Math.cos(yaw),syaw=Math.sin(yaw),c=Math.cos(rz),s=Math.sin(rz),a=Math.cos(ry),b=Math.sin(ry);
 const xx=rootX+x*cy+z*syaw,zz=-x*syaw+z*cy;
 // Yaw of the character, then local Z and Y rotations.
 const m=[cy*c*a-syaw*b,s*a,-syaw*c*a-cy*b,0,-cy*s,c,syaw*s,0,cy*c*b+syaw*a,s*b,-syaw*c*b+cy*a,0,xx,y+rootY,zz,1];
 gl.uniformMatrix4fv(U('model'),false,new Float32Array(m));gl.uniform3f(U('scale'),sx,sy,sz);gl.uniform3fv(U('color'),col);gl.uniform1f(U('shine'),shine);gl.bindBuffer(gl.ARRAY_BUFFER,sphere.b);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,sphere.e);for(const name of ['p','n']){let a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,0,0)}gl.drawElements(gl.TRIANGLES,sphere.count,gl.UNSIGNED_SHORT,0);
}
function render(t){
 const rect=canvas.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,1.6),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const walk=1-ease((t-1.62)/.38), phase=t*Math.PI*3.7, trans=ease((t-2.5)/1.85), turn=ease((t-1.83)/.62);
 const aspect=w/h, extent=Math.max(2.25,2.25/aspect), xextent=extent*aspect;
 rootX=mix(-xextent-1.3,0,ease(t/2)); yaw=mix(1.06,0,turn);rootY=.055*Math.sin(phase*2)*walk;camY=mix(.1,.69,trans);zoom=mix(1,1.48,trans);
 gl.uniformMatrix4fv(U('view'),false,new Float32Array([zoom/xextent,0,0,0,0,zoom/extent,0,0,0,0,-.07,0,0,-camY*zoom/extent,0,1]));
 // Ground contact shadow, separately positioned from the walking rig.
 let tmp=yaw;yaw=0;ball(0,-1.53,0,.76,.026,.38,[.065,.009,.019],0,0,0);yaw=tmp;
 const swing=Math.sin(phase)*walk, swing2=-swing;
 ball(0,-.63,0,.54,.70,.39,white,0,0,.25);ball(0,-.66,.20,.43,.53,.27,white,0,0,.24);
 for(const side of [-1,1]){const sw=side===1?swing:swing2;ball(side*.49,-.55+.07*sw,.06+sw*.22,.18,.43,.19,white,-side*.40+sw*.15);ball(side*.24,-1.17+.08*Math.max(0,sw),sw*.23,.22,.30,.23,white,0);ball(side*.26,-1.39+.10*Math.max(0,sw),.13+sw*.25,.28,.16,.34,white,0);}
 const tilt=.035*Math.sin(phase)*walk;
 ball(0,.39,0,.84,.67,.60,white,tilt,0,.45);
 for(const side of [-1,1]){const ear=side*.25+.085*Math.sin(phase+side)*walk;ball(side*.40,1.21,0,.30,.86,.24,white,-ear,0,.4);ball(side*.40,1.23,.19,.16,.65,.095,black,-ear,0,.24);}
 const blink=1-.92*Math.exp(-Math.pow((t-2.28)/.075,2));
 for(const side of [-1,1]){ball(side*.34,.43,.535,.126,.15*blink,.084,black,0,0,.55);if(blink>.45)ball(side*.34-.031,.48,.609,.035,.036,.018,white,0,0,.4)}
 ball(0,.19,.61,.12,.073,.055,black,0,0,.28);ball(0,.105,.615,.034,.09,.024,black);
 for(const side of [-1,1])for(let i=0;i<11;i++){let a=i/10*Math.PI*.84;ball(side*(.035+.15*Math.sin(a)),.07-.085*Math.sin(a/ .84),.593,.028,.028,.026,black);}
 // A genuine depth-tested orbit, built from individually shaded film segments.
 if(t>2.5){const q=ease((t-2.5)/1.55), settle=ease((t-3.55)/.75), oldYaw=yaw;yaw=0;const offset=(1-q)*Math.PI*3.4;const count=Math.floor(5+43*q);for(let i=0;i<count;i++){const a=i/48*Math.PI*2+offset;const r=mix(1.40,.94,settle),y=mix(-.15+.25*Math.sin(a*2+t*3),-.17+.11*Math.cos(a),settle);let x=Math.sin(a)*r,z=Math.cos(a)*r*.65;ball(x,y,z,.092,.155,.08,red,0,a,.6);ball(x,y,z+.035,.052,.083,.044,darkred,0,a,.1);ball(x,y+.118,z+.025,.030,.021,.032,darkred,0,a,.1);ball(x,y-.118,z+.025,.030,.021,.032,darkred,0,a,.1);}yaw=oldYaw;}
}
function playAudio(){if(ended||audioStarted)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;try{audio=audio||new AC();const schedule=()=>{if(ended||audioStarted||audio.state!=='running')return;audioStarted=true;sound.hidden=true;const elapsed=(performance.now()-start)/1000,base=audio.currentTime-elapsed+.02,master=audio.createGain(),comp=audio.createDynamicsCompressor();master.gain.value=.32;master.connect(comp).connect(audio.destination);
 const tone=(at,dur,f,to,amp,type='sine')=>{if(at<elapsed)return;let o=audio.createOscillator(),g=audio.createGain(),s=base+at;o.type=type;o.frequency.setValueAtTime(f,s);o.frequency.exponentialRampToValueAtTime(to,s+dur);g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(amp,s+.025);g.gain.exponentialRampToValueAtTime(.0001,s+dur);o.connect(g).connect(master);o.start(s);o.stop(s+dur+.02)};
 const noise=(at,dur,f1,f2,amp)=>{if(at<elapsed)return;let s=base+at,b=audio.createBuffer(1,Math.ceil(audio.sampleRate*dur),audio.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;let o=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();o.buffer=b;f.type='bandpass';f.Q.value=.7;f.frequency.setValueAtTime(f1,s);f.frequency.exponentialRampToValueAtTime(f2,s+dur);g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(amp,s+dur*.22);g.gain.exponentialRampToValueAtTime(.0001,s+dur);o.connect(f).connect(g).connect(master);o.start(s);o.stop(s+dur)};
 for(let at=.25;at<1.95;at+=.27){tone(at,.13,95,42,.14);noise(at,.12,450,170,.08)}tone(.12,2.25,45,63,.23);noise(2.55,1.6,240,4200,.28);tone(2.6,1.7,90,180,.12,'triangle');tone(4.15,1.5,71,34,.66);tone(4.2,.75,150,68,.25,'triangle');[130.81,196,261.63,392].forEach((f,i)=>tone(4.28+i*.055,1.28,f,f,.11,'triangle'));tone(4.43,.65,1046,1568,.09);noise(4.21,.28,1100,300,.15);
 };if(audio.state==='running')schedule();else audio.resume().then(schedule).catch(()=>{});}catch{}}
 sound.addEventListener('click',playAudio);playAudio();
 function finish(){if(ended)return;ended=true;cancelAnimationFrame(frame);splash.hidden=true;if(audio)audio.close().catch(()=>{});if(gl){gl.getExtension('WEBGL_lose_context')?.loseContext();} }
 try{if(!reduced)initGL();}catch(e){gl=null;console.warn('KaramPlay intro fallback',e);}
 function tick(now){if(ended)return;const t=clamp((now-start)/1000,0,6);if(t>=6){finish();return;}const reveal=ease((t-3.85)/.65);splash.style.setProperty('--kp-bloom',String(ease((t-.05)/1.5)));splash.style.setProperty('--kp-rays',String(ease((t-2.05)/1.6)));if(gl&&t<4.5){try{render(t);}catch(e){gl=null;}}canvas.style.opacity=String(gl?1-reveal:0);final.style.opacity=String(gl?reveal:ease((t-.4)/1.5));final.style.clipPath=gl?`inset(${(1-reveal)*35}% round ${(1-reveal)*38+8}px)`:'none';final.style.transform=`translate(-50%,-50%) scale(${mix(.79,1,reveal)})`;brand.style.opacity=String(ease((t-4.5)/.45));brand.style.transform=`translateY(${(1-ease((t-4.5)/.45))*9}px)`;splash.style.opacity=String(1-ease((t-5.5)/.5));frame=requestAnimationFrame(tick);}
 frame=requestAnimationFrame(tick);setTimeout(finish,duration); 
})();
