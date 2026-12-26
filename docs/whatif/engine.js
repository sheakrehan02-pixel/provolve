/* What if: the player. Each mystery is a short film you can poke at:
   a real-image scene, a big title, one or two sentences per chapter. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const small=()=>innerWidth<760;

/* ---------- real pictures, straight from Wikimedia Commons ---------- */
const ASSETS={
  milkyway:['6/60','ESO_-_Milky_Way.jpg',6000],
  earthDay:['0/04','Solarsystemscope_texture_8k_earth_daymap.jpg',8192],
  earthNight:['b/b3','Solarsystemscope_texture_8k_earth_nightmap.jpg',8192],
  earthClouds:['7/7a','Solarsystemscope_texture_8k_earth_clouds.jpg',8192],
  moon:['d/d1','Solarsystemscope_texture_8k_moon.jpg',8192],
  mars:['7/70','Solarsystemscope_texture_8k_mars.jpg',8192],
  jupiter:['5/5e','Solarsystemscope_texture_8k_jupiter.jpg',4096],
  mercury:['2/27','Solarsystemscope_texture_8k_mercury.jpg',8192],
  venus:['5/57','Solarsystemscope_texture_4k_venus_atmosphere.jpg',4096],
  saturn:['1/1e','Solarsystemscope_texture_8k_saturn.jpg',4096],
  ringAlpha:['7/7d','Solarsystemscope_texture_2k_saturn_ring_alpha.png',2048],
  sun:['a/a4','Solarsystemscope_texture_8k_sun.jpg',4096],
  reactor:['8/87','IAEA_02790015_(5613115146).jpg',1328],
  copter:['6/6b','IAEA_02790036_(5613126700).jpg',3536],
  pripyat:['d/d4','Центр_города_Припять_на_фоне_4_энергоблокаа_ЧАЭС.jpg',3852],
  astronaut:['9/91','Bruce_McCandless_II_during_EVA_in_1984.jpg',3072],
  aldrin:['9/98','Aldrin_Apollo_11_original.jpg',3912],
  earth17:['9/97','The_Earth_seen_from_Apollo_17.jpg',3000],
  m87:['4/4f','Black_hole_-_Messier_87_crop_max_res.jpg',4320],
  field:['c/c4','Field_Hamois_Belgium_Luc_Viatour.jpg',2000],
  marsGround:['8/80','Curiosity_Sends_a_Postcard_From_Mount_Sharp’s_Boxwork_Region_(PIA26680).jpg',3840],
  blackMarble:['a/af','BlackMarble20161km.jpg',43200],
  pillars:['6/68','Pillars_of_creation_2014_HST_WFC3-UVIS_full-res_denoised.jpg',6780],
  cliffs:['4/44','NASA’s_Webb_Reveals_Cosmic_Cliffs,_Glittering_Landscape_of_Star_Birth.jpg',14575]
};
const LOCAL={earthDay:'earth-day',earthNight:'earth-night',moon:'moon'};   // kept on this site, so they always load
function assetURLs(key,want){
  if(window.__WI_LOCAL&&__WI_LOCAL[key])return[__WI_LOCAL[key]];
  const out=[];
  if(key==='earthClouds')out.push('whatif/img/clouds.webp');
  if(key==='milkyway')out.push('whatif/img/galaxy.webp');
  if(LOCAL[key])out.push('whatif/img/'+LOCAL[key]+(want>=3840&&key!=='moon'?'-4k':'-2k')+'.jpg');
  const [h,n,ow]=ASSETS[key],e=encodeURIComponent(n).replace(/\(/g,'%28').replace(/\)/g,'%29');
  const w=want>=3840?3840:want>=1920?1920:1280;
  if(w<ow){out.push(`https://upload.wikimedia.org/wikipedia/commons/thumb/${h}/${e}/${w}px-${e}`);out.push(`https://thumb.wikimedia.org/wikipedia/commons/thumb/${h}/${e}/${w}px-${e}`);}
  if(ow<=8192)out.push(`https://upload.wikimedia.org/wikipedia/commons/${h}/${e}`);
  return out;
}
const texCache={};
function tex(key,want){
  want=want||(small()?1920:3840);
  const id=key+'@'+want;if(texCache[id])return texCache[id];
  const L=new THREE.TextureLoader();L.setCrossOrigin('anonymous');
  const list=assetURLs(key,want);
  return texCache[id]=new Promise(res=>{
    (function next(i){
      if(i>=list.length){res(null);return;}
      L.load(list[i],t=>{t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());res(t);},undefined,()=>next(i+1));
    })(0);
  });
}
function img(key,want){return assetURLs(key,want||(small()?1920:3840));}

