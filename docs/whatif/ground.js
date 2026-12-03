/* What if: first-person ground. Real-scale procedural terrain for Earth, the Moon, Mars, Mercury,
   Venus, Jupiter's cloud tops and a comet. Physically based sky, PBR surfaces with fine procedural
   detail, scattered rocks with real shadows, wind-blown grass, walking and jumping with each world's gravity. */
(function(){
'use strict';
/* ---------- noise ---------- */
let sd=90210;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const PM=new Uint8Array(512);(()=>{const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=rnd()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]];}for(let i=0;i<512;i++)PM[i]=p[i&255];})();
const fd=t=>t*t*t*(t*(t*6-15)+10),lp=(a,b,t)=>a+t*(b-a);
const gr=(h,x,y,z)=>{h&=15;const u=h<8?x:y,v=h<4?y:(h===12||h===14)?x:z;return((h&1)?-u:u)+((h&2)?-v:v);};
function n3(x,y,z){let X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);x-=X;y-=Y;z-=Z;X&=255;Y&=255;Z&=255;const u=fd(x),v=fd(y),w=fd(z),P=PM;
  const A=P[X]+Y,AA=P[A]+Z,AB=P[A+1]+Z,B=P[X+1]+Y,BA=P[B]+Z,BB=P[B+1]+Z;
  return lp(lp(lp(gr(P[AA],x,y,z),gr(P[BA],x-1,y,z),u),lp(gr(P[AB],x,y-1,z),gr(P[BB],x-1,y-1,z),u),v),lp(lp(gr(P[AA+1],x,y,z-1),gr(P[BA+1],x-1,y,z-1),u),lp(gr(P[AB+1],x,y-1,z-1),gr(P[BB+1],x-1,y-1,z-1),u),v),w);}
const fbm=(x,z,o,s)=>{let a=0,f=1,m=.5;for(let i=0;i<o;i++){a+=m*n3(x*f,s||.37,z*f);f*=2.03;m*=.5;}return a;};
const ridge=(x,z,o)=>{let a=0,f=1,m=.5,w=1;for(let i=0;i<o;i++){let v=1-Math.abs(n3(x*f,1.7,z*f));v*=v*w;w=Math.min(1,v*2);a+=m*v;f*=2.1;m*=.5;}return a;};

