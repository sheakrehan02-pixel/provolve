/* What if you could watch light move?  A flash of light sweeping over real 3D scans, timed exactly, then the Earth and the Moon. */
(function(){
const C=299792458;                                    // metres a second
const V3=THREE.Vector3;
const big=n=>n>=1e9?(n/1e9).toFixed(1)+' billion ×':n>=1e6?(n/1e6).toFixed(1)+' million ×':n>=1000?Math.round(n/100)*100/1000+' thousand ×':Math.round(n)+' ×';
const dist=m=>m<1?Math.round(m*100)+' cm':m<1000?(m<10?m.toFixed(1):Math.round(m))+' m':Math.round(m/1000).toLocaleString('en-US')+' km';
const time=s=>s<1e-6?(s*1e9).toFixed(s<1e-8?1:0)+' billionths of a second':s<1e-3?(s*1e6).toFixed(s<1e-5?1:0)+' millionths of a second':s.toFixed(2)+' s';

/* the scans: [u32 vertices, u32 triangles] then x,y,z and how open to the sky each point is (int16), then triangles */
const get=n=>fetch('whatif/scans/'+n).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();});
function mesh(buf,skin){
  const [nv,nt]=new Uint32Array(buf,0,2),q=new Int16Array(buf,8,nv*4),g=new THREE.BufferGeometry(),p=new Float32Array(nv*3),c=new Float32Array(nv*3);
  for(let i=0;i<nv;i++){for(let k=0;k<3;k++){p[i*3+k]=q[i*4+k]/32767;c[i*3+k]=.25+.75*q[i*4+3]/32767;}}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));
  let at=8+nv*8;g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf,at,nt*3),1));at+=nt*12;
  if(skin){const n=new Int16Array(buf,at,nv*4),N=new Float32Array(nv*3);for(let i=0;i<nv;i++)for(let k=0;k<3;k++)N[i*3+k]=n[i*4+k]/32767;
    g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(buf,at+nv*8,nv*2),2,true));}
  else g.computeVertexNormals();
  return g;
}
function terrain(buf){
  const [nx,ny]=new Uint32Array(buf,0,2),[top,asp]=new Float32Array(buf,8,2),h=new Uint16Array(buf,16,nx*ny),ao=new Uint8Array(buf,16+nx*ny*2,nx*ny);
  const g=new THREE.PlaneGeometry(2,2*asp,nx-1,ny-1),p=g.attributes.position,c=new Float32Array(nx*ny*3);g.rotateX(-Math.PI/2);
  for(let i=0;i<nx*ny;i++){p.setY(i,h[i]/65535*top-.09);const k=(.35+.65*ao[i]/255)*(.92+.16*((i*7919%97)/97));c[i*3]=k;c[i*3+1]=k*.985;c[i*3+2]=k*.96;}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();return g;
}

/* Any ordinary material, except that the lamp's light arrives late: distance from the lamp to here,
   plus (when we show what an eye sees) the way back from here to the camera. */
const U={uGone:{value:-9},uEye:{value:1},uBack:{value:0},uPow:{value:1}};
function late(m){
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U);
    const call='getPointDirectLightIrradiance( pointLight, geometry, directLight );';
    const chunk=THREE.ShaderChunk.lights_fragment_begin;
    s.fragmentShader='uniform float uGone,uEye,uBack,uPow;\n'+s.fragmentShader.replace('#include <lights_fragment_begin>',chunk.replace(call,call+`
      { float far=length(pointLight.position-geometry.position), x=uGone-far-uEye*(length(geometry.position)-uBack);
        float front=smoothstep(0.,.035,x)*exp(-x*5.), after=smoothstep(0.,.5,x)*exp(-x*.75);
        directLight.color*=uPow*(front*vec3(1.,.97,.92)*7.+after*vec3(.7,.8,1.)*.62)/(.22+far*far); }`));
  };
  return m;
}