/* ---------- renderer ---------- */
const canvas=$('#c');
let renderer=null;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.outputEncoding=THREE.sRGBEncoding;}catch(e){renderer=null;}
let pixel=1;
function applySize(){if(!renderer)return;renderer.setPixelRatio(Math.min(2,devicePixelRatio||1)*pixel);renderer.setSize(innerWidth,innerHeight,false);}


/* ---------- a shared kit for scenes in space: a real Earth, its air, the Sun, the Milky Way ---------- */
const EARTH_VS=`varying vec3 vN,vW,vO;varying vec2 vUv;
void main(){vUv=uv;vO=normalize(position);vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const EARTH_FS=`
varying vec3 vN,vW,vO;varying vec2 vUv;
uniform sampler2D uDay,uNight,uClouds;uniform float uHasDay,uHasNight,uHasClouds;
uniform vec3 uSun,uSunO;uniform float uSunAmt,uAmb,uIce,uOceanIce,uLights,uRing,uCircle,uTri,uDiam,uDiamLon,uTime,uSpin;
float ringDens(float r){if(r<1.3||r>2.3)return 0.;float d=smoothstep(1.3,1.36,r)*(1.-smoothstep(2.24,2.3,r));
 d*=1.-.92*(smoothstep(1.9,1.93,r)*(1.-smoothstep(1.99,2.02,r)));d*=r<1.55?.45:1.;d*=.78+.22*sin(r*97.)*sin(r*41.);return d;}