/* ---------- worlds ---------- */
const P={
  earth:{sky:'atmo',ray:1.6,turb:6,mie:.004,exp:.42,ground:[[.13,.2,.05],[.22,.28,.09]],rock:[.36,.34,.31],soil:[.28,.22,.15],hills:14,hs:1/380,mount:900,far:2200,
    rocks:120,grass:true,fog:[.62,.72,.85],fogD:.00011,sunI:3.2,hemi:[[.55,.7,1],[.25,.22,.15],.9],bump:.5},
  moon:{sky:'space',earthUp:true,exp:.7,ground:[[.3,.29,.28],[.4,.39,.37]],rock:[.26,.25,.24],soil:[.33,.32,.31],hills:4,hs:1/260,mount:260,far:1600,craters:420,
    rocks:520,fog:[0,0,0],fogD:.00002,sunI:4.2,hemi:[[.12,.13,.16],[.05,.05,.05],.25],bump:1.1},
  mars:{sky:'tint',zen:[.42,.3,.22],hor:[.86,.66,.46],sunGlow:[.6,.72,.9],exp:.62,ground:[[.42,.2,.1],[.58,.33,.18]],rock:[.2,.12,.08],soil:[.5,.27,.14],hills:7,hs:1/300,mount:700,far:1900,dunes:true,
    rocks:420,fog:[.78,.58,.42],fogD:.00022,sunI:2.6,hemi:[[.85,.62,.45],[.35,.2,.12],.7],bump:.9},
  mercury:{sky:'space',bigSun:true,exp:.6,ground:[[.19,.18,.17],[.3,.28,.26]],rock:[.15,.14,.13],soil:[.24,.23,.22],hills:5,hs:1/240,mount:320,far:1500,craters:620,
    rocks:460,fog:[0,0,0],fogD:.00002,sunI:6,hemi:[[.1,.1,.12],[.04,.04,.04],.2],bump:1.2},
  venus:{sky:'tint',zen:[.55,.38,.16],hor:[.95,.62,.25],sunGlow:[1,.8,.45],exp:.55,ground:[[.17,.12,.08],[.28,.19,.11]],rock:[.12,.09,.06],soil:[.22,.15,.09],hills:3,hs:1/200,mount:200,far:900,plates:true,
    rocks:260,fog:[.82,.5,.2],fogD:.0016,sunI:1.2,hemi:[[1,.62,.28],[.35,.2,.08],1.1],bump:.8},
  jupiter:{sky:'tint',zen:[.35,.45,.62],hor:[.9,.8,.62],sunGlow:[1,.95,.8],exp:.6,ground:[[.78,.66,.5],[.9,.84,.72]],rock:[.62,.45,.3],soil:[.8,.7,.55],hills:40,hs:1/600,mount:0,far:3000,clouds:true,
    rocks:0,fog:[.86,.78,.64],fogD:.0005,sunI:1.6,hemi:[[.9,.85,.8],[.6,.45,.3],1],bump:.2},
  comet:{sky:'space',exp:.75,ground:[[.05,.05,.05],[.1,.095,.09]],rock:[.07,.07,.07],soil:[.08,.08,.08],hills:22,hs:1/120,mount:300,far:900,jagged:true,ice:true,
    rocks:300,fog:[0,0,0],fogD:.00001,sunI:5,hemi:[[.08,.08,.1],[.02,.02,.02],.2],bump:1.4}
};
const CR=[];for(let i=0;i<700;i++){const r=Math.pow(rnd(),1.6)*5000,a=rnd()*6.283,s=4+Math.pow(rnd(),5)*260;CR.push([Math.cos(a)*r,Math.sin(a)*r,s]);}
function height(p,x,z){
  const r=Math.hypot(x,z);
  let h=0;
  if(p.clouds){h=fbm(x/700,z/700,4)*p.hills+Math.sin(z/260+fbm(x/900,z/900,2)*3)*8;return h;}
  h=fbm(x*p.hs,z*p.hs,5)*p.hills;
  if(p.jagged)h+=ridge(x/140,z/140,5)*p.hills*1.6;
  if(p.dunes)h+=Math.pow(Math.abs(Math.sin((x*.8+z*.6)/34+fbm(x/220,z/220,2)*2.2)),1.6)*2.4*(.4+.6*fbm(x/500,z/500,2)+.5);
  if(p.plates)h+=Math.round(fbm(x/90,z/90,2)*3)*.5;
  if(p.craters){for(let i=0;i<p.craters&&i<CR.length;i++){const c=CR[i],d=Math.hypot(x-c[0],z-c[1])/c[2];if(d<1.6){
    h+=d<1?(d*d-1)*c[2]*.22:Math.exp(-(d-1)*(d-1)*12)*c[2]*.07;}}}
  h+=ridge(x/2600,z/2600,4)*p.mount*Math.min(1,Math.max(0,(r-p.far)/p.far));
  h*=Math.min(1,r/8+.08);    // a flat spot to stand on
  return h;
}