const PLACES=[
  {m:.24,  slow:1.35e9,lamp:[-1.05,.42,.95], cam:[-.3,.12,4.15],max:5.2,aim:[0,.02,0]},     // statue: 48 cm tall
  {m:.24,  slow:1.35e9,lamp:[.55,.45,-1.15],cam:[-.75,.1,4.1],max:5.2,aim:[0,.02,0]},
  {m:267.5,slow:1.2e6, lamp:[-1.25,.5,.85],cam:[.3,.5,3.7],max:4.6,aim:[0,0,0]},      // Itokawa: 535 m long
  {m:97400,slow:3400,  lamp:[-.62,.34,.1],  cam:[.25,.62,2.0],max:4.4,aim:[0,-.04,0]}    // Copernicus: the map is 195 km wide
];
WI.register({
  id:'light',q:'What if you could watch light move?',t1:'If you could watch',t2:'light move',pixel:1,
  views:['What your eye sees','Where the light really is'],defaultView:0,
  hint:'Tap anything to set off a flash there · drag to look around',
  credit:'Nefertiti: Fraunhofer IGD, CultLab3D (CC BY-NC) · Itokawa, Copernicus: NASA, heights × 1.5 · Earth: Solar System Scope · sky: ESO / S. Brunier (CC BY 4.0)',
  chapters:[
    {h:'A billionth of a second',p:'This is a 3D scan of a queen’s statue, about half a metre tall. A flash goes off next to her, and time is slowed down more than a billion times. Now you can watch the light cross her face.',
     more:'Real cameras can do this. In 2011 a team at MIT filmed a pulse of light crossing a plastic bottle, at about a trillion frames a second.'},
    {h:'Your eye is late',p:'You can’t see light fly past. You only see where it lands, and then it still has to travel back to you. Use the two buttons to compare what your eye sees with where the light really is.',
     more:'This flash is behind her. The light hits the wall next to it almost at once, but news of that has to cross the whole room before you know. Everything you see is a little bit old, and far things are older than near things.'},
    {h:'An asteroid',p:'Itokawa, as measured by a Japanese spacecraft that went there in 2005. It is 535 metres long, and light gets from end to end in under 2 millionths of a second.',
     more:'The spacecraft, Hayabusa, touched down and carried grains of the asteroid home in 2010. This shape comes from its survey. Tap the smooth neck in the middle and watch the light climb both halves.'},
    {h:'A crater on the Moon',p:'Copernicus, almost 100 km from rim to rim. Driving across it would take an hour. Light does it in a third of a thousandth of a second.',
     more:'There is no air on the Moon, so nothing glows between the lamp and the ground, and the shadows are completely black until light bounces into them.'},
    {h:'Around the Earth',p:'If light could bend around the planet, it would go around the world seven and a half times every second. This is ten times slower than that.',
     more:'Internet cables are glass, and light in glass is about a third slower. Even so, a message can cross from New York to Sydney in under a tenth of a second.'},
    {h:'To the Moon, at real speed',p:'This one is not slowed down. The Earth, the Moon and the gap between them are drawn to scale, and this is how fast light really goes. One way takes 1.3 seconds.',
     more:'Apollo astronauts left mirrors on the Moon. Scientists still bounce lasers off them and time the round trip, and that is how we know the Moon drifts away from us by about 4 cm every year.'}
  ],
  start(ctx){
    const R=ctx.renderer,K=WI.space({fov:32}),E=K.EU,phone=()=>innerWidth<760;
    R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
    const cam=new THREE.PerspectiveCamera(32,innerWidth/innerHeight,.02,60),scene=new THREE.Scene();
    const lamp=new THREE.PointLight(0xffffff,1);lamp.castShadow=true;lamp.shadow.mapSize.set(phone()?512:1024,phone()?512:1024);lamp.shadow.camera.near=.02;lamp.shadow.camera.far=9;lamp.shadow.bias=-.004;lamp.shadow.normalBias=.004;lamp.shadow.radius=2;scene.add(lamp);
    const hemi=new THREE.HemisphereLight(0x8fa6d8,0x2a2220,.13);scene.add(hemi);
    const glow=new THREE.Sprite(WI.addBlend(new THREE.SpriteMaterial({map:WI.glowTex([[0,'rgba(255,255,255,1)'],[.08,'rgba(255,248,230,.95)'],[.2,'rgba(255,214,150,.35)'],[1,'rgba(0,0,0,0)']])})));scene.add(glow);
    const sets=[new THREE.Group(),new THREE.Group(),new THREE.Group()];sets.forEach(g=>{g.visible=false;scene.add(g);});
    const solid=(g,m)=>{m.shadowSide=THREE.DoubleSide;const o=new THREE.Mesh(g,late(m));o.castShadow=o.receiveShadow=true;return o;};
    // stars behind the asteroid and the crater
    const sp=new Float32Array(2400);for(let i=0;i<800;i++){const v=new V3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();v.multiplyScalar(40);sp.set([v.x,v.y,v.z],i*3);}
    const stars=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(sp,3)),new THREE.PointsMaterial({color:0xcfd8ff,size:1.6,sizeAttenuation:false,transparent:true,opacity:.9}));scene.add(stars);
    let alive=true,loaded=[0,0,0];
    const load=(name,k,make)=>get(name).then(b=>{if(!alive)return;make(b,sets[k]);loaded[k]=1;R.shadowMap.needsUpdate=true;if(k===need(ch))ctx.ready();}).catch(()=>{if(alive)ctx.ready();});
    const need=c=>c<2?0:c-1;
    const T=new THREE.TextureLoader(),pic=(n,s)=>{const t=T.load('whatif/scans/'+n);if(s)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t;};
    load('nefertiti.bin',0,(b,g)=>{
      const st=solid(mesh(b,true),new THREE.MeshStandardMaterial({map:pic('nefertiti-skin.jpg',1),normalMap:pic('nefertiti-normal.jpg'),vertexColors:true,roughness:.72}));g.add(st);
      const wall=(w,h)=>new THREE.MeshStandardMaterial({color:0x8d8378,roughness:.95});
      const floor=solid(new THREE.PlaneGeometry(14,10),wall());floor.rotation.x=-Math.PI/2;floor.position.y=-1;g.add(floor);
      const back=solid(new THREE.PlaneGeometry(14,8),wall());back.position.set(0,2,-1.55);g.add(back);});
    load('itokawa.bin',1,(b,g)=>{const a=solid(mesh(b),new THREE.MeshStandardMaterial({color:0x8a8178,vertexColors:true,roughness:1}));g.add(a);});
    load('copernicus.bin',2,(b,g)=>{const a=solid(terrain(b),new THREE.MeshStandardMaterial({color:0x9a9896,vertexColors:true,roughness:1}));g.add(a);});

    /* Earth and Moon */
    const sun=new V3(1,.25,.7).normalize();
    const pulse=glow.clone();pulse.material=glow.material.clone();K.scene.add(pulse);
    const moon=new THREE.Mesh(new THREE.SphereGeometry(.2727,48,32),new THREE.MeshStandardMaterial({color:0xaaaaaa,roughness:1}));K.scene.add(moon);
    const ml=new THREE.DirectionalLight(0xffffff,2);ml.position.copy(sun);K.scene.add(ml);
    WI.tex('moon',2048).then(t=>{if(t&&alive){moon.material.map=t;moon.material.color.set(0xffffff);moon.material.needsUpdate=true;}});
    const trailG=new THREE.BufferGeometry(),TN=160,tp=new Float32Array(TN*3),tc=new Float32Array(TN*3);trailG.setAttribute('position',new THREE.BufferAttribute(tp,3));trailG.setAttribute('color',new THREE.BufferAttribute(tc,3));
    const trail=new THREE.Line(trailG,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));trail.frustumCulled=false;K.scene.add(trail);
    let spaceLoaded=false;const needSpace=()=>{if(spaceLoaded)return;spaceLoaded=true;K.load().then(()=>{if(alive&&ch>3)ctx.ready();});};
    const link=document.createElement('a');link.href='/light-at-30-mph/';link.textContent='Now slow light down to 30 miles an hour →';
    link.style.cssText='position:absolute;right:clamp(18px,3vw,40px);'+(phone()?'top:27vh;':'bottom:clamp(84px,13vh,120px);')+'pointer-events:auto;color:#f4ede4;font:400 italic clamp(19px,2vw,28px)/1.15 "Instrument Serif",Georgia,serif;text-decoration:none;border-bottom:1px solid #ffb36b;padding-bottom:4px;max-width:min(300px,42vw);text-align:right;transition:opacity .8s;opacity:0';link.hidden=true;ctx.fx.appendChild(link);

    let ch=0,gone=-.35,hold=0,yaw=0,pit=0,vy=0,vp=0,eye=1,L=new V3(),P=PLACES[0],hop=0;
    const ray=new THREE.Raycaster();
    function flash(at){if(at)L.copy(at);lamp.position.copy(L);glow.position.copy(L);gone=at?0:-.35;R.shadowMap.needsUpdate=true;}
    function aim(){
      const sm=phone(),k=sm?(ch===2?2.1:1.55):1,o=new V3().fromArray(P.cam),r=o.length()*k,a=Math.atan2(o.x,o.z)+yaw,b=WI.clamp(Math.asin(o.y/o.length())+pit,ch===3?.12:-.25,1.3),t=new V3().fromArray(P.aim);
      cam.position.set(t.x+r*Math.sin(a)*Math.cos(b),t.y+r*Math.sin(b),t.z+r*Math.cos(a)*Math.cos(b));cam.aspect=innerWidth/innerHeight;cam.lookAt(t);
      if(sm)cam.setViewOffset(innerWidth,innerHeight,0,-innerHeight*.02,innerWidth,innerHeight);else cam.setViewOffset(innerWidth,innerHeight,-innerWidth*(ch===3?.1:.17),0,innerWidth,innerHeight);
      cam.updateProjectionMatrix();cam.updateMatrixWorld();U.uBack.value=cam.position.distanceTo(t);
    }
    const path=(s,out)=>{   // where the pulse is, s in Earth radii
      if(ch===4)return out.set(1.04*Math.sin(s),0,1.04*Math.cos(s)).applyAxisAngle(new V3(0,0,1),.42).applyAxisAngle(new V3(1,0,0),.22);
      const D=MOON-1.27,q=((s%(2*D))+2*D)%(2*D);return out.set(-MOON/2+1+(q<D?q:2*D-q),0,0);};
    const MOON=60.3,RE=6371000,p0=new V3();let sp0=0;
    return{
      experiment:{name:'Time',value:()=>ch<4?WI.clamp(gone/P.max,0,1):ch===4?(sp0/(2*Math.PI))%1:(sp0%(2*(MOON-1.27)))/(2*(MOON-1.27)),
        format:x=>ch<4?dist(Math.max(0,gone)*P.m)+' of light':ch===4?Math.round(x*40075).toLocaleString('en-US')+' km':(x<.5?'going':'coming back'),
        set:x=>{if(ch<4){gone=x*P.max;hold=2.5;}else{sp0=x*(ch===4?2*Math.PI:2*(MOON-1.27));hold=1.2;}}},
      chapter(i,prev){ch=i;yaw=pit=vy=vp=0;hold=0;sp0=0;const sp=i>3;link.hidden=i!==5;requestAnimationFrame(()=>link.style.opacity=i===5?1:0);
        document.getElementById('views').hidden=sp;document.getElementById('hint').textContent=sp?'Drag to look around':this.hint;
        if(sp)needSpace();else{P=PLACES[i];sets.forEach((g,k)=>g.visible=k===need(i));stars.visible=i>1;hemi.intensity=i<2?.34:i===2?.2:.09;L.fromArray(P.lamp);flash();if(loaded[need(i)])ctx.ready();}
        moon.visible=trail.visible=true;},
      hint:'Tap anything to set off a flash there · drag to look around',
      view(i){eye=i?0:1;if(ch<4&&gone>P.max*.6)gone=-.2;},
      drag(dx,dy){vy-=dx*.004;vp+=dy*.003;},
      click(x,y){
        if(ch>3)return;aim();
        ray.setFromCamera({x:x*2-1,y:1-y*2},cam);const h=ray.intersectObjects(sets[need(ch)].children)[0];
        if(h){const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);flash(h.point.clone().addScaledVector(n,ch===3?.1:.26));}
        else flash(ray.ray.at(cam.position.length(),new V3()));},
      resize:aim,
      frame(t,dt){
        const m=WI.motion(ctx.cameraDt,.9);yaw+=vy*m.travel;pit+=vp*m.travel;vy*=m.decay;vp*=m.decay;pit=WI.clamp(pit,-.5,1);
        if(ch<4){
          yaw+=ctx.cameraDt*.018*Math.cos(t*.12);aim();U.uEye.value+=(eye-U.uEye.value)*(1-Math.exp(-ctx.cameraDt*5));
          const rate=C/P.m/P.slow;                       // scene units a second, after slowing down
          if(hold>0)hold-=ctx.cameraDt;else gone+=dt*rate;
          if(gone>P.max+rate*.7)gone=-.35;
          U.uGone.value=gone;U.uPow.value=ch===3?1.1:ch===2?2.6:3.1;
          const see=gone-U.uEye.value*(cam.position.distanceTo(L)-U.uBack.value),g=see<0?0:Math.exp(-see*4.5);glow.scale.setScalar((ch===3?.35:.6)*(.25+g));glow.material.opacity=Math.min(1,g*1.3+.05);
          R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.15;R.render(scene,cam);
          ctx.reads([['Slowed down',big(P.slow)],['Since the flash',time(Math.max(0,gone)*P.m/C)],['Light has gone',dist(Math.max(0,gone)*P.m)]]);
        }else{
          R.toneMapping=THREE.NoToneMapping;R.toneMappingExposure=1;
          const slow=ch===4?10:1;if(hold>0)hold-=ctx.cameraDt;else sp0+=dt*C/RE/slow;
          const sm=phone();
          if(ch===4){K.earth.visible=K.atmo.visible=true;K.tilt.position.set(0,0,0);moon.position.set(-9,3,-26);K.cam.fov=sm?48:32;K.earth.rotation.y=-1.2;
            const a=.35+yaw,b=.18+pit,r=sm?5.6:4.6,off=sm?0:-.75;K.cam.position.set(r*Math.sin(a)*Math.cos(b),r*Math.sin(b),r*Math.cos(a)*Math.cos(b));K.cam.lookAt(0,0,0);K.cam.translateX(off);}
          else{K.tilt.position.set(-MOON/2,0,0);moon.position.set(MOON/2,0,0);const w=sm?1.12:1.22,f=30;K.cam.fov=f;const r=MOON/2*w/Math.tan(f*Math.PI/360)/Math.max(.3,innerWidth/innerHeight),a=yaw,b=WI.clamp(.12+pit,-1.2,1.2);
            K.cam.position.set(r*Math.sin(a)*Math.cos(b),r*Math.sin(b),r*Math.cos(a)*Math.cos(b));K.cam.lookAt(0,sm?0:-1,0);}
          K.setSun(sun,1);K.sun.visible=ch===4;
          path(sp0,p0);const w=K.cam.position.distanceTo(p0);pulse.position.copy(p0);pulse.scale.setScalar(ch===4?.42:w*.045);pulse.material.opacity=1;
          const len=ch===4?1.5:11,q=new V3();for(let i=0;i<TN;i++){const s=Math.max(ch===5?0:-9,sp0-len*i/TN);path(s,q);tp.set([q.x,q.y,q.z],i*3);const k=Math.pow(1-i/TN,1.6);tc.set([k,k*.82,k*.5],i*3);}
          trailG.attributes.position.needsUpdate=trailG.attributes.color.needsUpdate=true;
          K.frame(t);
          if(ch===4)ctx.reads([['Slowed down','10 ×'],['Laps',(sp0/(2*Math.PI)).toFixed(1)],['Real time',(sp0*RE/C).toFixed(2)+' s']]);
          else{const D=2*(MOON-1.27);ctx.reads([['Slowed down','not at all'],['Since it left',((sp0%D)*RE/C).toFixed(1)+' s'],['Distance to go',(sp0%D<D/2?Math.round((D/2-sp0%D)*6371/1000)*1000:Math.round((D-sp0%D)*6371/1000)*1000).toLocaleString('en-US')+' km']]);}
        }
      },
      stop(){alive=false;R.shadowMap.enabled=false;R.shadowMap.autoUpdate=true;R.toneMapping=THREE.NoToneMapping;R.toneMappingExposure=1;K.dispose();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();if(o.material.normalMap)o.material.normalMap.dispose();o.material.dispose();}});if(lamp.shadow.map)lamp.shadow.map.dispose();}
    };
  }
});
})();