float line(float d,float w){float f=fwidth(d)*1.2+w;return 1.-smoothstep(0.,f,abs(d));}
void main(){
 vec3 N=normalize(vN),V=normalize(cameraPosition-vW),L=normalize(uSun);
 vec3 tex=uHasDay>.5?texture2D(uDay,vUv).rgb:mix(vec3(.04,.12,.32),vec3(.25,.35,.18),step(.15,sin(vUv.x*31.)*sin(vUv.y*17.)));
 float oc=smoothstep(.03,.12,tex.b-tex.r*1.05);
 vec3 day=pow(tex,vec3(2.2));
 // A textured frost line advances from the poles toward the equator.
 float relief=texture2D(uDay,vUv*3.).g;
 float polar=abs(vO.y)*.78+.14*relief+.08*tex.g;
 float freeze=mix(uIce,uOceanIce,oc);
 float frost=smoothstep(.84,1.03,polar+freeze*1.05)*smoothstep(0.,.15,freeze);
 day=mix(day,mix(vec3(.38,.59,.78),vec3(.91,.96,1.),.45+relief*.55),frost);
 float l=dot(N,L),lit=smoothstep(-.09,.12,l)*sqrt(max(.015,l))*uSunAmt;
 if(uRing>0.&&uSunO.y*vO.y<0.){float t=-vO.y/uSunO.y;vec3 q=vO+uSunO*t;lit*=1.-ringDens(length(q.xz))*.82*uRing;}
 vec3 col=day*(lit*1.25+uAmb);
 if(uHasClouds>.5){
   vec2 uv=vUv+vec2(uTime*.00028,0.);
   float cloud=texture2D(uClouds,uv).r;
   float shadow=texture2D(uClouds,uv+vec2(.0018,.001)).r;
   col*=1.-.4*shadow;
   col=mix(col,vec3(.94,.97,1.)*(lit*1.35+uAmb*.8),cloud*.94*(1.-.8*uOceanIce));
   oc*=1.-cloud;
  }
 vec3 R=reflect(-L,N);col+=vec3(1.,.93,.8)*pow(max(dot(R,V),0.),60.)*oc*lit*.3*(1.-uOceanIce);
 if(uHasNight>.5){vec3 n=pow(texture2D(uNight,vUv).rgb,vec3(2.2));float lum=max(n.r-n.b*.7,0.);col+=lum*vec3(1.,.72,.4)*(1.-smoothstep(0.,.25,lit))*uLights*2.2;}
 float fr=pow(clamp(1.-dot(N,V),0.,1.),2.6);
 float glint=pow(max(dot(R,V),0.),290.);
 col+=vec3(1.,.79,.5)*glint*lit*oc*(1.-frost)*1.8;col+=vec3(.15,.43,.98)*fr*(lit*.83+uAmb*.28);
 col+=vec3(1.,.29,.06)*exp(-abs(l)*22.)*uSunAmt*(.021+.17*fr);
 if(uCircle>0.){float colat=acos(clamp(vO.y,-1.,1.)),lon=atan(vO.z,vO.x);
  float track=line(colat-uCircle,.0025);
  float progress=fract((lon-uTime*.62)/6.2831853);
  float pulse=exp(-progress*9.);
  col+=mix(vec3(1.,.32,.035),vec3(1.,.85,.34),pulse)*track*(1.9+3.*pulse);
  vec3 waypoint=vec3(cos(uTime*.62)*sin(uCircle),cos(uCircle),sin(uTime*.62)*sin(uCircle));
  col+=vec3(1.,.72,.22)*exp(-distance(normalize(vO),waypoint)*100.)*8.;
  if(uDiam>0.){float dl=sin(colat)*sin(lon-uDiamLon);col+=vec3(.45,.75,1.)*line(dl,.0015)*step(colat,uCircle)*2.*uDiam;}
 }
 if(uTri>0.){float colat=acos(clamp(vO.y,-1.,1.)),lon=atan(vO.z,vO.x);
  float a=line(sin(colat)*sin(lon),.002)*step(0.,cos(lon))*step(colat,1.5708);
  float b=line(sin(colat)*cos(lon),.002)*step(0.,sin(lon))*step(colat,1.5708);
  float c=line(colat-1.5708,.002)*step(0.,cos(lon))*step(0.,sin(lon));
  col+=vec3(.55,1.,.6)*max(a,max(b,c))*2.2*uTri;}
 col=1.-exp(-col*1.35);
 gl_FragColor=vec4(pow(col,vec3(1./2.2)),1.);
}`;
const ATMO_FS=`varying vec3 vN,vW;uniform vec3 uSun;uniform float uSunAmt,uAmb;
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);float k=pow(clamp(.74-dot(-N,V)*-1.,0.,1.),1.)*0.;
 float rim=pow(clamp(1.-abs(dot(N,V)),0.,1.),3.8);float l=smoothstep(-.35,.5,dot(N,normalize(uSun)));
 vec3 c=mix(vec3(.97,.32,.11),vec3(.22,.55,1.),smoothstep(.02,.56,l))*rim*(l*uSunAmt*1.28+uAmb*.32);gl_FragColor=vec4(c,1.);}`;
function glowTex(stops){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),gr=g.createRadialGradient(128,128,0,128,128,128);
  stops.forEach(s=>gr.addColorStop(s[0],s[1]));g.fillStyle=gr;g.fillRect(0,0,256,256);const t=new THREE.CanvasTexture(c);return t;}
function addBlend(m){m.blending=THREE.CustomBlending;m.blendEquation=THREE.AddEquation;m.blendSrc=THREE.SrcAlphaFactor;m.blendDst=THREE.OneFactor;m.transparent=true;m.depthWrite=false;return m;}
function space(opt){
  opt=opt||{};
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(opt.fov||34,innerWidth/innerHeight,.001,400);
  const EU={uDay:{value:null},uNight:{value:null},uClouds:{value:null},uHasDay:{value:0},uHasNight:{value:0},uHasClouds:{value:0},
    uSun:{value:new THREE.Vector3(1,.2,.4).normalize()},uSunO:{value:new THREE.Vector3(1,0,0)},uSunAmt:{value:1},uAmb:{value:.02},uIce:{value:0},uOceanIce:{value:0},
    uLights:{value:1},uRing:{value:0},uCircle:{value:0},uTri:{value:0},uDiam:{value:0},uDiamLon:{value:0},uTime:{value:0},uSpin:{value:0}};
  const earth=new THREE.Mesh(new THREE.SphereGeometry(1,128,96),new THREE.ShaderMaterial({uniforms:EU,vertexShader:EARTH_VS,fragmentShader:EARTH_FS,extensions:{derivatives:true}}));
  const tilt=new THREE.Group();tilt.add(earth);scene.add(tilt);
  const AU={uSun:EU.uSun,uSunAmt:EU.uSunAmt,uAmb:EU.uAmb};
  const atmo=new THREE.Mesh(new THREE.SphereGeometry(1.035,96,64),addBlend(new THREE.ShaderMaterial({uniforms:AU,vertexShader:'varying vec3 vN,vW;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:ATMO_FS,side:THREE.FrontSide})));
  tilt.add(atmo);
  // the Milky Way all around
  const SU={uSky:{value:null},uHas:{value:0},uBright:{value:.55}};
  const sky=new THREE.Mesh(new THREE.SphereGeometry(200,64,32),new THREE.ShaderMaterial({uniforms:SU,side:THREE.BackSide,depthWrite:false,
    vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 vD;uniform sampler2D uSky;uniform float uHas,uBright;
      float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      void main(){vec3 d=normalize(vD);vec3 c;
       if(uHas>.5){float u=atan(d.z,d.x)/6.2831853+.5,v=asin(clamp(d.y,-1.,1.))/3.14159265+.5;c=texture2D(uSky,vec2(u,v)).rgb;c*=c;}
       else{vec3 p=d*420.,id=floor(p);float r=h(id);c=r>.994?vec3(1.)*pow(max(0.,1.-length(fract(p)-.5)*2.4),3.)*2.5:vec3(0.);
        c+=vec3(.05,.045,.06)*exp(-pow(dot(d,normalize(vec3(.2,.9,.35)))*3.,2.));}
       gl_FragColor=vec4(pow(c*uBright,vec3(1./2.2)),1.);}`}));
  sky.rotation.set(.9,.3,.5);scene.add(sky);
  const sun=new THREE.Sprite(addBlend(new THREE.SpriteMaterial({map:glowTex([[0,'rgba(255,255,255,1)'],[.06,'rgba(255,250,235,1)'],[.12,'rgba(255,214,150,.55)'],[.35,'rgba(255,170,90,.12)'],[1,'rgba(0,0,0,0)']]),color:0xffffff})));
  sun.scale.set(30,30,1);scene.add(sun);
  const k={scene,cam,earth,tilt,atmo,sky,sun,EU,SU,
    load(){
      return Promise.all([
        tex('earthDay').then(t=>{if(t){EU.uDay.value=t;EU.uHasDay.value=1;}}),
        tex('earthNight').then(t=>{if(t){EU.uNight.value=t;EU.uHasNight.value=1;}}),
        tex('milkyway').then(t=>{if(t){t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;SU.uSky.value=t;SU.uHas.value=1;}}),
        opt.clouds===false?null:tex('earthClouds',2048).then(t=>{if(t){t.wrapS=THREE.RepeatWrapping;EU.uClouds.value=t;EU.uHasClouds.value=1;}})
      ]);
    },
    setSun(dir,amt){dir=dir.clone().normalize();EU.uSun.value.copy(dir);if(amt!=null)EU.uSunAmt.value=amt;
      sun.position.copy(dir).multiplyScalar(150);sun.material.opacity=EU.uSunAmt.value;sun.visible=EU.uSunAmt.value>.01;
      earth.updateMatrixWorld();const inv=new THREE.Matrix3().setFromMatrix4(earth.matrixWorld).invert();EU.uSunO.value.copy(dir).applyMatrix3(inv).normalize();},
    frame(t){EU.uTime.value=t;cam.aspect=innerWidth/innerHeight;
      if(small())cam.setViewOffset(innerWidth,innerHeight,0,-innerHeight*.13,innerWidth,innerHeight);else cam.clearViewOffset();   // keep the planet below the title on phones
      cam.updateProjectionMatrix();renderer.render(scene,cam);},
    dispose(){scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}
  };
  return k;
}