/* ---------- materials ---------- */
const NOISE=`
float gh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float gn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float gf(vec3 p){float a=0.,m=.5;for(int i=0;i<5;i++){a+=m*gn(p);p*=2.07;m*=.5;}return a;}`;
function surface(p,frost){
  const m=new THREE.MeshStandardMaterial({roughness:.95,metalness:0});
  m.extensions={derivatives:true};
  m.userData.u={uA:{value:new THREE.Color(...p.ground[0])},uB:{value:new THREE.Color(...p.ground[1])},uRock:{value:new THREE.Color(...p.rock)},uSoil:{value:new THREE.Color(...p.soil)},
    uBump:{value:p.bump},uFrost:frost,uIce:{value:p.ice?1:0},uCloud:{value:p.clouds?1:0}};
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,m.userData.u);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;varying vec3 vWn;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;vWn=normalize(mat3(modelMatrix)*objectNormal);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;varying vec3 vWn;uniform vec3 uA,uB,uRock,uSoil;uniform float uBump,uFrost,uIce,uCloud;'+NOISE)
    .replace('#include <map_fragment>',`
      float big=gf(vWp*.012),mid=gf(vWp*.09),fine=gf(vWp*1.3);
      float slope=1.-clamp(vWn.y,0.,1.);
      vec3 c=mix(uA,uB,smoothstep(.3,.7,big*.6+mid*.4));
      c=mix(c,uSoil,smoothstep(.55,.75,mid)*.6);
      c=mix(c,uRock,smoothstep(.18,.45,slope+fine*.12));
      c*=.78+.44*fine;
      if(uCloud>.5){float band=sin(vWp.z*.004+gf(vWp*.002)*6.);c=mix(c,vec3(.72,.5,.32),smoothstep(.2,.9,band)*.45);}
      if(uIce>.5)c=mix(c,vec3(.78,.82,.86),smoothstep(.62,.7,gf(vWp*.05))*.8);
      c=mix(c,vec3(.86,.9,.95),uFrost*smoothstep(.25,.65,fine+.35*vWn.y));
      diffuseColor.rgb=c;`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {float hh=gf(vWp*1.6)*.6+gf(vWp*7.)*.25+gf(vWp*.25)*1.2;
       vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);float dhx=dFdx(hh),dhy=dFdy(hh);
       vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float det=dot(dpx,r1);vec3 g=sign(det)*(dhx*r1+dhy*r2);
       normal=normalize(abs(det)*normal-g*uBump*.6);}`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.98,.55,uFrost*.8+uIce*smoothstep(.62,.7,gf(vWp*.05))*.6);');
  };
  return m;
}
function rockGeo(seed){sd=seed;const g=new THREE.IcosahedronGeometry(1,3),a=g.attributes.position,v=new THREE.Vector3(),o=rnd()*10;
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);const k=1+n3(v.x*1.6+o,v.y*1.6,v.z*1.6)*.35+n3(v.x*5+o,v.y*5,v.z*5)*.08;v.multiplyScalar(k);v.y*=.62;a.setXYZ(i,v.x,v.y,v.z);}
  g.computeVertexNormals();return g;}

/* ---------- skies ---------- */
const DOME_VS='varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}';
const SPACE_FS=`varying vec3 vD;uniform sampler2D uSky;uniform float uHas,uK;
 float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 void main(){vec3 d=normalize(vD);vec3 c;
  if(uHas>.5){float u=atan(d.z,d.x)/6.2831853+.5,v=asin(clamp(d.y,-1.,1.))/3.14159265+.5;c=texture2D(uSky,vec2(u,v)).rgb;c*=c*1.4;}
  else{vec3 p=d*500.,id=floor(p);float r=h(id);c=r>.993?vec3(1.)*pow(max(0.,1.-length(fract(p)-.5)*2.4),3.)*3.:vec3(0.);c+=vec3(.05,.045,.06)*exp(-pow(dot(d,normalize(vec3(.3,.8,.5)))*3.,2.));}
  gl_FragColor=vec4(c*uK,1.);}`;
const TINT_FS=`varying vec3 vD;uniform vec3 uZen,uHor,uGlow,uSun;uniform float uK;
 void main(){vec3 d=normalize(vD);float h=max(d.y,0.),s=max(dot(d,normalize(uSun)),0.);
  vec3 c=mix(uHor,uZen,pow(h,.5));c+=uGlow*pow(s,12.)*.6+vec3(1.,.95,.85)*pow(s,900.)*6.;if(d.y<0.)c=uHor*.8;
  gl_FragColor=vec4(c*uK,1.);}`;

function make(renderer,opt){
  opt=opt||{};
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(66,innerWidth/innerHeight,.05,40000);
  const frost={value:0};
  const sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  const sc=sun.shadow.camera;sc.left=sc.bottom=-45;sc.right=sc.top=45;sc.near=1;sc.far=400;sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;
  scene.add(sun,sun.target);
  const hemi=new THREE.HemisphereLight(0xffffff,0x444444,.6);scene.add(hemi);
  const G={scene,cam,frost,sunDir:new THREE.Vector3(.4,.5,-.75).normalize(),pos:new THREE.Vector3(),yaw:0,pitch:.02,vy:0,air:0,y:0,keys:{},eye:1.7,g:9.81,night:0,p:null,walk:true};
  let terrain=null,rocks=null,grass=null,sky=null,skyU=null,deco=[];
  const skyA={value:1};
  function clear(){[terrain,rocks,grass,sky,...deco].forEach(o=>{if(o){scene.remove(o);o.traverse(q=>{if(q.geometry)q.geometry.dispose();if(q.material&&q.material.dispose)q.material.dispose();});}});deco=[];}
  G.set=function(name){
    clear();const p=P[name];G.p=p;G.name=name;
    // terrain: concentric rings, dense where you stand, sparse at the horizon
    const RINGS=small()?110:170,SEG=small()?150:230,pos=[],idx=[];
    pos.push(0,height(p,0,0),0);
    for(let i=1;i<=RINGS;i++){const r=.6*Math.pow(1.058,i)-.6+i*.2;for(let j=0;j<SEG;j++){const a=j/SEG*6.2832+(i%2)*.5/SEG*6.2832,x=Math.cos(a)*r,z=Math.sin(a)*r;pos.push(x,height(p,x,z),z);}}
    for(let j=0;j<SEG;j++)idx.push(0,1+(j+1)%SEG,1+j);
    for(let i=1;i<RINGS;i++){const a0=1+(i-1)*SEG,b0=1+i*SEG;for(let j=0;j<SEG;j++){const a=a0+j,a1=a0+(j+1)%SEG,b=b0+j,b1=b0+(j+1)%SEG;idx.push(a,a1,b,a1,b1,b);}}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    terrain=new THREE.Mesh(geo,surface(p,frost));terrain.receiveShadow=true;scene.add(terrain);
    // rocks and boulders, with real shadows
    if(p.rocks){const geos=[rockGeo(11),rockGeo(23),rockGeo(37)],mat=surface(p,frost);mat.userData.u.uA.value.copy(new THREE.Color(...p.rock));mat.userData.u.uB.value.copy(new THREE.Color(...p.rock).multiplyScalar(1.4));
      rocks=new THREE.Group();const n=small()?p.rocks*.5:p.rocks,m4=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(),v=new THREE.Vector3();
      geos.forEach((gg,k)=>{const im=new THREE.InstancedMesh(gg,mat,Math.ceil(n/3));im.castShadow=im.receiveShadow=true;let c=0;
        for(let i=0;i<im.count;i++){const r=3+Math.pow(rnd(),1.7)*(p.jagged?500:340),a=rnd()*6.283,x=Math.cos(a)*r,z=Math.sin(a)*r,sz=(.08+Math.pow(rnd(),4)*(p.jagged?6:1.8))*(r<12?.5:1);
          q.setFromEuler(new THREE.Euler(rnd()*.5,rnd()*6.3,rnd()*.5));s.set(sz*(1+rnd()*.6),sz,sz*(1+rnd()*.6));v.set(x,height(p,x,z)-sz*.18,z);m4.compose(v,q,s);im.setMatrixAt(c++,m4);}
        rocks.add(im);});scene.add(rocks);}
    // grass that bends in the wind
    if(p.grass){const N=small()?14000:42000,bg=new THREE.BufferGeometry();
      bg.setAttribute('position',new THREE.Float32BufferAttribute([-.025,0,0,.025,0,0,-.016,.33,0,.016,.33,0,0,.62,0],3));bg.setIndex([0,1,2,1,3,2,2,3,4]);
      const off=new Float32Array(N*4);for(let i=0;i<N;i++){const r=Math.sqrt(rnd())*34,a=rnd()*6.283,x=Math.cos(a)*r,z=Math.sin(a)*r;off.set([x,height(p,x,z),z,rnd()],i*4);}
      const ig=new THREE.InstancedBufferGeometry().copy(bg);ig.instanceCount=N;ig.setAttribute('aOff',new THREE.InstancedBufferAttribute(off,4));
      const gm=new THREE.ShaderMaterial({uniforms:{uT:{value:0},uSun:{value:G.sunDir},uL:{value:1},uFrost:frost,uFog:{value:new THREE.Color(...p.fog)},uFD:{value:p.fogD},uAmb:{value:1}},side:THREE.DoubleSide,
        vertexShader:`attribute vec4 aOff;uniform float uT;varying float vH,vR;varying vec3 vW;
          void main(){vec3 p=position;float r=aOff.w;float ang=r*6.283;mat2 R=mat2(cos(ang),-sin(ang),sin(ang),cos(ang));p.xz=R*p.xz;p*=.55+r*.9;
            float w=sin(uT*1.6+aOff.x*.25+aOff.z*.18)*.5+sin(uT*3.1+aOff.x)*.15;p.x+=w*p.y*p.y*.45;p.z+=w*p.y*p.y*.2;
            vH=position.y/.62;vR=r;vec3 wp=p+aOff.xyz;vW=wp;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
        fragmentShader:`uniform vec3 uSun,uFog;uniform float uL,uFrost,uFD,uAmb;varying float vH,vR;varying vec3 vW;
          void main(){vec3 c=mix(vec3(.05,.11,.02),mix(vec3(.25,.38,.09),vec3(.42,.46,.16),vR),vH);c=mix(c,vec3(.8,.85,.9),uFrost*vH);
            vec3 col=c*(.25*uAmb+uL*(.55+.45*vH)*max(uSun.y,0.)*1.6);float d=length(vW-cameraPosition);col=mix(col,uFog*uAmb,1.-exp(-d*d*uFD*uFD*.4));
            gl_FragColor=vec4(col,1.);
            #include <tonemapping_fragment>
            #include <encodings_fragment>
          }`});
      gm.toneMapped=true;grass=new THREE.Mesh(ig,gm);grass.frustumCulled=false;scene.add(grass);}
    // sky
    if(p.sky==='atmo'){sky=new THREE.Sky();sky.scale.setScalar(15000);const u=sky.material.uniforms;u.turbidity.value=p.turb;u.rayleigh.value=p.ray;u.mieCoefficient.value=p.mie;u.mieDirectionalG.value=.82;
      sky.material.transparent=true;sky.material.uniforms.uSkyA=skyA;sky.material.onBeforeCompile=sh=>{sh.uniforms.uSkyA=skyA;sh.fragmentShader=sh.fragmentShader.replace('uniform vec3 up;','uniform vec3 up;uniform float uSkyA;').replace('gl_FragColor = vec4( retColor, 1.0 );','gl_FragColor = vec4( retColor, uSkyA );');};
      skyU=u;scene.add(sky);
      const st=space(true);st.renderOrder=-20;deco.push(st);scene.add(st);sky.renderOrder=-1;}
    else if(p.sky==='space'){sky=space(false);scene.add(sky);}
    else{skyU={uZen:{value:new THREE.Color(...p.zen)},uHor:{value:new THREE.Color(...p.hor)},uGlow:{value:new THREE.Color(...p.sunGlow)},uSun:{value:G.sunDir},uK:{value:1}};
      sky=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),new THREE.ShaderMaterial({uniforms:skyU,vertexShader:DOME_VS,fragmentShader:TINT_FS,side:THREE.BackSide,depthWrite:false,depthTest:false}));sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);}
    // a sun you can look at (glare) where there is no air to draw one
    if(p.sky!=='atmo'){const sp=new THREE.Sprite(WI.addBlend(new THREE.SpriteMaterial({map:WI.glowTex([[0,'rgba(255,255,255,1)'],[.05,'rgba(255,252,240,1)'],[.1,'rgba(255,230,190,.5)'],[.3,'rgba(255,200,140,.1)'],[1,'rgba(0,0,0,0)']]),fog:false})));
      sp.userData.sun=true;sp.scale.setScalar(p.bigSun?5200:2400);deco.push(sp);scene.add(sp);}
    // Earth hanging in the Moon's sky
    if(p.earthUp){const e=new THREE.Mesh(new THREE.SphereGeometry(1,64,48),new THREE.MeshStandardMaterial({color:0x6f8fb8,roughness:.8}));
      WI.tex('earthDay',2048).then(t=>{if(t){e.material.map=t;e.material.color.set(0xffffff);e.material.needsUpdate=true;}});
      e.scale.setScalar(380);e.position.set(-3000,5200,-14000);e.userData.earth=true;deco.push(e);scene.add(e);}
    scene.fog=new THREE.FogExp2(new THREE.Color(...p.fog),p.fogD);
    hemi.color.setRGB(...p.hemi[0]);hemi.groundColor.setRGB(...p.hemi[1]);hemi.intensity=p.hemi[2];
    G.pos.set(0,0,0);G.vy=0;G.air=0;G.y=0;
  };
  function space(under){const u={uSky:{value:null},uHas:{value:0},uK:{value:1}};G.starU=u;
    WI.tex('milkyway').then(t=>{if(t){t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;u.uSky.value=t;u.uHas.value=1;}});
    const m=new THREE.Mesh(new THREE.SphereGeometry(1,64,32),new THREE.ShaderMaterial({uniforms:u,vertexShader:DOME_VS,fragmentShader:SPACE_FS,side:THREE.BackSide,depthWrite:false}));m.frustumCulled=false;m.renderOrder=-10;m.material.depthTest=false;m.rotation.set(1.1,.3,.4);return m;}
  G.look=(dx,dy)=>{G.yaw-=dx*.0032;G.pitch=WI.clamp(G.pitch-dy*.0028,-1.2,1.35);};
  G.jump=v=>{if(G.air<=0){G.vy=v;G.air=1e-4;}};
  G.groundAt=(x,z)=>height(G.p,x,z);
  G.frame=function(t,dt,exposure){
    const p=G.p;
    // walk
    const k=G.keys,sp=(k.ShiftLeft||k.ShiftRight?9:3.4)*dt*(G.air>0?.6:1);
    const fx=-Math.sin(G.yaw),fz=-Math.cos(G.yaw);
    let mx=0,mz=0;if(k.KeyW){mx+=fx;mz+=fz;}if(k.KeyS){mx-=fx;mz-=fz;}if(k.KeyA){mx+=fz;mz-=fx;}if(k.KeyD){mx-=fz;mz+=fx;}
    if(G.walk&&(mx||mz)){const l=Math.hypot(mx,mz);G.pos.x+=mx/l*sp;G.pos.z+=mz/l*sp;const r=Math.hypot(G.pos.x,G.pos.z);if(r>900){G.pos.x*=900/r;G.pos.z*=900/r;}}
    // gravity (escape speed on a comet: you just keep going)
    const gh=height(p,G.pos.x,G.pos.z);
    if(G.air>0){G.air+=dt;G.y+=G.vy*dt;G.vy-=G.g*dt;if(G.y<=0&&G.g>.01){G.y=0;G.vy=0;G.air=0;}}
    cam.position.set(G.pos.x,gh+G.eye+G.y,G.pos.z);
    cam.rotation.set(G.pitch,G.yaw,0,'YXZ');
    cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
    // sun, light, sky
    const sd=G.sunDir;sun.position.copy(cam.position).addScaledVector(sd,200);sun.target.position.copy(cam.position);
    const day=1-G.night;sun.intensity=p.sunI*day*Math.max(0,Math.min(1,sd.y*4+.3));
    hemi.intensity=p.hemi[2]*(.06+.94*day);
    if(skyU&&skyU.sunPosition){skyU.sunPosition.value.copy(sd);skyA.value=day;}
    if(skyU&&skyU.uK)skyU.uK.value=.04+.96*day;
    if(G.starU)G.starU.uK.value=p.sky==='atmo'?G.night:1;
    if(sky)sky.position.copy(cam.position);deco.forEach(o=>{if(o.userData.sun){o.position.copy(cam.position).addScaledVector(sd,20000);o.material.opacity=day;}else if(!o.userData.earth)o.position.copy(cam.position);});
    if(sky&&!sky.isSky){sky.scale.setScalar(1);}
    scene.fog.color.setRGB(p.fog[0]*day+.01,p.fog[1]*day+.012,p.fog[2]*day+.02);
    if(grass){const u=grass.material.uniforms;u.uT.value=t;u.uL.value=day;u.uAmb.value=.08+.92*day;u.uFog.value.copy(scene.fog.color);}
    G.render(exposure);
  };
  G.render=function(exposure,parts){   // parts: 'sky' or 'land' to draw only one layer (for compositing rings in between)
    const land=[terrain,rocks,grass],skies=[sky,...deco];
    if(parts==='sky')land.forEach(o=>o&&(o.visible=false));
    if(parts==='land')skies.forEach(o=>o&&(o.visible=false));
    renderer.shadowMap.enabled=true;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=exposure||G.p.exp;
    renderer.render(scene,cam);
    renderer.toneMapping=THREE.NoToneMapping;renderer.toneMappingExposure=1;
    land.forEach(o=>o&&(o.visible=true));skies.forEach(o=>o&&(o.visible=true));
  };
  G.dispose=()=>{clear();scene.remove(sun,hemi);};
  const small=()=>innerWidth<760;
  return G;
}
WI.ground=make;
})();
