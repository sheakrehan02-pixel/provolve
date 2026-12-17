/* What if we were 4D beings?  Real 4D geometry, sliced and projected into our space. */
(function(){
const GLASS_FS=`varying vec3 vN,vW;uniform vec3 uCol;uniform float uA;
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(N,V)),2.2);
 vec3 c=uCol*(.08+f*1.4)+vec3(1.)*pow(max(dot(reflect(-V,N),normalize(vec3(.4,.8,.3))),0.),40.)*.6;gl_FragColor=vec4(c*uA,1.);}`;
const GLASS_VS='varying vec3 vN,vW;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
WI.register({
  id:'fourd',q:'What if we were 4D beings?',t1:'Beings from',t2:'the fourth dimension',pixel:1,
  hint:'Drag to walk around it · scroll for the next chapter',
  credit:'A studio built live · 4D shapes drawn as their real 3D slices and projections',
  chapters:[
    {h:'Life in Flatland',p:'Picture beings living on a flat sheet with no up. When a ball passes through their world, they see a circle appear from nothing, grow, shrink and vanish.',
     more:'Edwin Abbott wrote about this in his 1884 novel Flatland. A Flatlander can only ever see slices of the ball, never the ball itself.'},
    {h:'A visitor from 4D',p:'A ball from the fourth dimension passing through our space would look the same, one step up: a sphere appearing out of thin air, swelling, shrinking, gone.',
     more:'We would only ever see the 3D slice of it that happens to be in our space at each moment, just like the Flatlanders and their circle.'},
    {h:'The tesseract',p:'This is the shadow a 4D cube casts into our space. As it turns through the fourth direction, the inner cube seems to swap places with the outer one.',
     more:'Nothing is really stretching. A cube’s shadow on a wall distorts the same way as the cube turns. A tesseract has 16 corners, 32 edges and 8 cubes for faces.'},
    {h:'Nothing is locked',p:'To a 4D being our safes are wide open, on a side we can’t point to. They lift the jewel out through the fourth direction, and the door never moves.',
     more:'For the same reason, a 4D surgeon could operate without cutting skin, and a 4D being could see every room of your house at once, inside and out.'},
    {h:'Your mirror twin',p:'Turn a shape through the fourth dimension and it comes back as its own mirror image. Do it to you, and your heart ends up on your right.',
     more:'In 3D you can flip a flat paper cutout of a hand by turning it over through the third dimension. Turning through the fourth does the same trick to solid things.'},
    {h:'No stable orbits',p:'With four dimensions of space, gravity would fade with the cube of distance. Planets couldn’t settle into orbits. They would spiral in or fly away.',
     more:'Paul Ehrenfest showed this in 1917: stable orbits, and stable atoms, only work in three dimensions of space. It may be part of why we live in three.'}
  ],
  start(ctx){
    const renderer=ctx.renderer;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
    const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1,.05,200);
    scene.background=new THREE.Color(0x0d0c0b);scene.fog=new THREE.Fog(0x0d0c0b,14,34);
    // a quiet studio: soft reflections from big light panels
    const pm=new THREE.PMREMGenerator(renderer),es=new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.SphereGeometry(20,32,16),new THREE.MeshBasicMaterial({color:0x151311,side:THREE.BackSide})));
    [[0,9,0,14,14,1.6],[-9,4,4,6,9,1.1],[9,4,-3,6,9,.7]].forEach(([x,y,z,w,h,k])=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(k,k*.96,k*.9),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,1,0);es.add(m);});
    const env=pm.fromScene(es,.04).texture;scene.environment=env;
    // floor that curves up into the back wall, like a photo studio
    const floor=new THREE.Mesh(new THREE.CircleGeometry(30,96),new THREE.MeshStandardMaterial({color:0x16202d,roughness:.24,metalness:.38}));
    floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
    const cove=new THREE.Mesh(new THREE.CylinderGeometry(16,16,24,96,1,true,Math.PI*.15,Math.PI*1.7),new THREE.MeshStandardMaterial({color:0x1a1816,roughness:.9,side:THREE.BackSide}));
    cove.position.y=12;cove.receiveShadow=true;scene.add(cove);
    const key=new THREE.SpotLight(0xfff1e0,2.1,40,.6,.75,1);key.position.set(5,9,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0003;key.shadow.radius=6;scene.add(key,key.target);
    const rim=new THREE.SpotLight(0x9fc0ff,1.3,40,.6,.8,1);rim.position.set(-6,6,-6);scene.add(rim,rim.target);
    scene.add(new THREE.HemisphereLight(0x2a2a30,0x0b0a09,.35));renderer.toneMappingExposure=.85;
    const root=new THREE.Group();scene.add(root);
    const glassM=c=>new THREE.MeshPhysicalMaterial({color:c,roughness:.05,metalness:0,transmission:.92,thickness:.6,ior:1.45,transparent:true,envMapIntensity:1.3,clearcoat:1});
    const glowM=(c,k)=>new THREE.MeshStandardMaterial({color:0x111111,emissive:c,emissiveIntensity:k==null?2.4:k,roughness:.4});
    const G={};
    // 0. Flatland is the floor itself: a ball passes down through it
    G.flat=new THREE.Group();
    const sheet=new THREE.Mesh(new THREE.CircleGeometry(3.4,96),new THREE.MeshStandardMaterial({color:0x0c1626,roughness:.3,metalness:.1,emissive:0x071226,emissiveIntensity:.5}));
    sheet.rotation.x=-Math.PI/2;sheet.position.y=.004;sheet.receiveShadow=true;G.flat.add(sheet);
    const lines=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CircleGeometry(3.4,96)),new THREE.LineBasicMaterial({color:0x4d7fd0}));lines.rotation.x=-Math.PI/2;lines.position.y=.006;G.flat.add(lines);
    const ball=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),glassM(0xcfe2ff));ball.castShadow=true;G.flat.add(ball);
    const slice=new THREE.Mesh(new THREE.RingGeometry(.96,1,128),new THREE.MeshBasicMaterial({color:0xffa860,toneMapped:false}));slice.rotation.x=-Math.PI/2;slice.position.y=.01;G.flat.add(slice);
    const sliceFill=new THREE.Mesh(new THREE.CircleGeometry(1,96),new THREE.MeshBasicMaterial({color:0xff7a30,transparent:true,opacity:.22,toneMapped:false}));sliceFill.rotation.x=-Math.PI/2;sliceFill.position.y=.008;G.flat.add(sliceFill);
    root.add(G.flat);
    // 1. a ball from 4D: grows out of a point on the floor, swells, shrinks away
    G.hyper=new THREE.Group();const hs=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),glassM(0xffc79a));hs.castShadow=true;G.hyper.add(hs);
    const hcore=new THREE.Mesh(new THREE.SphereGeometry(.18,32,24),glowM(0xffa860,3));G.hyper.add(hcore);root.add(G.hyper);
    // 2. the tesseract, turning above a stone plinth
    G.tess=new THREE.Group();
    const plinth=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.4,.8,64),new THREE.MeshStandardMaterial({color:0x1f1d1b,roughness:.6}));plinth.position.y=.4;plinth.castShadow=plinth.receiveShadow=true;G.tess.add(plinth);
    const V4=[];for(let i=0;i<16;i++)V4.push([i&1?1:-1,i&2?1:-1,i&4?1:-1,i&8?1:-1]);
    const E=[];for(let i=0;i<16;i++)for(let j=i+1;j<16;j++){const d=i^j;if(d&&!(d&(d-1)))E.push([i,j,Math.log2(d)]);}
    const rod=new THREE.CylinderGeometry(1,1,1,16,1,true);
    const metal=new THREE.MeshStandardMaterial({color:0x83bce7,roughness:.24,metalness:.83}),warm=new THREE.MeshStandardMaterial({color:0xff9c59,roughness:.18,metalness:.77,emissive:0x572404});
    const rods=E.map(e=>{const m=new THREE.Mesh(rod,e[2]===3?warm:metal);m.castShadow=true;G.tess.add(m);return m;});
    const knots=V4.map(()=>{const k=new THREE.Mesh(new THREE.SphereGeometry(.059,32,20),warm);k.castShadow=true;G.tess.add(k);return k;});
    // Project the six faces of one cubic cell with the same rotation as its edges.
    const cellGeometry=new THREE.BufferGeometry();
    const vertices=new THREE.BufferAttribute(new Float32Array(24),3);
    cellGeometry.setAttribute('position',vertices);
    cellGeometry.setIndex([0,1,3,0,3,2,4,6,7,4,7,5,0,4,5,0,5,1,2,3,7,2,7,6,0,2,6,0,6,4,1,5,7,1,7,3]);
    const cell=new THREE.Mesh(cellGeometry,new THREE.MeshPhysicalMaterial({
      color:0x77cfff,roughness:.18,metalness:.24,transparent:true,
      opacity:.23,depthWrite:false,side:THREE.DoubleSide,flatShading:true
    }));
    cell.frustumCulled=false;
    G.tess.add(cell);
    root.add(G.tess);
    // 3. a locked glass safe with a jewel inside
    G.safe=new THREE.Group();
    const frameM=new THREE.MeshStandardMaterial({color:0x2a2a2c,roughness:.35,metalness:.9});
    const box=new THREE.Mesh(new THREE.BoxGeometry(1.8,1.8,1.8),glassM(0xdfe6ee));box.position.y=.9;G.safe.add(box);
    const fr=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.82,1.82,1.82)),new THREE.LineBasicMaterial({color:0x8a8a8e}));fr.position.y=.9;G.safe.add(fr);
    const base=new THREE.Mesh(new THREE.BoxGeometry(2,.12,2),frameM);base.position.y=.06;base.castShadow=base.receiveShadow=true;G.safe.add(base);
    
    const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.32,0),new THREE.MeshPhysicalMaterial({color:0x7fe0ff,roughness:0,metalness:0,transmission:.8,thickness:.4,ior:2.4,clearcoat:1,emissive:0x0a3040,emissiveIntensity:.6}));gem.castShadow=true;G.safe.add(gem);
    root.add(G.safe);
    // 4. a shape and its mirror twin
    G.mir=new THREE.Group();
    const blk=new THREE.BoxGeometry(.9,.9,.9);const cubeM=new THREE.MeshStandardMaterial({color:0x8d96a3,roughness:.35,metalness:.1}),markM=new THREE.MeshStandardMaterial({color:0xc76a32,roughness:.35});
    const cubes=[[0,0,0],[0,1,0],[0,2,0],[1,0,0],[0,0,1]].map((p,i)=>{const m=new THREE.Mesh(blk,i===3?markM:cubeM);m.castShadow=m.receiveShadow=true;m.userData.p=p;G.mir.add(m);return m;});root.add(G.mir);
    // 5. orbits: a little lamp of a star on a stand, a planet that can't hold its orbit
    G.orb=new THREE.Group();
    const stand=new THREE.Mesh(new THREE.CylinderGeometry(.04,.06,1.6,16),frameM);stand.position.y=.8;stand.castShadow=true;G.orb.add(stand);
    const foot=new THREE.Mesh(new THREE.CylinderGeometry(.5,.55,.08,48),frameM);foot.position.y=.04;foot.castShadow=foot.receiveShadow=true;G.orb.add(foot);
    const star=new THREE.Mesh(new THREE.SphereGeometry(.32,48,32),glowM(0xffcf8a,4));star.position.y=1.9;G.orb.add(star);
    const starL=new THREE.PointLight(0xffc88a,6,12,1.5);starL.position.y=1.9;starL.castShadow=true;G.orb.add(starL);
    const planet=new THREE.Mesh(new THREE.SphereGeometry(.12,32,24),new THREE.MeshStandardMaterial({color:0x6f9fd8,roughness:.5}));planet.castShadow=true;G.orb.add(planet);
    const TRL=420,trailG=new THREE.BufferGeometry();trailG.setAttribute('position',new THREE.BufferAttribute(new Float32Array(TRL*3),3));
    const trail=new THREE.Line(trailG,new THREE.LineBasicMaterial({color:0x8fbcff,transparent:true,opacity:.6}));G.orb.add(trail);root.add(G.orb);
    const KEY=['flat','hyper','tess','safe','mir','orb'];
    setTimeout(()=>ctx.ready(),150);
    let ch=0,ct=0,yaw=.5,pitch=.32,vy=0,vp=0,orbit;
    const up=new THREE.Vector3(0,1,0),pa=new THREE.Vector3();
    function edge(m,a,b,r){pa.copy(b).sub(a);const l=pa.length();m.position.copy(a).add(b).multiplyScalar(.5);m.scale.set(r,l,r);m.quaternion.setFromUnitVectors(up,pa.normalize());}
    function resetOrbit(){orbit={r:1.6,a:0,vr:0,va:.9,hist:[]};}resetOrbit();
    let phase=0;
    return{
      get experiment(){
        if(ch===5)return null;
        return {name:ch===2?'4D rotation':'Cycle',value:()=>phase,
          format:x=>ch===2?Math.round(x*360)+'°':Math.round(x*100)+'%',
          set:x=>{ct=x*(ch===2?Math.PI*2/.45:8);phase=x}};
      },
      chapter(i){ch=i;ct=phase=0;resetOrbit();},
      drag(dx,dy){vy-=dx*.004;vp+=dy*.003;},
      frame(t,dt){
        const sm=innerWidth<760;ct+=dt;
        cam.aspect=innerWidth/innerHeight;cam.fov=sm?50:34;
        const h=WI.motion(ctx.cameraDt,.92),v=WI.motion(ctx.cameraDt,.9);
        yaw+=vy*h.travel+(WI.reduce?0:dt*.05);pitch=WI.clamp(pitch+vp*v.travel,.08,1.1);vy*=h.decay;vp*=v.decay;
        const D=ch===5?10.5:9.6,ty=ch===2?1.7:1;
        cam.position.set(D*Math.sin(yaw)*Math.cos(pitch),ty+D*Math.sin(pitch),D*Math.cos(yaw)*Math.cos(pitch));cam.lookAt(0,ty,0);
        if(sm)cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*.1,innerWidth,innerHeight);else cam.setViewOffset(innerWidth,innerHeight,-innerWidth*.2,0,innerWidth,innerHeight);
        cam.updateProjectionMatrix();
        key.target.position.set(0,.8,0);rim.target.position.set(0,1,0);
        KEY.forEach((k,i)=>{G[k].visible=i===ch;});
        const loop=(ct%8)/8;
        phase=ch===2?(ct*.45/(Math.PI*2))%1:loop;
        if(ch===0){const y=1.4-2.8*loop;ball.position.y=y;const r=Math.sqrt(Math.max(0,1-y*y));slice.visible=sliceFill.visible=r>.01;slice.scale.setScalar(Math.max(.001,r));sliceFill.scale.setScalar(Math.max(.001,r));}
        if(ch===1){const w=1.2-2.4*loop,r=Math.sqrt(Math.max(0,1-w*w))*1.1;hs.visible=hcore.visible=r>.01;hs.scale.setScalar(Math.max(.001,r));hs.position.y=r;hcore.position.y=r;hcore.scale.setScalar(Math.max(.001,r));}
        if(ch===2){const a=ct*.45,b=ct*.27;
          const P=V4.map(v=>{let[x,y,z,w]=v;let c=Math.cos(a),s=Math.sin(a);[x,w]=[x*c-w*s,x*s+w*c];c=Math.cos(b);s=Math.sin(b);[y,w]=[y*c-w*s,y*s+w*c];
            const k=.85/(3.2-w);return new THREE.Vector3(x*k*1.9,y*k*1.9+1.85,z*k*1.9);});
          for(let i=0;i<8;i++)vertices.setXYZ(i,P[i].x,P[i].y,P[i].z);
          vertices.needsUpdate=true;
          cellGeometry.computeVertexNormals();
          E.forEach((e,i)=>edge(rods[i],P[e[0]],P[e[1]],.022));P.forEach((p,i)=>knots[i].position.copy(p));}
        if(ch===3){const k=(ct%8)/8,w=k<.4?k/.4:k<.6?1:1-(k-.6)/.4,out=k>=.5,s=Math.sqrt(Math.max(0,1-w*w));
          gem.visible=s>.01;gem.scale.setScalar(Math.max(.001,s));gem.position.set(out?2.1:0,out?.32*s:.9,out?.4:0);gem.rotation.y=t*.8;}
        if(ch===4){const a=(ct%8)/8*Math.PI*2,c=Math.cos(a);cubes.forEach(m=>{const p=m.userData.p;m.position.set((p[0]-.3)*c,p[1]+.45,p[2]-.3);m.scale.set(Math.max(.02,Math.abs(c)),1,1);});}
        if(ch===5){const GM=.9*.9*Math.pow(1.6,4)*1.03,steps=Math.max(1,Math.ceil(dt/.004)),h=dt/steps;
          for(let k=0;k<steps;k++){const acc=-GM/Math.pow(orbit.r,3)+orbit.r*orbit.va*orbit.va;orbit.vr+=acc*h;const L=orbit.r*orbit.r*orbit.va;orbit.r+=orbit.vr*h;orbit.va=L/(orbit.r*orbit.r);orbit.a+=orbit.va*h;}
          if(orbit.r<.36)resetOrbit();
          planet.position.set(orbit.r*Math.cos(orbit.a),1.9,orbit.r*Math.sin(orbit.a));
          if(dt>0)orbit.hist.push(planet.position.clone());if(orbit.hist.length>TRL)orbit.hist.shift();
          const arr=trailG.attributes.position.array;orbit.hist.forEach((p,i)=>{arr[i*3]=p.x;arr[i*3+1]=p.y;arr[i*3+2]=p.z;});trailG.setDrawRange(0,orbit.hist.length);trailG.attributes.position.needsUpdate=true;}
        ctx.reads(ch===5?[['Gravity falls off as','1 / distance³']]:ch===2?[['Corners','16'],['Edges','32']]:[['Dimensions of space',ch===0?'2 (the floor)':ch===4?'4 (one in, one out)':'4']]);
        renderer.render(scene,cam);
      },
      stop(){cam.clearViewOffset();env.dispose();pm.dispose();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});
        renderer.shadowMap.enabled=false;renderer.toneMapping=THREE.NoToneMapping;}
    };
  }
});
})();