/* ---------- the films ---------- */
const ORDER=['blackhole','chernobyl','sun','rings','worlds','pi','fourd','light'];
const FILMS={};
// Integral of an exponentially decaying input impulse, calibrated at 60 Hz.
function motion(dt,friction){
  const decay=Math.pow(friction,dt*60);
  return {decay,travel:(1-decay)/(1-friction)};
}
window.WI={motion,space,glowTex,addBlend,register(f){FILMS[f.id]=f;if(waiting&&waiting.id===f.id){const w=waiting;waiting=null;play(w.id,w.step);}},tex,img,clamp,reduce,small,
  ease:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,
  lerp:(a,b,t)=>a+(b-a)*t,smooth:(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);}};
let waiting=null;
function loadFilm(id){
  if(document.querySelector('script[data-film="'+id+'"]'))return;
  const s=document.createElement('script');s.src='whatif/'+id+'.js';s.dataset.film=id;document.head.appendChild(s);
}

const S={film:null,inst:null,ch:0,time:0,chapterTime:0};
const sim=$('#sim');

function words(el,text){el.innerHTML='';text.split(' ').forEach((w,i)=>{const s=document.createElement('span');s.className='w';s.textContent=w;s.style.transitionDelay=(.15+i*.09)+'s';el.appendChild(s);el.appendChild(document.createTextNode(' '));});}

