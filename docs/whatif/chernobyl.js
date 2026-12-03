/* What if you were at Chernobyl the night it exploded?  Pripyat and the plant, built and lit live. */
(function(){
const CITY_VS=`
varying vec3 vW,vN,vL,vS;varying float vSeed;
void main(){
 mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vW=w.xyz;
 vN=normalize(mat3(m)*normal);
 vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vL=position*vS;vSeed=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);
 gl_Position=projectionMatrix*viewMatrix*w;}`;
const CITY_FS=`
varying vec3 vW,vN,vL,vS;varying float vSeed;
uniform vec3 uSun,uSunCol,uAmb,uFog,uFire;uniform float uSunI,uFogD,uWin,uFireI,uDead,uTime;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 vec3 N=normalize(vN);
 vec3 base=vec3(.46,.45,.42)*(.85+.3*vSeed);
 vec2 f=abs(N.x)>.5?vL.zy:vL.xy;float side=abs(N.y)>.5?0.:1.;
 vec2 cell=vec2(3.2,2.8);vec2 id=floor(f/cell),g=fract(f/cell);
 base*=.92+.1*h(id+vSeed*31.);
 base*=1.-.25*smoothstep(.3,0.,vL.y/max(vS.y,1.)+h(vec2(id.x,0.))*.15)*side;
 float win=side*step(.24,g.x)*step(g.x,.76)*step(.3,g.y)*step(g.y,.8)*step(3.,vL.y)*step(vL.y,vS.y-1.2);
 win*=1.-smoothstep(700.,1600.,length(vW-cameraPosition));   // far away the windows blur into the wall
 float lit=step(1.-uWin,h(id+vSeed*7.));
 vec3 glass=mix(vec3(.04,.05,.06),vec3(.09,.1,.11),uSunI);
 vec3 lamp=vec3(1.,.72,.42)*(.7+.6*h(id*1.7));
 vec3 alb=mix(base,glass,win);
 float dif=max(dot(N,uSun),0.);
 vec3 col=alb*(uSunCol*dif*uSunI*2.4+uAmb);
 vec3 tf=uFire-vW;float fd=length(tf);col+=alb*vec3(1.,.45,.18)*uFireI*max(dot(N,tf/fd),0.)*6e4/(fd*fd+4e4);
 col+=win*lit*lamp*(1.-uDead)*1.6;
 col=mix(col,uFog,1.-exp(-length(vW-cameraPosition)*uFogD));
 col=1.-exp(-col*1.3);
 gl_FragColor=vec4(pow(col,vec3(1./2.2)),1.);}`;

const R4=new THREE.Vector3(260,62,-3000);   // Reactor 4, 3 km from where you stand
const STEPS=[
  {h:'An ordinary night',time:'Apr 25, 1986 · 11:00 PM',power:'1,600 MW',people:'49,000',sky:'night',win:.38,
   p:'Pripyat: 49,000 people, average age 26, built for the workers of the power plant 3 km away. Tonight Reactor 4 is running a delayed safety test.',
   more:'The test asked a simple question: if the power went out, could the slowing turbines keep the cooling pumps running until the diesel generators started? It had been postponed by ten hours, so a night shift that hadn’t prepared for it ran it.'},
  {h:'The test',time:'Apr 26 · 1:23:04 AM',power:'200 MW',people:'49,000',sky:'night',win:.12,
   p:'Power is cut for the test. The reactor stalls at a dangerously low, unstable level. To push it back up, operators pull out almost every control rod.',
   more:'At low power, the RBMK reactor design became unstable: more steam in the core meant more reaction, not less. The safety rules said at least 15 rods had to stay in. By the end, only about 6 to 8 were.'},
  {h:'1:23:44 AM',time:'Apr 26 · 1:23:44 AM',power:'~30,000 MW',people:'49,000',sky:'night',win:.12,boom:1,
   p:'The emergency stop, AZ-5, is pressed. A design flaw makes things worse for a few seconds. Power surges about a hundredfold. Steam blows the 1,000-tonne lid off the reactor.',
   more:'The control rods had graphite tips that briefly increased the reaction as they entered the core. A second explosion seconds later threw burning graphite and fuel across the site.'},
  {h:'The blue glow',time:'Apr 26 · 1:40 AM',power:'destroyed',people:'49,000',sky:'night',win:.2,fire:1,beam:1,
   p:'Witnesses saw a pillar of blue light above the ruins: air glowing from the radiation. Burning graphite pours radioactive smoke into the night sky.',
   more:'In Pripyat, many people slept through it. Some went to a railway bridge to watch the glow, not knowing what it meant. The fire burned for about ten days.'},
  {h:'The firefighters',time:'Apr 26 · 5:00 AM',power:'destroyed',people:'49,000',sky:'dawn',win:.25,fire:.7,
   p:'They came within minutes, in ordinary gear, with no warning about radiation. They stopped the fire spreading to the other reactors.',
   more:'Two plant workers died on the night. Twenty-eight more people, many of them firefighters and staff, died of acute radiation sickness in the weeks after.'},
  {h:'Evacuation',time:'Apr 27 · 2:00 PM',power:'sealed off',people:'0',sky:'day',win:0,fire:.4,
   p:'36 hours later, about 1,200 buses carried the whole of Pripyat away in three hours. People were told to pack for three days. Nobody came back.',
   more:'Helicopters dropped thousands of tonnes of sand, clay, lead and boron onto the burning reactor. Eventually about 350,000 people were moved from the area around the plant.'},
  {h:'Today',time:'Today',power:'shut down for good',people:'0',sky:'today',win:0,arch:1,
   p:'A forest grows through the empty city. Since 2016 a steel arch, the largest movable land structure ever built, covers Reactor 4.',
   more:'The New Safe Confinement is 108 m tall and was slid into place on rails. The exclusion zone has become an accidental wildlife refuge for wolves, elk and lynx.'}
];
const SKY={
  night:{sun:[.2,-.3,.9],sunI:0,skyZ:[.004,.006,.014],skyH:[.02,.022,.03],fog:[.016,.018,.025],stars:1,amb:[.018,.02,.028],expo:2.2},
  dawn:{sun:[.8,.06,-.2],sunI:.5,skyZ:[.1,.14,.28],skyH:[.75,.5,.36],fog:[.42,.36,.34],stars:.15,amb:[.1,.1,.12],expo:1.2},
  day:{sun:[.45,.6,.3],sunI:1,skyZ:[.2,.34,.6],skyH:[.66,.72,.78],fog:[.6,.64,.68],stars:0,amb:[.25,.27,.3],expo:1},
  today:{sun:[.5,.55,.2],sunI:1,skyZ:[.18,.36,.72],skyH:[.62,.74,.88],fog:[.58,.66,.76],stars:0,amb:[.25,.28,.32],expo:1}
};
WI.register({
  views:['First person','Third person'],defaultView:0,
  id:'chernobyl',q:'What if you were at Chernobyl the night it exploded?',t1:'The night',t2:'it exploded',pixel:.85,
  hint:'Drag to look around · scroll through the night · the numbers are the real timeline',
  credit:'Pripyat and the plant are modeled and lit live · distances are real: the plant is 3 km from the city',
  chapters:STEPS.map(s=>({h:s.h,p:s.p,more:s.more})),
  start(ctx){
    const renderer=ctx.renderer,TR=WI_TERRAIN,T=TR.terrain(ctx);
    TR.presets.pripyat=TR.presets.pripyat||Object.assign({},TR.presets.earth,{scale:420,amp:4,erode:1,c1:[.045,.07,.03],c2:[.07,.075,.05],c3:[.8,.82,.86],clouds:.5});
    T.use('pripyat',3.3);
    const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(55,1,1,20000);
    const CU={uSun:{value:new THREE.Vector3()},uSunCol:{value:new THREE.Vector3(1,.95,.88)},uAmb:{value:new THREE.Vector3()},uFog:{value:new THREE.Vector3()},uFire:{value:R4.clone()},
      uSunI:{value:0},uFogD:{value:.0004},uWin:{value:.3},uFireI:{value:0},uDead:{value:0},uTime:{value:0}};
    const cityMat=new THREE.ShaderMaterial({uniforms:CU,vertexShader:CITY_VS,fragmentShader:CITY_FS});
    let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
    const boxes=[];
    for(let i=0;i<70;i++){
      const x=(rnd()-.5)*1400,z=(rnd()-.5)*1400+250;if(Math.hypot(x,z)<70||(z<-200&&Math.abs(x)<120))continue;
      const tower=rnd()<.3,floors=tower?16:(rnd()<.7?9:12),hgt=floors*2.8+1.5,L=tower?24+rnd()*8:60+rnd()*90,D=13+rnd()*3,rot=rnd()<.5;
      boxes.push([x,z,rot?L:D,hgt,rot?D:L]);
    }
    boxes.push([0,0,70,9*2.8+1.5,14]);   // the roof you stand on
    const geo=new THREE.BoxGeometry(1,1,1);geo.translate(0,.5,0);
    const city=new THREE.InstancedMesh(geo,cityMat,boxes.length),m4=new THREE.Matrix4();
    boxes.forEach((b,i)=>{m4.makeScale(b[2],b[3],b[4]);m4.setPosition(b[0],0,b[1]);city.setMatrixAt(i,m4);});
    scene.add(city);
    const plant=[[0,-3000,1000,32,58],[-360,-2940,80,70,80],[-120,-2940,80,70,80],[120,-2940,80,70,80],[260,-2940,80,70,80],[60,-3080,140,26,90]];
    const pm=new THREE.InstancedMesh(geo,cityMat,plant.length);plant.forEach((b,i)=>{m4.makeScale(b[2],b[3],b[4]);m4.setPosition(b[0],0,b[1]);pm.setMatrixAt(i,m4);});scene.add(pm);
    const stripe=document.createElement('canvas');stripe.width=4;stripe.height=64;const sg=stripe.getContext('2d');for(let i=0;i<8;i++){sg.fillStyle=i%2?'#e8e4de':'#b8302a';sg.fillRect(0,i*8,4,8);}
    const stackMat=new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(stripe),roughness:.8});
    const stacks=[[-240,-2960],[190,-2960]].map(([x,z])=>{const s=new THREE.Mesh(new THREE.CylinderGeometry(4,7,150,24,1,true),stackMat);s.position.set(x,75,z);scene.add(s);return s;});
    const stackLights=new THREE.Group();stacks.forEach(s=>{for(let k=0;k<3;k++){const l=new THREE.Mesh(new THREE.SphereGeometry(1.6,8,6),new THREE.MeshBasicMaterial({color:0xff2a10}));l.position.set(s.position.x,40+k*50,s.position.z+6);stackLights.add(l);}});scene.add(stackLights);
    const sunL=new THREE.DirectionalLight(0xffffff,0),hemi=new THREE.HemisphereLight(0x223344,0x111111,.3);scene.add(sunL,hemi);
    // the arch over Reactor 4, standing on the ground (only today)
    const ag=new THREE.CylinderGeometry(128,128,165,64,1,true,-Math.PI/2,Math.PI);ag.rotateX(-Math.PI/2);
    const arch=new THREE.Mesh(ag,new THREE.MeshStandardMaterial({color:0xd7dadc,roughness:.35,metalness:.55,side:THREE.DoubleSide}));
    arch.position.set(R4.x,0,R4.z);scene.add(arch);
    const glowTex=WI.glowTex([[0,'rgba(255,240,210,1)'],[.15,'rgba(255,150,60,.7)'],[.45,'rgba(200,60,10,.18)'],[1,'rgba(0,0,0,0)']]);
    const fireball=new THREE.Sprite(WI.addBlend(new THREE.SpriteMaterial({map:glowTex,transparent:true})));fireball.position.copy(R4).setY(78);scene.add(fireball);
    const beamC=document.createElement('canvas');beamC.width=16;beamC.height=256;const bg=beamC.getContext('2d'),bgr=bg.createLinearGradient(0,256,0,0);
    bgr.addColorStop(0,'rgba(150,200,255,.9)');bgr.addColorStop(.5,'rgba(110,160,255,.25)');bgr.addColorStop(1,'rgba(110,160,255,0)');bg.fillStyle=bgr;bg.fillRect(0,0,16,256);
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(10,22,900,24,1,true),WI.addBlend(new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(beamC),color:0x5f8fff,transparent:true,side:THREE.DoubleSide})));
    beam.position.copy(R4).setY(70+450);scene.add(beam);
    const smokeTex=WI.glowTex([[0,'rgba(255,255,255,.55)'],[.5,'rgba(255,255,255,.22)'],[1,'rgba(255,255,255,0)']]);
    const puffs=[];for(let i=0;i<90;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTex,transparent:true,depthWrite:false,color:0x555555}));s.userData.k=i/90;scene.add(s);puffs.push(s);}
    const embers=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(400*3),3)),WI.addBlend(new THREE.PointsMaterial({color:0xffa050,size:2.2,sizeAttenuation:false,transparent:true})));
    scene.add(embers);const E=Array.from({length:400},()=>({p:R4.clone(),v:new THREE.Vector3(),l:Math.random()*6}));
    // street lamps along three avenues, on poles
    const lampGeo=new THREE.CylinderGeometry(.12,.16,8,6);lampGeo.translate(0,4,0);
    const poles=new THREE.InstancedMesh(lampGeo,new THREE.MeshStandardMaterial({color:0x222222,roughness:.8}),120);
    const lampHeads=new THREE.InstancedMesh(new THREE.SphereGeometry(.5,8,6),new THREE.MeshBasicMaterial({color:0xffb060}),120);
    const lampGlow=[];let li=0;
    for(let a=0;a<3;a++)for(let k=0;k<40;k++){const x=a===0?(k-20)*34:a===1?-180:220,z=a===0?-140:(k-20)*34+150;if(Math.hypot(x,z)<90){m4.makeTranslation(0,-50,0);poles.setMatrixAt(li,m4);lampHeads.setMatrixAt(li,m4);li++;continue;}
      m4.makeTranslation(x,0,z);poles.setMatrixAt(li,m4);m4.makeTranslation(x,8.2,z);lampHeads.setMatrixAt(li,m4);
      const g=new THREE.Sprite(WI.addBlend(new THREE.SpriteMaterial({map:glowTex,color:0xffa050,transparent:true,opacity:.5})));g.position.set(x,8.2,z);g.scale.set(4.5,4.5,1);scene.add(g);lampGlow.push(g);li++;}
    scene.add(poles,lampHeads);
    setTimeout(()=>ctx.ready(),300);
    let ch=0,view=0,yaw=0,pitch=.02,vy=0,vp=0,shake=0,boomT=-1;
    const S=STEPS;
    function apply(i){const s=S[i],k=SKY[s.sky],U=T.U;
      U.uSun.value.set(...k.sun).normalize();U.uSunI.value=k.sunI;U.uSkyZ.value.set(...k.skyZ);U.uSkyH.value.set(...k.skyH);U.uFog.value.set(...k.fog);U.uStars.value=k.stars;
      U.uClouds.value=k.sunI>.2?.6:0;U.uExpo.value=k.expo;U.uFogD.value=s.sky==='night'?.00022:.00028;
      CU.uSun.value.copy(U.uSun.value);CU.uSunI.value=k.sunI;CU.uAmb.value.set(...k.amb);CU.uFog.value.set(...k.fog);CU.uWin.value=s.win;CU.uDead.value=s.sky==='today'?1:0;
      CU.uFogD.value=s.sky==='night'?.00022:.00028;
      sunL.position.copy(U.uSun.value);sunL.intensity=k.sunI*2.5;hemi.intensity=.2+k.sunI*.5;
      arch.visible=!!s.arch;stackLights.visible=s.sky==='night';lampGlow.forEach(g=>g.visible=s.sky==='night');lampHeads.visible=s.sky==='night';poles.visible=s.sky!=='today';}
    apply(0);
    return{
      chapter(i,prev){ch=i;apply(i);if(S[i].boom){boomT=0;if(prev!==-1)ctx.flash(.9);shake=prev===-1?.5:1;}
        const s=S[i];ctx.reads([['Date and time',s.time],['Reactor 4 power',s.power],['People in Pripyat',s.people]]);},
      view(i){view=i;},
      drag(dx,dy){vy-=dx*.003;vp-=dy*.0025;},
      frame(t,dt){
        const s=S[ch],sm=innerWidth<760;
        yaw+=vy;pitch=WI.clamp(pitch+vp,-.5,.8);vy*=.9;vp*=.9;
        shake=Math.max(0,shake-dt*.6);
        let eye,tgt;
        if(view===0){eye=new THREE.Vector3(0,9*2.8+1.5+1.7,-4);const a=yaw+.08;
          tgt=eye.clone().add(new THREE.Vector3(Math.sin(a)*Math.cos(pitch),Math.sin(pitch),-Math.cos(a)*Math.cos(pitch)));}
        else{const a=yaw+.5+t*.01;eye=new THREE.Vector3(R4.x+Math.sin(a)*900,260+pitch*400,R4.z+Math.cos(a)*900);tgt=R4.clone().setY(60);}
        eye.x+=(Math.random()-.5)*shake*shake*3;eye.y+=(Math.random()-.5)*shake*shake*3;
        const fov=sm?66:52;cam.fov=fov;cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
        cam.position.copy(eye);cam.lookAt(tgt);
        const boom=boomT>=0&&ch===2?(boomT+=dt):0;
        const fireI=ch===2?Math.min(1,boom*3)*(1+2*Math.exp(-boom*1.5)):(s.fire||0);
        fireball.visible=fireI>0;fireball.material.opacity=Math.min(1,fireI);const fs=(ch===2?140+260*Math.exp(-boom*.8):110)*(.9+.1*Math.sin(t*9));fireball.scale.set(fs,fs,1);
        CU.uFireI.value=fireI*(s.sky==='day'?.2:1);
        beam.visible=!!s.beam;beam.material.opacity=.5+.15*Math.sin(t*2.3);
        const smoke=ch>=2&&ch<=5;
        puffs.forEach(p=>{p.visible=smoke;if(!smoke)return;const k=(p.userData.k+t*.012)%1,hgt=80+k*1400;
          p.position.set(R4.x+k*k*900+Math.sin(k*20+p.userData.k*40)*40*k,hgt,R4.z+Math.cos(k*13)*30*k);
          const sz=60+k*520;p.scale.set(sz,sz,1);
          const lit=s.sky==='night'?Math.max(.05,(1-k)*.9):(s.sky==='dawn'?.45:.55);
          p.material.color.setRGB(lit,lit*(s.sky==='night'?.6:.93),lit*(s.sky==='night'?.4:.9));p.material.opacity=(1-k)*.75*(ch===2?Math.min(1,boom*.5):1);});
        const ep=embers.geometry.attributes.position.array;embers.visible=fireI>.05&&s.sky!=='day';
        E.forEach((e,i)=>{e.l-=dt;if(e.l<0){e.p.copy(R4).setY(70);e.v.set((Math.random()-.5)*40,30+Math.random()*90,(Math.random()-.5)*40);e.l=2+Math.random()*5;}
          e.v.y-=9.8*dt*.6;e.p.addScaledVector(e.v,dt);if(e.p.y<0)e.l=-1;ep[i*3]=e.p.x;ep[i*3+1]=Math.max(0,e.p.y);ep[i*3+2]=e.p.z;});
        embers.geometry.attributes.position.needsUpdate=true;
        T.view(eye,tgt,fov);T.render(t);
        renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,cam);renderer.autoClear=true;
      },
      stop(){T.dispose();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});}
    };
  }
});
})();
