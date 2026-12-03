/* What if we were 4D beings?  Real 4D geometry, sliced and projected into our space. */
(function(){
const GLASS_FS=`varying vec3 vN,vW;uniform vec3 uCol;uniform float uA;
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(N,V)),2.2);
 vec3 c=uCol*(.08+f*1.4)+vec3(1.)*pow(max(dot(reflect(-V,N),normalize(vec3(.4,.8,.3))),0.),40.)*.6;gl_FragColor=vec4(c*uA,1.);}`;
const GLASS_VS='varying vec3 vN,vW;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
WI.register({
  id:'fourd',q:'What if we were 4D beings?',t1:'Beings from',t2:'the fourth dimension',pixel:1,
  hint:'Drag to turn it · scroll for the next chapter',
  credit:'Milky Way: ESO / S. Brunier (CC BY 4.0) · 4D shapes drawn as their real 3D slices and projections',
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
    const K=WI.space({clouds:false}),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1,.01,500);
    scene.add(K.sky);K.SU.uBright.value=.7;K.load().then(()=>ctx.ready());
    const root=new THREE.Group();scene.add(root);
    const add=m=>{root.add(m);return m;};
    const glow=(c,o)=>WI.addBlend(new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o==null?1:o}));
    const glass=c=>{const m=new THREE.ShaderMaterial({uniforms:{uCol:{value:new THREE.Color(c)},uA:{value:1}},vertexShader:GLASS_VS,fragmentShader:GLASS_FS});return WI.addBlend(m);};
    const G={};
    // 0. Flatland
    G.flat=new THREE.Group();
    const grid=new THREE.GridHelper(8,32,0x4466aa,0x223355);grid.material.transparent=true;grid.material.opacity=.45;G.flat.add(grid);
    const sheet=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.MeshBasicMaterial({color:0x0a1430,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false}));sheet.rotation.x=-Math.PI/2;G.flat.add(sheet);
    const ball=new THREE.Mesh(new THREE.SphereGeometry(1,64,48),glass(0x88bbff));G.flat.add(ball);
    const ringF=new THREE.Mesh(new THREE.TorusGeometry(1,.025,12,128),glow(0xffa860));ringF.rotation.x=Math.PI/2;G.flat.add(ringF);
    const disc=new THREE.Mesh(new THREE.CircleGeometry(1,96),glow(0xff7a30,.25));disc.rotation.x=-Math.PI/2;G.flat.add(disc);
    add(G.flat);
    // 1. the 4D ball
    G.hyper=new THREE.Group();const hs=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),glass(0xffb070));G.hyper.add(hs);
    const core=new THREE.Mesh(new THREE.SphereGeometry(.3,32,24),glow(0xffd0a0,.25));G.hyper.add(core);add(G.hyper);
    // 2. tesseract
    G.tess=new THREE.Group();
    const V4=[];for(let i=0;i<16;i++)V4.push([i&1?1:-1,i&2?1:-1,i&4?1:-1,i&8?1:-1]);
    const E=[];for(let i=0;i<16;i++)for(let j=i+1;j<16;j++){const d=i^j;if(d&&!(d&(d-1)))E.push([i,j,Math.log2(d)]);}
    const rod=new THREE.CylinderGeometry(1,1,1,10,1,true);
    const rods=E.map(e=>{const m=new THREE.Mesh(rod,glow(e[2]===3?0xffa860:0x8fbcff,.9));G.tess.add(m);return m;});
    const knots=V4.map(()=>{const s=new THREE.Mesh(new THREE.SphereGeometry(.045,16,12),glow(0xffffff,.9));G.tess.add(s);return s;});
    add(G.tess);
    // 3. the safe
    G.safe=new THREE.Group();
    const box=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2,2,2)),new THREE.LineBasicMaterial({color:0xd8b070}));G.safe.add(box);
    const walls=new THREE.Mesh(new THREE.BoxGeometry(2,2,2),new THREE.MeshBasicMaterial({color:0x2a2010,transparent:true,opacity:.35,depthWrite:false}));G.safe.add(walls);
    const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.35,0),glass(0x7fe0ff));G.safe.add(gem);add(G.safe);
    // 4. mirror twin: an L of four cubes, one marked
    G.mir=new THREE.Group();const cubes=[[0,0,0],[0,1,0],[0,2,0],[1,0,0],[0,0,1]].map((p,i)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.92,.92,.92),glass(i===3?0xffa860:0x8fbcff));m.userData.p=p;G.mir.add(m);return m;});add(G.mir);
    // 5. orbits in 4D
    G.orb=new THREE.Group();const star=new THREE.Mesh(new THREE.SphereGeometry(.35,48,32),glow(0xffd9a0));G.orb.add(star);
    const halo=new THREE.Sprite(WI.addBlend(new THREE.SpriteMaterial({map:WI.glowTex([[0,'rgba(255,210,150,.9)'],[.3,'rgba(255,160,80,.2)'],[1,'rgba(0,0,0,0)']])})));halo.scale.set(2.2,2.2,1);G.orb.add(halo);
    const planet=new THREE.Mesh(new THREE.SphereGeometry(.09,24,16),glow(0x8fbcff));G.orb.add(planet);
    const TR=400,trailG=new THREE.BufferGeometry();trailG.setAttribute('position',new THREE.BufferAttribute(new Float32Array(TR*3),3));
    const trail=new THREE.Line(trailG,glow(0x8fbcff,.5));G.orb.add(trail);add(G.orb);
    const KEY=['flat','hyper','tess','safe','mir','orb'];
    let ch=0,ct=0,yaw=.4,pitch=.35,vy=0,vp=0,fade=1,orbit={r:2.4,a:0,vr:0,va:.62,n:0,hist:[]};
    const up=new THREE.Vector3(0,1,0),pa=new THREE.Vector3();
    function edge(m,a,b,r){pa.copy(b).sub(a);const l=pa.length();m.position.copy(a).add(b).multiplyScalar(.5);m.scale.set(r,l,r);m.quaternion.setFromUnitVectors(up,pa.normalize());}
    function resetOrbit(){orbit={r:2.4,a:0,vr:0,va:.62,n:0,hist:[]};}
    return{
      chapter(i){ch=i;ct=0;fade=0;resetOrbit();},
      drag(dx,dy){vy+=dx*.004;vp+=dy*.003;},
      frame(t,dt,cht){
        const sm=innerWidth<760;ct+=dt;fade=Math.min(1,fade+dt*1.2);
        cam.aspect=innerWidth/innerHeight;cam.fov=sm?52:36;cam.updateProjectionMatrix();
        yaw+=vy+dt*.06;pitch=WI.clamp(pitch+vp,-.4,1.2);vy*=.92;vp*=.9;
        const D=ch===2?7:ch===5?8:7.5,cx=0,cy=0;
        if(sm)cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*.1,innerWidth,innerHeight);else cam.setViewOffset(innerWidth,innerHeight,-innerWidth*.2,0,innerWidth,innerHeight);
        cam.position.set(cx+D*Math.sin(yaw)*Math.cos(pitch),cy+D*Math.sin(pitch),D*Math.cos(yaw)*Math.cos(pitch));cam.lookAt(cx,cy,0);
        root.position.set(cx,cy,0);
        KEY.forEach((k,i)=>{G[k].visible=i===ch;});
        const loop=(ct%7)/7;
        if(ch===0){const y=1.5-3*loop;ball.position.y=y;const r=Math.sqrt(Math.max(0,1-y*y));ringF.scale.setScalar(Math.max(.001,r));disc.scale.setScalar(Math.max(.001,r));ringF.visible=disc.visible=r>0.01;}
        if(ch===1){const w=1.25-2.5*loop,r=Math.sqrt(Math.max(0,1.1-w*w));hs.scale.setScalar(Math.max(.001,r*1.3));hs.visible=r>.01;core.scale.setScalar(Math.max(.001,r));hs.material.uniforms.uA.value=fade;}
        if(ch===2||ch===3){
          if(ch===2){const a=t*.45,b=t*.27;
            const P=V4.map(v=>{let[x,y,z,w]=v;let c=Math.cos(a),s=Math.sin(a);[x,w]=[x*c-w*s,x*s+w*c];c=Math.cos(b);s=Math.sin(b);[y,w]=[y*c-w*s,y*s+w*c];
              const k=1.9/(3.2-w);return new THREE.Vector3(x*k,y*k,z*k);});
            E.forEach((e,i)=>edge(rods[i],P[e[0]],P[e[1]],.018));P.forEach((p,i)=>knots[i].position.copy(p));G.tess.rotation.y=t*.08;}
          else{ // jewel leaves through the fourth direction: its slice in our space shrinks to nothing, then returns outside the safe
            const k=(ct%8)/8,w=k<.4?k/.4:k<.6?1:1-(k-.6)/.4,out=k>=.5;
            const s=Math.sqrt(Math.max(0,1-w*w));gem.scale.setScalar(Math.max(.001,s));gem.visible=s>.01;
            gem.position.set(out?2.6:0,out?.2:0,0);gem.rotation.y=t;}
        }
        if(ch===4){const a=(ct%8)/8*Math.PI*2,c=Math.cos(a);cubes.forEach(m=>{const p=m.userData.p;m.position.set((p[0]-.3)*c,p[1]-1,p[2]-.3);m.scale.set(Math.max(.02,Math.abs(c))*1,1,1);});}
        if(ch===5){ // inverse-cube gravity: a tiny nudge and the orbit unravels
          const GM=.62*.62*Math.pow(2.4,4)*1.04,s=Math.min(dt,.03),sub=6;
          for(let k=0;k<sub;k++){const h=s/sub,acc=-GM/Math.pow(orbit.r,3)+orbit.r*orbit.va*orbit.va;orbit.vr+=acc*h;const L=orbit.r*orbit.r*orbit.va;orbit.r+=orbit.vr*h;orbit.va=L/(orbit.r*orbit.r);orbit.a+=orbit.va*h;}
          if(orbit.r<.38||orbit.r>6)resetOrbit();
          planet.position.set(orbit.r*Math.cos(orbit.a),0,orbit.r*Math.sin(orbit.a));
          orbit.hist.push(planet.position.clone());if(orbit.hist.length>TR)orbit.hist.shift();
          const arr=trailG.attributes.position.array;orbit.hist.forEach((p,i)=>{arr[i*3]=p.x;arr[i*3+1]=p.y;arr[i*3+2]=p.z;});trailG.setDrawRange(0,orbit.hist.length);trailG.attributes.position.needsUpdate=true;}
        ctx.reads(ch===5?[['Gravity falls off as','1 / distance³']]:ch===2?[['Corners','16'],['Edges','32']]:[['Dimensions of space',ch===0?'2':ch===4?'4 (one in, one out)':'4']]);
        renderer.render(scene,cam);
      },
      stop(){scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}
    };
  }
});
})();