// One shot per simulation. The camera is available immediately on input.
const replay=document.createElement('button');
replay.id='replay';
replay.textContent='Replay intro';
$('#chap .row').append(replay);
let cancelShot=()=>{};
function intro(id){
  cancelShot();
  const video=document.createElement('video');
  const skip=document.createElement('button');
  video.className='opening';
  video.muted=true;
  video.playsInline=true;
  video.setAttribute('aria-hidden','true');
  skip.id='cut';
  skip.textContent='Skip intro';
  sim.append(video,skip);
  const timeout=setTimeout(finish,4200);
  const events=['wheel','pointerdown','keydown'];
  function finish(){
    if(cancelShot!==finish)return;
    clearTimeout(timeout);
    events.forEach(type=>window.removeEventListener(type,finish,true));
    video.onplaying=video.onended=video.onerror=null;
    video.pause();
    video.classList.remove('visible');
    skip.remove();
    setTimeout(()=>video.remove(),340);
    if(cancelShot===finish)cancelShot=()=>{};
  }
  cancelShot=finish;
  skip.onclick=finish;
  events.forEach(type=>window.addEventListener(type,finish,{capture:true,passive:true}));
  video.onplaying=()=>video.classList.add('visible');
  video.onended=video.onerror=finish;
  video.src='whatif/shots/'+id+'.mp4';
  video.play().catch(finish);
}
replay.onclick=()=>{if(S.film)intro(S.film.id)};

// The simulation and camera have independent clocks. Inspect a frozen
// instant from another angle without advancing the orbit or jump.
const controls=document.createElement('div');
controls.id='lab';
controls.innerHTML=`
  <div class="transport">
    <button type="button" id="pauseSim">Pause</button>
    <button type="button" id="slowSim" aria-pressed="false">¼ speed</button>
    <button type="button" id="simMusic">Music</button>
    <button type="button" id="focusSim">Full view</button>
  </div>
  <label><span></span><input type="range" min="0" max="1000"><output></output></label>`;
