/* What if you were at Chernobyl the night it exploded?  One street in Pripyat, made with care:
   a nine-storey block with real balconies and lit rooms, wet asphalt, a sodium lamp, pines,
   and the plant on the horizon, 3 km away. */
(function(){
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

const LOOK={ // sky top, sky horizon, fog, moon/sun light, hemisphere, exposure
  night:{top:[.006,.009,.02],hor:[.03,.035,.05],fog:[.03,.035,.05],sun:[-.4,.5,.3],sunC:0x8fa6d8,sunI:.12,hemi:.12,expo:1.15,stars:1,lamps:1},
  dawn:{top:[.12,.16,.3],hor:[.85,.55,.38],fog:[.42,.36,.36],sun:[.2,.08,-1],sunC:0xffb27a,sunI:.9,hemi:.45,expo:1,stars:.1,lamps:0},
  day:{top:[.24,.38,.62],hor:[.72,.76,.8],fog:[.62,.66,.7],sun:[.5,.7,.3],sunC:0xfff2e0,sunI:2.2,hemi:.8,expo:.95,stars:0,lamps:0},
  today:{top:[.2,.4,.75],hor:[.66,.78,.9],fog:[.6,.68,.78],sun:[.6,.6,.2],sunC:0xfff4e4,sunI:2.4,hemi:.85,expo:.95,stars:0,lamps:0}
};
function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t;}
let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
// a facade of precast panels: 18 bays, 9 floors
function facade(lit,dead){
  const W=2048,H=920,bays=18,fl=9,bw=W/bays,fh=(H-40)/fl;
  const col=canvas(W,H,(g)=>{
    g.fillStyle='#8a877f';g.fillRect(0,0,W,H);
    for(let f=0;f<fl;f++)for(let b=0;b<bays;b++){const x=b*bw,y=H-40-(f+1)*fh,v=120+(rnd()*22|0);
      g.fillStyle=`rgb(${v+8},${v+6},${v})`;g.fillRect(x+1,y+1,bw-2,fh-2);
      const gr=g.createLinearGradient(0,y+fh*.75,0,y+fh);gr.addColorStop(0,'rgba(40,36,30,0)');gr.addColorStop(1,'rgba(40,36,30,.22)');g.fillStyle=gr;g.fillRect(x,y,bw,fh);   // rain streaks
      g.fillStyle='#4b4a46';g.fillRect(x,y,bw,2);g.fillRect(x,y,2,fh);}
    for(let f=0;f<fl;f++)for(let b=0;b<bays;b++){const x=b*bw+bw*.22,y=H-40-(f+1)*fh+fh*.24,w=bw*.56,h=fh*.5;
      g.fillStyle='#d9d6cf';g.fillRect(x-4,y-4,w+8,h+8);g.fillStyle=dead?'#1b1d1f':'#2a3138';g.fillRect(x,y,w,h);
      g.fillStyle='#d9d6cf';g.fillRect(x+w/2-2,y,4,h);g.fillRect(x,y+h*.32,w,3);
      if(dead&&rnd()<.35){g.strokeStyle='rgba(200,200,200,.35)';g.beginPath();g.moveTo(x+rnd()*w,y);g.lineTo(x+rnd()*w,y+h);g.stroke();}}
    g.fillStyle='#5d5a54';g.fillRect(0,H-40,W,40);
  });
  const emi=canvas(W,H,(g)=>{
    g.fillStyle='#000';g.fillRect(0,0,W,H);
    for(let f=0;f<fl;f++)for(let b=0;b<bays;b++){if(rnd()>lit)continue;
      const x=b*bw+bw*.22,y=H-40-(f+1)*fh+fh*.24,w=bw*.56,h=fh*.5,warm=rnd();
      const base=warm<.75?[255,178,102]:warm<.9?[255,214,160]:[160,190,255];
      const gr=g.createRadialGradient(x+w/2,y+h*.25,2,x+w/2,y+h/2,w*.8);
      gr.addColorStop(0,`rgba(${base},1)`);gr.addColorStop(1,`rgba(${base.map(v=>v*.45|0)},1)`);g.fillStyle=gr;g.fillRect(x,y,w,h);
      const cur=['#8a2f22','#6d5a2a','#355a3a','#7a6a52'][rnd()*4|0];g.fillStyle=cur;g.globalAlpha=.75;g.fillRect(x,y,w*.2,h);g.fillRect(x+w*.8,y,w*.2,h);g.globalAlpha=1;
      g.fillStyle='rgba(0,0,0,.85)';g.fillRect(x+w/2-2,y,4,h);g.fillRect(x,y+h*.32,w,3);}
  });
  col.encoding=THREE.sRGBEncoding;emi.encoding=THREE.sRGBEncoding;
  return{col,emi};
}
WI.register({
  views:['First person','Third person'],defaultView:0,
  id:'chernobyl',q:'What if you were at Chernobyl the night it exploded?',t1:'The night',t2:'it exploded',pixel:1,
  hint:'Drag to look around · scroll through the night · the numbers are the real timeline',
  credit:'One Pripyat street, modeled and lit live · the plant sits at its real distance, 3 km away',
  chapters:STEPS.map(s=>({h:s.h,p:s.p,more:s.more})),
  start(ctx){
    const renderer=ctx.renderer;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;
    const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(55,1,.1,8000);
    scene.fog=new THREE.FogExp2(0x080a10,.006);
    // sky
    const SU={uTop:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uStars:{value:1},uGlow:{value:0},uGlowC:{value:new THREE.Color(1,.45,.15)},uGlowDir:{value:new THREE.Vector3(.087,.02,-1).normalize()}};
    const sky=new THREE.Mesh(new THREE.SphereGeometry(6000,48,24),new THREE.ShaderMaterial({uniforms:SU,side:THREE.BackSide,depthWrite:false,fog:false,
      vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',
      fragmentShader:`varying vec3 vD;uniform vec3 uTop,uHor,uGlowC,uGlowDir;uniform float uStars,uGlow;
        float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
        void main(){vec3 d=normalize(vD);vec3 c=mix(uHor,uTop,pow(max(d.y,0.),.5));
          if(uStars>0.&&d.y>0.){vec3 p=d*500.,id=floor(p);float r=h(id);if(r>.994)c+=vec3(.9,.92,1.)*pow(max(0.,1.-length(fract(p)-.5)*2.3),3.)*uStars*(r-.994)*170.;}
          float gd=max(dot(d,uGlowDir),0.);c+=uGlowC*uGlow*(pow(gd,40.)*1.2+pow(gd,6.)*.25)*smoothstep(-.05,.1,d.y+.06);
          gl_FragColor=vec4(c,1.);}`}));
    sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky);
    // ground, a strip of wet asphalt, a curb
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(1200,1200),new THREE.MeshStandardMaterial({...WI_GROUND.terrainMaps('sparse_grass',185,185),roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
    const asRough=canvas(1024,1024,(g)=>{g.fillStyle='#e0e0e0';g.fillRect(0,0,1024,1024);for(let i=0;i<9;i++){const x=rnd()*1024,y=rnd()*1024,r=80+rnd()*160,gr=g.createRadialGradient(x,y,r*.2,x,y,r);gr.addColorStop(0,'#5a5a5a');gr.addColorStop(1,'rgba(224,224,224,0)');g.fillStyle=gr;g.beginPath();g.ellipse(x,y,r,r*.6,rnd()*3,0,7);g.fill();}});
    asRough.wrapS=asRough.wrapT=THREE.RepeatWrapping;asRough.repeat.set(2,16);
    const road=new THREE.Mesh(new THREE.PlaneGeometry(10,160),new THREE.MeshStandardMaterial({...WI_GROUND.terrainMaps('asphalt_02',1.8,28.8),color:0xaaaaaf,normalScale:new THREE.Vector2(.48,.48),roughnessMap:asRough,roughness:1,metalness:.1}));road.rotation.x=-Math.PI/2;road.position.set(2,.02,-50);road.receiveShadow=true;scene.add(road);
    const curbM=new THREE.MeshStandardMaterial({color:0x6f6c66,roughness:.9});
    [[-3.15],[7.15]].forEach(([x])=>{const c=new THREE.Mesh(new THREE.BoxGeometry(.3,.16,160),curbM);c.position.set(x,.08,-50);c.receiveShadow=c.castShadow=true;scene.add(c);});
    const walk=new THREE.Mesh(new THREE.PlaneGeometry(2.6,160),new THREE.MeshStandardMaterial({color:0x58554f,roughness:.95}));walk.rotation.x=-Math.PI/2;walk.position.set(-4.6,.03,-50);walk.receiveShadow=true;scene.add(walk);
    // the block: street facade facing +x
    const H=9*2.8+1.5,L=60;let fac=facade(.38,false);
    const facM=new THREE.MeshStandardMaterial({map:fac.col,emissiveMap:fac.emi,emissive:0xffffff,emissiveIntensity:1.4,roughness:.92});
    const plainM=new THREE.MeshStandardMaterial({color:0x7d7a73,roughness:.95});
    const block=new THREE.Mesh(new THREE.BoxGeometry(12,H,L),[facM,plainM,plainM,plainM,plainM,plainM]);
    block.position.set(-12,H/2,-28);block.castShadow=block.receiveShadow=true;scene.add(block);
    // balconies: slabs and railings, every third bay, floors 2-9
    const bayW=L/18,fh=(H-40/920*H)/9;
    const slabG=new THREE.BoxGeometry(1.1,.14,bayW*.96),railG=new THREE.BoxGeometry(.05,1,bayW*.96),sideG=new THREE.BoxGeometry(1.1,1,.05);
    const balM=new THREE.MeshStandardMaterial({color:0x9a968e,roughness:.85}),railM=new THREE.MeshStandardMaterial({color:0x5c6a5c,roughness:.6,metalness:.3});
    const nb=6*8,slabs=new THREE.InstancedMesh(slabG,balM,nb),rails=new THREE.InstancedMesh(railG,railM,nb),sides=new THREE.InstancedMesh(sideG,balM,nb*2);
    const m4=new THREE.Matrix4();let k=0;
    for(let f=1;f<9;f++)for(let b=1;b<18;b+=3){const z=-28+L/2-(b+.5)*bayW,y=1.06+f*fh;
      m4.makeTranslation(-6+.55,y,z);slabs.setMatrixAt(k,m4);m4.makeTranslation(-6+1.08,y+.55,z);rails.setMatrixAt(k,m4);
      m4.makeTranslation(-6+.55,y+.55,z-bayW*.48);sides.setMatrixAt(k*2,m4);m4.makeTranslation(-6+.55,y+.55,z+bayW*.48);sides.setMatrixAt(k*2+1,m4);k++;}
    [slabs,rails,sides].forEach(m=>{m.castShadow=m.receiveShadow=true;scene.add(m);});
    // a second block across the road, further down
    const block2=new THREE.Mesh(new THREE.BoxGeometry(12,H,L),[plainM,facM,plainM,plainM,plainM,plainM]);block2.position.set(33,H/2,-95);block2.castShadow=block2.receiveShadow=true;scene.add(block2);
    // sodium street lamps on concrete poles
    const poleM=new THREE.MeshStandardMaterial({color:0x8a8780,roughness:.9}),headM=new THREE.MeshStandardMaterial({color:0x333333,roughness:.5,metalness:.4});
    const lampGlow=WI.glowTex([[0,'rgba(255,210,150,1)'],[.2,'rgba(255,160,80,.45)'],[1,'rgba(0,0,0,0)']]);
    const lamps=[];
    [[7.6,-16,true],[7.6,-46,false],[7.6,-76,false]].forEach(([x,z,shadow])=>{
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,8,12),poleM);pole.position.set(x,4,z);pole.castShadow=true;scene.add(pole);
      const arm=new THREE.Mesh(new THREE.BoxGeometry(1.6,.08,.08),poleM);arm.position.set(x-.8,7.95,z);scene.add(arm);
      const head=new THREE.Mesh(new THREE.BoxGeometry(.7,.18,.32),headM);head.position.set(x-1.55,7.85,z);scene.add(head);
      const bulb=new THREE.Mesh(new THREE.PlaneGeometry(.55,.22),new THREE.MeshBasicMaterial({color:0xffc070,toneMapped:false}));bulb.rotation.x=Math.PI/2;bulb.position.set(x-1.55,7.75,z);scene.add(bulb);
      const L2=new THREE.SpotLight(0xffa24a,3.2,30,.95,.55,1.6);L2.position.set(x-1.55,7.7,z);L2.target.position.set(x-3,0,z);L2.castShadow=shadow;
      if(shadow){L2.shadow.mapSize.set(1024,1024);L2.shadow.bias=-.0004;}scene.add(L2,L2.target);
      const gl=new THREE.Sprite(WI.addBlend(new THREE.SpriteMaterial({map:lampGlow,transparent:true,opacity:.55})));gl.position.set(x-1.55,7.6,z);gl.scale.set(1.4,1.4,1);scene.add(gl);
      lamps.push({L:L2,gl,bulb});});
    // Enclose the courtyard without obscuring the sightline to the station.
    const housing=new THREE.BoxGeometry(12,H,L);
    for(const [x,z,a,levels] of [[-56,-90,0,7],[-48,41,1.57,5],[45,65,1.57,9],[81,-18,0,7],[85,-117,0,9],[-33,-152,1.57,6],[4,114,1.57,8]]){
      const wing=new THREE.Mesh(housing,[facM,facM,plainM,plainM,plainM,plainM]);
      wing.scale.y=levels/9;wing.rotation.y=a;wing.position.set(x,H*levels/18,z);scene.add(wing);
    }
    const trees=new THREE.Group(),plants=[];
    function addTree(x,z,h,kind,angle){
      const width=h*(.65+rnd()*.56),light=1.18+rnd()*2.1;
      plants.push({x,y:0,z,h,width,kind,angle,light});
      if(kind!==2&&Math.hypot(x,z)<45)
        plants.push({x,y:0,z,h,width,kind:1-kind,angle:angle+Math.PI/2,light});
    }
    for(let i=0;i<(innerWidth<760?420:780);i++){
      const a=rnd()*6.283,d=15+Math.pow(rnd(),.73)*150;
      const x=d*Math.sin(a),z=d*Math.cos(a);
      if(z<0&&Math.abs(x-4+z*.087)<8-z*.047)continue;
      if(x>-24&&x<10&&z<35&&z>-63)continue;
      if(x>10&&x<34&&z>0&&z<33)continue;
      if(Math.abs(x-33)<11&&Math.abs(z+95)<35)continue;
      addTree(x,z,6+14*rnd(),i%2,a+Math.PI);
    }
    for(let i=0;i<22;i++){
      const z=4-i*5.6;
      if(z>-63&&i%2===0)addTree(14+rnd()*3,z,8+rnd()*6,i%3?1:0,-1.1);
      if(z<-66)addTree(-10-rnd()*6,z,10+rnd()*10,i%2,.5);
      for(let j=0;j<14;j++)addTree(7.5+rnd()*6,z+rnd()*6,.35+1.45*rnd(),2,-rnd()*1.5);
    }
    // Break up the horizon and fill the understory, keeping the stack visible.
    for(let i=0;i<105;i++){
      const x=-42+rnd()*126;
      addTree(x,-206-rnd()*66,3+rnd()*4,i%2,0);
    }
    for(let i=0;i<132;i++){
      const z=32-rnd()*107;
      addTree(10+rnd()*35,z,1.3+rnd()*4.6,i%2,-1.2+rnd());
    }
    WI_GROUND.woodland(trees,plants);scene.add(trees);
    // the plant on the horizon: halls, reactor blocks, striped stacks with red lights
    const plantM=new THREE.MeshStandardMaterial({color:0x6a6862,roughness:.9});
    const plant=new THREE.Group();[[0,0,900,32,58],[-360,60,80,70,80],[-120,60,80,70,80],[120,60,80,70,80],[260,60,80,70,80]].forEach(([x,z,w,h,d])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),plantM);m.position.set(x,h/2,z);plant.add(m);});
    const stripe=canvas(4,64,(g)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#e8e4de':'#b8302a';g.fillRect(0,i*8,4,8);}});
    const reds=[];[[-240,40],[190,40]].forEach(([x,z])=>{const s=new THREE.Mesh(new THREE.CylinderGeometry(4,7,150,20,1),new THREE.MeshStandardMaterial({map:stripe,roughness:.8}));s.position.set(x,75,z);plant.add(s);
      for(let k=0;k<3;k++){const l=new THREE.Mesh(new THREE.SphereGeometry(2.2,8,6),new THREE.MeshBasicMaterial({color:0xff2a10,toneMapped:false}));l.position.set(x,45+k*52,z+7);plant.add(l);reds.push(l);}});
    const arch=new THREE.Mesh((()=>{const g=new THREE.CylinderGeometry(128,128,165,64,1,true,-Math.PI/2,Math.PI);g.rotateX(-Math.PI/2);return g;})(),new THREE.MeshStandardMaterial({color:0xd7dadc,roughness:.35,metalness:.6,side:THREE.DoubleSide}));
    arch.position.set(260,0,60);plant.add(arch);
    plant.position.set(0,0,-3000);scene.add(plant);
    const R=new THREE.Vector3(260,70,-2880);
    const fire=new THREE.Sprite(WI.addBlend(new THREE.SpriteMaterial({map:WI.glowTex([[0,'rgba(255,245,220,1)'],[.12,'rgba(255,160,70,.85)'],[.4,'rgba(220,70,10,.25)'],[1,'rgba(0,0,0,0)']]),transparent:true})));fire.material.fog=false;fire.position.copy(R);scene.add(fire);
    const beamTex=canvas(16,256,(g)=>{const gr=g.createLinearGradient(0,256,0,0);gr.addColorStop(0,'rgba(170,205,255,.95)');gr.addColorStop(.55,'rgba(120,165,255,.25)');gr.addColorStop(1,'rgba(120,165,255,0)');g.fillStyle=gr;g.fillRect(0,0,16,256);});
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(9,20,900,24,1,true),WI.addBlend(new THREE.MeshBasicMaterial({map:beamTex,color:0x6d9cff,transparent:true,side:THREE.DoubleSide,fog:false})));beam.position.set(R.x,R.y+450,R.z);scene.add(beam);
    // Overlapping eddies with smaller whorls at the edge of the plume.
    const smokeTex=canvas(256,256,g=>{
      for(let i=0;i<480;i++){
        const angle=rnd()*Math.PI*2;
        const distance=95*Math.sqrt(rnd());
        const x=128+Math.cos(angle)*distance,y=128+Math.sin(angle)*distance;
        const radius=6+rnd()*(46-distance*.24);
        const cloud=g.createRadialGradient(x,y,0,x,y,radius);
        cloud.addColorStop(0,'rgba(255,255,255,.33)');
        cloud.addColorStop(1,'rgba(255,255,255,0)');
        g.fillStyle=cloud;
        g.fillRect(x-radius,y-radius,radius*2,radius*2);
      }
    });
    const puffs=[];for(let i=0;i<70;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTex,transparent:true,depthWrite:false,fog:false}));s.userData.k=i/70;scene.add(s);puffs.push(s);}
    // light: moon or sun, sky fill, and the glow off the windows onto the street
    const sun=new THREE.DirectionalLight(0xffffff,1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const sc=sun.shadow.camera;sc.left=sc.bottom=-45;sc.right=sc.top=45;sc.near=1;sc.far=300;sun.shadow.bias=-.0005;
    scene.add(sun,sun.target);sun.target.position.set(0,0,-25);
    const hemi=new THREE.HemisphereLight(0x8899bb,0x221a12,.2);scene.add(hemi);
    const spill=new THREE.PointLight(0xffa860,1.2,28,2);spill.position.set(-4,4,-24);scene.add(spill);
    setTimeout(()=>ctx.ready(),200);
    let ch=0,view=0,yaw=0,pitch=.03,vy=0,vp=0,shake=0,boomT=-1,curKey='';
    function apply(i){const s=STEPS[i],k=LOOK[s.sky];
      SU.uTop.value.setRGB(...k.top);SU.uHor.value.setRGB(...k.hor);SU.uStars.value=k.stars;scene.fog.color.setRGB(...k.fog);scene.fog.density=s.sky==='night'?.00048:.00031;
      sun.position.set(...k.sun).normalize().multiplyScalar(120).add(sun.target.position);sun.color.setHex(k.sunC);sun.intensity=k.sunI;hemi.intensity=k.hemi;hemi.color.setRGB(...k.hor);
      renderer.toneMappingExposure=k.expo;
      lamps.forEach(l=>{l.L.visible=!!k.lamps;l.gl.visible=!!k.lamps;l.bulb.material.color.setHex(k.lamps?0xffc070:0x555048);});
      spill.visible=s.win>0;reds.forEach(r=>r.visible=s.sky==='night');arch.visible=!!s.arch;
      const key=s.win+'|'+(s.sky==='today');if(key!==curKey){curKey=key;sd=11;const f=facade(s.win,s.sky==='today');facM.map.dispose();facM.emissiveMap.dispose();facM.map=f.col;facM.emissiveMap=f.emi;facM.needsUpdate=true;}
      facM.emissiveIntensity=s.win>0?1.4:0;
      trees.scale.y=(s.sky==='today'?1.25:1);}
    // Build a broken reflection path from the same roughness map as the street.
    const reflectionMat=new THREE.ShaderMaterial({
      uniforms:{puddles:{value:asRough},intensity:{value:1}},
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      vertexShader:`varying vec2 vUv;
       void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 vUv;uniform sampler2D puddles;uniform float intensity;
       void main(){
        float wet=1.-texture2D(puddles,vUv*vec2(2.,16.)).g;
        float ripple=fract(sin(dot(floor(vUv*vec2(290.,4700.)),vec2(31.4,7.1)))*8912.);
        vec2 pos=vec2(vUv.x*10.-5.,vUv.y*160.-80.);
        float path=0.;
        for(int i=0;i<3;i++){
          vec2 d=(pos-vec2(3.8,-34.+float(i)*30.))/vec2(.62,12.);
          d.x+=(ripple-.5)*.48;
          path+=exp(-dot(d,d));
        }
        gl_FragColor=vec4(1.,.49,.19,intensity*path*(.14+wet)*ripple);
       }`
    });
    const reflections=new THREE.Mesh(road.geometry,reflectionMat);
    reflections.rotation.copy(road.rotation);reflections.position.copy(road.position);
    reflections.position.y+=.004;scene.add(reflections);
    let focal=1,zoom=1,lookPoint=new THREE.Vector3(),initialized=false;
    apply(0);
    return{
      experiment:{name:'Magnification',value:()=>(focal-1)/4,
        format:x=>(1+x*4).toFixed(1)+'×',set:x=>{focal=1+x*4}},
      chapter(i,prev){ch=i;apply(i);shake=0;boomT=-1;if(STEPS[i].boom&&!WI.reduce){boomT=0;if(prev!==-1)ctx.flash(.9);shake=prev===-1?.4:1;}
        const s=STEPS[i];ctx.reads([['Date and time',s.time],['Reactor 4 power',s.power],['People in Pripyat',s.people]]);},
      view(i){view=i;},
      drag(dx,dy){vy-=dx*.003;vp-=dy*.0025;},
      frame(t,dt){
        const s=STEPS[ch],sm=innerWidth<760;
        const pan=WI.motion(ctx.cameraDt,.9);
        yaw+=vy*pan.travel;pitch=WI.clamp(pitch+vp*pan.travel,-.4,.8);vy*=pan.decay;vp*=pan.decay;shake=Math.max(0,shake-dt*.6);
        let eye,tgt;
        if(view===0){eye=new THREE.Vector3(4.2,1.7,8);const a=yaw+.083;tgt=eye.clone().add(new THREE.Vector3(Math.sin(a)*Math.cos(pitch),Math.sin(pitch)+.02,-Math.cos(a)*Math.cos(pitch)));}
        else{const a=yaw*.6;eye=new THREE.Vector3(17+Math.sin(a)*7,31+pitch*10,27);tgt=new THREE.Vector3(0,7,-36);}
        eye.x+=Math.sin(t*51)*shake*shake*.12;
        eye.y+=Math.cos(t*39)*shake*shake*.08;
        const blend=WI.reduce||!initialized?1:1-Math.exp(-ctx.cameraDt*5);
        zoom+=(focal-zoom)*blend;
        cam.position.lerp(eye,blend);
        lookPoint.lerp(tgt,blend);initialized=true;
        reflectionMat.uniforms.intensity.value=lamps[0].L.visible?.68:0;
        cam.zoom=zoom;
        cam.fov=sm?66:50;cam.aspect=innerWidth/innerHeight;cam.lookAt(lookPoint);cam.updateProjectionMatrix();
        const boom=boomT>=0&&ch===2?(boomT+=dt):0;
        const fireI=ch===2&&!WI.reduce?Math.min(1,boom*3)*(1+2*Math.exp(-boom*1.4)):(s.fire||(ch===2?1:0));
        fire.visible=fireI>0;fire.material.opacity=Math.min(1,fireI);const fs=(ch===2?160+340*Math.exp(-boom*.8):120)*(.9+.1*Math.sin(t*9));fire.scale.set(fs,fs,1);
        SU.uGlow.value=fireI*(s.sky==='night'?1:.3);
        hemi.groundColor.setRGB(.13+.25*fireI*(s.sky==='night'?1:0),.1+.08*fireI*(s.sky==='night'?1:0),.07);
        beam.visible=!!s.beam;beam.material.opacity=.55+.15*Math.sin(t*2.3);
        const smoke=ch>=2&&ch<=5;
        puffs.forEach(p=>{p.visible=smoke;if(!smoke)return;const k=(p.userData.k+t*.012)%1;
          p.position.set(R.x+k*k*900+55*k*Math.sin(t*.32+k*6)+Math.sin(k*20+p.userData.k*40)*40*k,R.y+20+k*1300,R.z+Math.cos(k*13)*30*k);const z=70+k*520;
          p.scale.set(z*(1+.24*Math.sin(k*11)),z,1);
          p.material.rotation=p.userData.k*17+k*2.4;
          const lit=s.sky==='night'?Math.max(.06,(1-k)*.85):.5;p.material.color.setRGB(lit,lit*(s.sky==='night'?.58:.95),lit*(s.sky==='night'?.38:.92));p.material.opacity=(1-k)*.7*(ch===2&&!WI.reduce?Math.min(1,boom*.5):1);});
        lamps.forEach((l,i)=>{if(l.L.visible){const fl=1+(i===1?.06*Math.sin(t*31)*Math.sin(t*7):0);l.L.intensity=3.2*fl;}});
        renderer.render(scene,cam);
      },
      stop(){scene.traverse(o=>{if(o.customDepthMaterial)o.customDepthMaterial.dispose();if(o.geometry)o.geometry.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>{['map','normalMap','emissiveMap','roughnessMap'].forEach(k=>m[k]&&m[k].dispose());m.dispose();});}});
        renderer.shadowMap.enabled=false;renderer.toneMapping=THREE.NoToneMapping;renderer.toneMappingExposure=1;}
    };
  }
});
})();