controls.hidden=true;
controls.setAttribute("aria-live","off");
const toggle=document.createElement('button');
toggle.textContent='Experiment';
toggle.setAttribute('aria-controls','lab');
toggle.setAttribute('aria-expanded','false');
$('#chap .row').prepend(toggle);
$('#chap').append(controls);
const exit=document.createElement('button');
exit.id='exitFocus';
exit.textContent='Show controls';
exit.hidden=true;
sim.append(exit);
function focusMode(on){
  sim.classList.toggle('immersive',on);
  exit.hidden=!on;
  (on?exit:$('#focusSim')).focus({preventScroll:true});
}
$('#simMusic').onclick=()=>$('#studio-open').click();
$('#focusSim').onclick=()=>focusMode(true);
exit.onclick=()=>focusMode(false);
toggle.onclick=()=>{
  controls.hidden=!controls.hidden;
  toggle.setAttribute('aria-expanded',String(!controls.hidden));
  sim.classList.toggle('testing',!controls.hidden);
  compact();
};
const dial=controls.querySelector('input');
function updateDial(){
  const tool=S.inst?.experiment;
  dial.parentElement.hidden=!tool;
  if(!tool)return;
  const value=tool.value();
  if(dial.previousElementSibling.textContent!==tool.name)dial.previousElementSibling.textContent=tool.name;
  if(!dial.matches(':active'))dial.value=Math.round(value*1000);
  const label=tool.format(value);
  if(dial.nextElementSibling.textContent!==label)dial.nextElementSibling.textContent=label;
}
dial.oninput=()=>{
  const experiment=S.inst?.experiment;
  if(!experiment)return;
  experiment.set(+dial.value/1000);
  updateDial();
};
let paused=false,slow=false;
function pause(value){
  paused=value;
  $('#pauseSim').textContent=paused?'Resume':'Pause';
}
$('#pauseSim').onclick=()=>pause(!paused);
$('#slowSim').onclick=()=>{
  slow=!slow;
  $('#slowSim').setAttribute('aria-pressed',String(slow));
};
function open(id,step){
  waiting=null;
  if(!renderer){showHome();return;}
  if(!FILMS[id]){waiting={id,step};loadFilm(id);showShell(id);return;}
  play(id,step);
}
function showShell(id){
  $('#home').classList.add('hidden');$('#stars').classList.add('hidden');sim.classList.remove('hidden');
  $('#load').classList.remove('done');
}
function play(id,step){
  stop();
  const f=FILMS[id];S.film=f;S.ch=clamp(step|0,0,f.chapters.length-1);
  showShell(id);
  sim.classList.remove('on');
  const n=ORDER.indexOf(id)+1;
  $('#no').textContent='What if · '+String(n).padStart(2,'0');
  words($('#t1'),f.t1);words($('#t2'),f.t2);
  $('#t').setAttribute('aria-label',f.q);
  $('#pn').textContent=String(n).padStart(2,'0');$('#pt').textContent=String(ORDER.length).padStart(2,'0');
  $('#hint').textContent=f.hint||'';
  $('#credit').textContent=f.credit||'';
  document.title=f.q;
  const rail=$('#rail');rail.innerHTML='';
  f.chapters.forEach((c,i)=>{const b=document.createElement('button');b.innerHTML='<span>'+String(i+1).padStart(2,'0')+' '+c.h+'</span><i></i>';b.setAttribute('aria-label','Chapter '+(i+1)+': '+c.h);b.onclick=()=>chapter(i);rail.appendChild(b);});
  pixel=Math.max(.9,f.pixel||1);applySize();
  $('#reads').innerHTML='';
  const ctx={renderer,THREE,W:innerWidth,H:innerHeight,tex,img,fx:$('#fx'),
    reads(rows){const box=$('#reads');if(box.children.length!==rows.length)box.innerHTML=rows.map(()=>'<div><span></span><b></b></div>').join('');
      rows.forEach((r,k)=>{const d=box.children[k];if(d.children[0].textContent!==r[0])d.children[0].textContent=r[0];if(d.children[1].textContent!==r[1])d.children[1].textContent=r[1];});},
    flash(a){const el=$('#flash');el.style.transition='none';el.style.opacity=a==null?1:a;requestAnimationFrame(()=>{el.style.transition='opacity 1.6s';el.style.opacity=0;});},
    ready(){if(S.ctx!==ctx)return;$('#load').classList.add('done');setTimeout(()=>{if(S.ctx===ctx)sim.classList.add('on')},200);},
    get chapter(){return S.ch;}};
  S.ctx=ctx;
  // first person / third person
  const vb=$('#views');vb.innerHTML='';vb.hidden=!f.views;S.view=0;
  ctx.view=0;ctx.setView=i=>{S.view=ctx.view=i;[...vb.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));};
  if(f.views)f.views.forEach((v,i)=>{const b=document.createElement('button');b.type='button';b.textContent=v;b.onclick=()=>{ctx.setView(i);if(S.inst&&S.inst.view)S.inst.view(i);compact();};vb.appendChild(b);});
  ctx.setView(f.defaultView||0);
  sim.classList.remove('compact');clearTimeout(S.ct);S.ct=setTimeout(compact,4200);
  $('#chap').classList.toggle('min',localStorage.getItem('wi-min')==='1');$('#fold').textContent=$('#chap').classList.contains('min')?'Show text':'Hide text';
  if(!reduce && !S.ch)intro(id);
  S.inst=f.start(ctx);
  S.time=S.chapterTime=0;
  last=performance.now();ft=16;frames=0;
  pause(false);
  if(slow)$('#slowSim').click();
  if(!controls.hidden)toggle.click();
  showChapter(true);
  if(S.inst.chapter)S.inst.chapter(S.ch,-1);
  updateDial();
  if(S.inst.view)S.inst.view(S.view);
  setTimeout(()=>{if(S.film===f){$('#load').classList.add('done');sim.classList.add('on');}},6000);  // never hang on a slow picture
  ORDER.forEach(o=>{if(o!==id&&Math.abs(ORDER.indexOf(o)-ORDER.indexOf(id))===1)setTimeout(()=>loadFilm(o),2500);});
}
function stop(){
  waiting=null;cancelShot();
  if(!exit.hidden)focusMode(false);
  if(S.inst&&S.inst.stop)S.inst.stop();
  S.ctx=null;S.inst=null;S.film=null;$('#fx').innerHTML='';
  if(renderer){renderer.setClearColor(0x000000,1);renderer.clear();}
}
function showChapter(first){
  const f=S.film,c=f.chapters[S.ch],box=$('#chap');
  $('#ck').innerHTML='<b>'+String(S.ch+1).padStart(2,'0')+'</b><span>'+c.h+'</span>';
  $('#cp').textContent=c.p;
  const m=$('#cm');m.textContent=c.more||'';m.hidden=true;$('#deeper').hidden=!c.more;$('#deeper').textContent='Go deeper';
  const nx=$('#nextc');
  if(S.ch<f.chapters.length-1){nx.textContent='Next: '+f.chapters[S.ch+1].h+' ↓';nx.hidden=false;}
  else{const n=ORDER[(ORDER.indexOf(f.id)+1)%ORDER.length];nx.textContent='Next mystery →';nx.hidden=false;nx.dataset.film=n;}
  if(S.ch<f.chapters.length-1)delete nx.dataset.film;
  [...$('#rail').children].forEach((b,i)=>{b.classList.toggle('on',i===S.ch);b.classList.toggle('done',i<S.ch);});
  if(!first){box.classList.remove('swap');void box.offsetWidth;box.classList.add('swap');}
  const h=location.hash.replace('#','').split('/')[0];
  if(h===f.id)history.replaceState(null,'','#'+f.id+(S.ch?'/'+S.ch:''));
}
function compact(){sim.classList.add('compact');}
function chapter(i){
  if(!Number.isInteger(i))return;
  if(!S.film)return;i=clamp(i,0,S.film.chapters.length-1);if(i===S.ch)return;
  compact();const prev=S.ch;S.ch=i;S.chapterTime=0;pause(false);showChapter(false);
  if(S.inst&&S.inst.chapter)S.inst.chapter(i,prev);updateDial();
}
function film(d){const i=ORDER.indexOf(S.film?S.film.id:ORDER[0]);location.hash=ORDER[(i+d+ORDER.length)%ORDER.length];}

function showHome(){stop();sim.classList.add('hidden');sim.classList.remove('on');$('#home').classList.remove('hidden');$('#stars').classList.remove('hidden');document.title='What if…';}
function route(){
  const h=location.hash.replace('#','').split('/');
  if(ORDER.includes(h[0])){if(S.film&&S.film.id===h[0]){if(h[1]!=null)chapter(+h[1]);return;}open(h[0],h[1]!=null?+h[1]:0);}
  else showHome();
}
addEventListener('hashchange',route);

/* ---------- input ---------- */
const P={down:false,x:0,y:0,moved:0};
canvas.addEventListener('pointerdown',e=>{P.down=true;P.x=e.clientX;P.y=e.clientY;P.moved=0;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{
  if(S.inst&&S.inst.hover)S.inst.hover(e.clientX/innerWidth,e.clientY/innerHeight);
  if(!P.down)return;const dx=e.clientX-P.x,dy=e.clientY-P.y;P.x=e.clientX;P.y=e.clientY;P.moved+=Math.abs(dx)+Math.abs(dy);
  if(P.moved>5){canvas.classList.add('drag');compact();}
  if(S.inst&&S.inst.drag)S.inst.drag(dx,dy);
});
const up=e=>{if(!P.down)return;P.down=false;canvas.classList.remove('drag');
  if(P.moved<6&&S.inst&&S.inst.click)S.inst.click(e.clientX/innerWidth,e.clientY/innerHeight);
  if(P.moved<6&&S.inst&&!S.inst.click&&small()&&exit.hidden)chapter(S.ch+1);};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
let wheelLock=0;
sim.addEventListener('wheel',e=>{if(!S.film||e.target.closest('#lab'))return;e.preventDefault();const now=performance.now();if(now<wheelLock||Math.abs(e.deltaY)<18)return;wheelLock=now+900;chapter(S.ch+(e.deltaY>0?1:-1));},{passive:false});
let ty=null;
sim.addEventListener('touchstart',e=>{ty=e.target.closest('#lab')?null:e.touches[0].clientY;},{passive:true});
sim.addEventListener('touchend',e=>{if(ty==null)return;const d=ty-e.changedTouches[0].clientY;ty=null;if(Math.abs(d)>70&&P.moved<70)chapter(S.ch+(d>0?1:-1));},{passive:true});
addEventListener('keyup',e=>{if(S.inst&&S.inst.keyup)S.inst.keyup(e);});
addEventListener('keydown',e=>{
  if(!S.film||e.target.closest('dialog')||e.target.matches('input,select,textarea')||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='Escape'&&!exit.hidden){focusMode(false);return;}
  if(e.key===' '&&e.target.closest('button'))return;
  if(e.key.toLowerCase()==='p'){pause(!paused);if(controls.hidden)toggle.click();return;}
  if(S.inst&&S.inst.key&&S.inst.key(e)===true){e.preventDefault();return;}
  if(e.key==='ArrowDown'||e.key==='PageDown'||e.key===' '){e.preventDefault();chapter(S.ch+1);}
  else if(e.key==='ArrowUp'||e.key==='PageUp'){e.preventDefault();chapter(S.ch-1);}
  else if(e.key==='ArrowRight')film(1);
  else if(e.key==='ArrowLeft')film(-1);
  else if(e.key==='Escape')location.hash='';
});
$('#prevF').onclick=()=>film(-1);$('#nextF').onclick=()=>film(1);
$('#back').onclick=e=>{e.preventDefault();location.hash='';};
$('#fold').onclick=()=>{const c=$('#chap'),m=!c.classList.contains('min');c.classList.toggle('min',m);$('#fold').textContent=m?'Show text':'Hide text';try{localStorage.setItem('wi-min',m?'1':'0');}catch(e){}};
$('#deeper').onclick=()=>{const m=$('#cm');m.hidden=!m.hidden;$('#deeper').textContent=m.hidden?'Go deeper':'Less';};
$('#nextc').onclick=e=>{const f=e.currentTarget.dataset.film;if(f)location.hash=f;else chapter(S.ch+1);};
addEventListener('resize',()=>{applySize();if(S.inst&&S.inst.resize)S.inst.resize(innerWidth,innerHeight);});

/* ---------- the loop ---------- */
let last=performance.now(),ft=16,frames=0;
function loop(now){
  requestAnimationFrame(loop);
  if(!S.inst||document.hidden)return;
  const dt=Math.min(.1,(now-last)/1000);last=now;frames++;
  ft=ft*.95+dt*1000*.05;
  if(!$('#cut')&&S.film.pixel&&frames%40===0){   // keep heavy scenes smooth on slower machines
    const max=Math.max(.9,S.film.pixel);
    if(ft>35&&pixel>.56){pixel=Math.max(.56,pixel*.85);applySize();}
    else if(ft<18&&pixel<max){pixel=Math.min(max,pixel*1.08);applySize();}
  }
  const step=paused||$('#cut') ? 0 : dt*(slow ? .25 : 1);
  S.time+=step;
  S.chapterTime+=step;
  S.ctx.cameraDt=dt;
  S.inst.frame(S.time,step,S.chapterTime);
  if(!controls.hidden&&frames%3===0)updateDial();
}
requestAnimationFrame(loop);

/* ================= the landing ================= */
(function(){
  const qs=['you fell into a black hole?','you were at Chernobyl the night it exploded?','the Sun suddenly vanished?','Earth had rings like Saturn?','you could jump on other worlds?','π = 3?','we were 4D beings?','you could watch light move?'];
  const el=$('#typed');let qi=0,ci=0,del=false,wait=0;
  if(reduce){el.textContent=qs[0];return;}
  setInterval(()=>{if(S.film)return;if(wait>0){wait--;return;}const q=qs[qi];
    if(!del){ci++;el.textContent=q.slice(0,ci);if(ci>=q.length){del=true;wait=38;}}
    else{ci-=2;el.textContent=q.slice(0,Math.max(0,ci));if(ci<=0){del=false;qi=(qi+1)%qs.length;wait=6;}}},55);
})();
(function(){
  const c=$('#stars');const g=c.getContext&&c.getContext('2d');if(!g)return;
  let W=0,H=0,mx=0,my=0;const St=[];let sd=3;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let i=0;i<260;i++)St.push([r(),r(),r()*1.4+.2,r()*6.28,r()*.8+.2]);
  function rs(){W=c.width=innerWidth*Math.min(devicePixelRatio||1,2);H=c.height=innerHeight*Math.min(devicePixelRatio||1,2);}
  rs();addEventListener('resize',rs);
  addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;});
  function draw(tm){requestAnimationFrame(draw);if(S.film)return;g.clearRect(0,0,W,H);
    for(const s of St){const a=.35+.65*Math.abs(Math.sin(tm*.0006*s[4]+s[3]));g.fillStyle='rgba(244,237,228,'+(a*.8)+')';
      const x=((s[0]+mx*s[4]*.03)%1)*W,y=((s[1]+my*s[4]*.03)%1)*H;g.beginPath();g.arc(x,y,s[2]*(W/innerWidth),0,6.283);g.fill();}}
  requestAnimationFrame(draw);
})();
if(!matchMedia('(pointer: coarse)').matches&&!reduce){
  document.querySelectorAll('.card').forEach(card=>{
    card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.transform='perspective(900px) rotateY('+(x*5)+'deg) rotateX('+(-y*5)+'deg)';});
    card.addEventListener('pointerleave',()=>{card.style.transform='';});
  });
}
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>{
  if(!renderer){alert('These need WebGL. Turn on hardware acceleration in your browser settings and reload.');return;}
  location.hash=b.dataset.go;}));
$('#surprise').onclick=()=>{location.hash=ORDER[Math.floor(Math.random()*ORDER.length)];};
applySize();route();
})();
