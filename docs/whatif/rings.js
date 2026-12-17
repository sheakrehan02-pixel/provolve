/* What if Earth had rings like Saturn?  A real Earth with rings modeled on Saturn's, seen from space and from the ground. */
(function(){
function ringD(r){if(r<1.3||r>2.3)return 0;let d=Math.min(1,(r-1.3)/.06)*Math.min(1,(2.3-r)/.06);if(r>1.9&&r<2.02)d*=.08;if(r<1.55)d*=.45;return d;}
const RING_FS=`
varying vec3 vW,vL;uniform vec3 uSun,uSunL;uniform float uFade;
float ringDens(float r){if(r<1.3||r>2.3)return 0.;float d=smoothstep(1.3,1.36,r)*(1.-smoothstep(2.24,2.3,r));
 d*=1.-.92*(smoothstep(1.9,1.93,r)*(1.-smoothstep(1.99,2.02,r)));d*=r<1.55?.45:1.;d*=.78+.22*sin(r*97.)*sin(r*41.);
 d*=.85+.15*sin(r*331.)*sin(r*173.);return d;}
void main(){
 float r=length(vL.xz),d=ringDens(r);if(d<.002)discard;
 vec3 S=normalize(uSun);float ps=dot(vW,S);vec3 perp=vW-ps*S;
 float shadow=ps<0.?mix(.025,1.,smoothstep(.976,1.024,length(perp))):1.;
 float lit=(sign(vL.y+1e-6)==sign(uSunL.y)||abs(uSunL.y)<.02)?1.:.4;
 float band=.5+.5*sin(r*53.+sin(r*80.));
 float detail=1.-smoothstep(.001,.008,fwidth(r));
 float dust=.84+detail*(.12*sin(r*510.)*sin(r*213.)+.06*sin(1214.*r));
 float forward=pow(max(0.,dot(normalize(vW-cameraPosition),S)),8.);
 dust*=1.+.55*forward;
 vec3 c=mix(vec3(.52,.38,.25),vec3(.96,.94,.9),.32+.68*band)*dust*(.19+lit)*shadow;
 c=1.-exp(-c*1.3);
 gl_FragColor=vec4(pow(c,vec3(1./2.2)),d*.92*uFade);
}`;
const DOME_FS=`
varying vec3 vD;uniform vec3 uUp,uSun;uniform float uDay,uMode;
void main(){
 vec3 d=normalize(vD);float h=dot(d,uUp),se=dot(normalize(uSun),uUp),sd=max(dot(d,normalize(uSun)),0.);
 float day=smoothstep(-.12,.12,se);
 vec3 zen=mix(vec3(.004,.008,.02),vec3(.12,.3,.72),day),hor=mix(vec3(.02,.03,.06),vec3(.62,.75,.9),day);
 hor=mix(hor,vec3(1.,.5,.22),(1.-abs(se*4.-.2))*.6*smoothstep(-.2,.1,se)*pow(sd,2.)*step(0.,1.-abs(se*4.-.2)));
 vec3 c=mix(hor,zen,pow(max(h,0.),.45));
 c+=vec3(1.,.9,.7)*pow(sd,180.)*6.*day+vec3(1.,.8,.6)*pow(sd,8.)*.25*day;
 float a=max(day*.97,.0);
 if(h<0.){vec3 g=mix(vec3(.05,.06,.045),vec3(.012,.014,.012),smoothstep(0.,-.3,h));g*=.25+.75*day;
   c=mix(g,hor*.9,exp(-(-h)*40.));a=1.;}
 c=1.-exp(-c*1.4);
 gl_FragColor=vec4(pow(c,vec3(1./2.2)),a);
}`;
WI.register({
  views:['First person','Third person'],defaultView:1,
  id:'rings',q:'What if Earth had rings like Saturn?',t1:'A sky',t2:'with rings',pixel:.8,
  hint:'Drag to look around · scroll for the next chapter',
  credit:'Earth: Solar System Scope, from NASA data (CC BY 4.0) · Milky Way: ESO / S. Brunier (CC BY 4.0) · rings scaled from Saturn’s, 1,900 to 8,300 km up',
  chapters:[
    {h:'A planet with rings',p:'Billions of chunks of ice and rock in a disk thinner than a city block, circling the equator from 1,900 to 8,300 km up.',
     more:'Saturn’s rings are hundreds of thousands of km wide but mostly only about 10 meters thick. Earth’s would sit inside the Roche limit, where tides stop moons from forming, so they would never clump together.'},
    {h:'New York, afternoon',p:'A giant arch hangs across the southern sky, bright white even in daylight. Every day of your life, it would be there.',
     more:'From the northern hemisphere you see the lit north face of the rings. The arch would look different from every city on Earth, so local skylines would include it the way they include mountains.'},
    {h:'Night that isn’t dark',p:'After sunset the rings keep shining, brighter than any full Moon, except where Earth’s own shadow cuts a black gap across them.',
     more:'The gap creeps along the arch through the night as the shadow moves. Astronomers would hate it: the ringlight would wash out most faint stars.'},
    {h:'Winter in the shadow',p:'In winter the Sun sits below the ring plane for your half of the planet, and the rings cast a broad shadow across it. Shorter days get even darker.',
     more:'This ring shadow would make winters at mid latitudes colder and longer, a big change to climate and farming. It moves from hemisphere to hemisphere with the seasons.'},
    {h:'At the equator',p:'Here the rings are edge-on: a hairline drawn straight up and over your head, from east to west.',
     more:'Because the rings are so thin, from the equator they’d almost vanish, which is exactly what Saturn’s rings do when we see them edge-on from Earth.'},
    {h:'Near the poles',p:'Beyond about 64° north or south, the rings never rise above the horizon. Oslo glimpses a sliver. Svalbard sees nothing at all.',
     more:'The inner rings hide first. Head south from the Arctic and the arch would climb out of the southern horizon, wider every day of the trip.'}
  ],
  start(ctx){
    const renderer=ctx.renderer;
    const K=WI.space({clouds:true}),{scene,cam,earth,tilt,EU}=K;
    tilt.rotation.z=.409;EU.uRing.value=1;
    const RU={uSun:{value:new THREE.Vector3()},uSunL:{value:new THREE.Vector3()},uFade:{value:1}};
    const rg=new THREE.RingGeometry(1.3,2.3,512,8);rg.rotateX(-Math.PI/2);
    const ring=new THREE.Mesh(rg,new THREE.ShaderMaterial({uniforms:RU,extensions:{derivatives:true},transparent:true,depthWrite:false,side:THREE.DoubleSide,
      vertexShader:'varying vec3 vW,vL;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:RING_FS}));
    tilt.add(ring);
    const DU={uUp:{value:new THREE.Vector3()},uSun:{value:new THREE.Vector3()},uDay:{value:1},uMode:{value:0}};
    const dome=new THREE.Mesh(new THREE.SphereGeometry(.05,48,32),new THREE.ShaderMaterial({uniforms:DU,side:THREE.BackSide,transparent:true,depthWrite:false,depthTest:false,
      vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',fragmentShader:DOME_FS}));
    dome.renderOrder=-1;scene.add(dome);
    // in ground views the planet under your feet is drawn as dark land
    const groundMat=new THREE.MeshBasicMaterial({color:0x07080a});
    const G=WI_GROUND.make(ctx,'earth',{seed:9,lite:innerWidth<760}),EP=WI_GROUND.presets.earth;
    const earthMat=earth.material;
    K.load().then(()=>ctx.ready());
    cam.near=.00005;cam.updateProjectionMatrix();

    // chapters: kind, sun direction in world, latitude, hour angle (0 = noon), look elevation
    const SH=[
      {k:'space',sun:[-1,.05,.45]},
      {k:'ground',sun:[-1,0,.25],lat:40.7,ha:.75,el:.32},
      {k:'ground',sun:[-1,0,.25],lat:40.7,ha:2.9,el:.38},
      {k:'space2',sun:[1,0,.3]},
      {k:'ground',sun:[0,0,1],lat:.9,ha:-1.1,el:1.25},
      {k:'ground',sun:[-1,0,.3],lat:68,ha:.5,el:.12}
    ];
    let ch=0,tr=1,yaw=0,pitch=0,vy=0,vp=0;
    const from={p:new THREE.Vector3(),q:new THREE.Quaternion()},to={p:new THREE.Vector3(),q:new THREE.Quaternion()};
    const sunNow=new THREE.Vector3(-1,.05,.45).normalize(),sunTo=sunNow.clone();
    const m4=new THREE.Matrix4(),tmp=new THREE.Vector3(),up=new THREE.Vector3();
    let over=null;
    let elevation=null;   // the view the person picked for this chapter
    function pose(i,out){
      let s=SH[i];const nat=s.k==='ground'?0:1,v=over==null?nat:over;
      if(v===1&&s.k==='ground')s={k:'space',sun:s.sun};
      if(v===0&&s.k!=='ground')s={k:'ground',sun:s.sun,lat:40.7,ha:s.k==='space2'?.25:.75,el:.3};
      const sm=innerWidth<760,sun=new THREE.Vector3(...s.sun).normalize();
      if(s.k==='space'||s.k==='space2'){
        const p=s.k==='space'?new THREE.Vector3(sm?.4:1.2,2.2,7.4):new THREE.Vector3(5.4,1.1,4.8);
        const look=s.k==='space'?new THREE.Vector3(sm?.4:-1.5,sm?0:-.1,0):new THREE.Vector3(sm?.2:-1,0,0);
        out.p.copy(p);m4.lookAt(p,look,new THREE.Vector3(0,1,0));out.q.setFromRotationMatrix(m4);out.ground=false;out.g=null;return;
      }
      tilt.updateMatrixWorld();
      const inv=new THREE.Matrix4().copy(tilt.matrixWorld).invert(),sl=sun.clone().transformDirection(inv);
      const lon=Math.atan2(sl.z,sl.x)+s.ha,lat=s.lat*Math.PI/180;
      const pl=new THREE.Vector3(Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon));
      const south=new THREE.Vector3(Math.sin(lat)*Math.cos(lon),-Math.cos(lat),Math.sin(lat)*Math.sin(lon));
      const east=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),pl).normalize();
      const fwdL=(s.lat<5?east:south).clone().multiplyScalar(Math.cos(s.el)).addScaledVector(pl,Math.sin(s.el));
      const pw=pl.clone().multiplyScalar(1.00012).applyMatrix4(tilt.matrixWorld),fw=fwdL.transformDirection(tilt.matrixWorld),uw=pl.clone().transformDirection(tilt.matrixWorld);
      out.p.copy(pw);m4.lookAt(pw,pw.clone().add(fw),uw);out.q.setFromRotationMatrix(m4);out.ground=true;out.up=uw;
      // the same place as a local frame for the ground view: x east, y up, z south
      const loc=v=>new THREE.Vector3(v.dot(east),v.dot(pl),v.dot(south));
      out.g={basis:new THREE.Matrix3().set(east.x,east.y,east.z,pl.x,pl.y,pl.z,south.x,south.y,south.z)
        .multiply(new THREE.Matrix3().setFromMatrix4(inv)),sun:loc(sl).normalize(),axis:loc(new THREE.Vector3(0,1,0)).normalize(),fwd:s.lat<5?new THREE.Vector3(Math.cos(s.el),Math.sin(s.el),0):new THREE.Vector3(0,Math.sin(s.el),Math.cos(s.el)),north:s.lat>=0};
    }
    function go(i,instant){
      from.p.copy(cam.position);from.q.copy(cam.quaternion);pose(i,to);sunTo.set(...SH[i].sun).normalize();
      tr=instant?1:0;if(instant){cam.position.copy(to.p);cam.quaternion.copy(to.q);sunNow.copy(sunTo);}
      vy=vp=yaw=pitch=0;
    }
    go(0,true);
    return{
      experiment:{name:'Sun angle',value:()=>elevation??(.5+Math.asin(sunNow.y)/Math.PI),
        format:x=>Math.round(x*180-90)+'°',
        set:x=>{
          elevation=x;
          const angle=(x-.5)*Math.PI,az=Math.atan2(sunTo.z,sunTo.x);
          sunTo.set(Math.cos(angle)*Math.cos(az),Math.sin(angle),Math.cos(angle)*Math.sin(az));
          const basis=to.g?.basis;
          if(basis)to.g.sun.copy(sunTo).applyMatrix3(basis);
        }},
      chapter(i,prev){elevation=null;ch=i;over=null;ctx.setView(SH[i].k==='ground'?0:1);go(i,prev<0);},
      view(v){if(over===null&&v===(to.ground?0:1))return;elevation=null;over=v;go(ch,false);},
      drag(dx,dy){vy-=dx*.003;vp-=dy*.003;},
      resize(){pose(ch,to);if(tr>=1){cam.position.copy(to.p);cam.quaternion.copy(to.q);}},
      frame(t,dt){
        if(tr<1){tr=WI.reduce?1:Math.min(1,tr+ctx.cameraDt/3.2);}
        const e=WI.ease(tr);
        // fly: arc out to space and back down when going ground to ground
        const g0=from.p.length()<1.01,g1=to.ground;
        const p=from.p.clone().lerp(to.p,e);
        if(tr<1){
          // Great-circle flight avoids cutting through Earth on long transfers.
          const a=from.p.clone().normalize(),b=to.p.clone().normalize();
          const arc=new THREE.Quaternion().setFromUnitVectors(a,b);
          const radius=WI.lerp(from.p.length(),to.p.length(),e);
          p.copy(a).applyQuaternion(new THREE.Quaternion().slerp(arc,e))
            .multiplyScalar(radius+Math.sin(e*Math.PI)*(g0&&g1?2.4:.48));
        }
        cam.position.copy(p);cam.quaternion.copy(from.q).slerp(to.q,e);
        const pan=WI.motion(ctx.cameraDt,.9);
        yaw+=vy*pan.travel;pitch=WI.clamp(pitch+vp*pan.travel,-.9,.9);vy*=pan.decay;vp*=pan.decay;
        cam.rotateY(yaw);cam.rotateX(pitch);
        sunNow.lerp(sunTo,1-Math.exp(-ctx.cameraDt*3)).normalize();
        const onGround=cam.position.length()<1.02;
        earth.material=onGround?groundMat:earthMat;
        const fv=WI.lerp(innerWidth<760?78:64,34,WI.smooth(1,2.4,p.length()));cam.fov=fv;
        dome.visible=onGround;dome.position.copy(cam.position);
        up.copy(cam.position).normalize();DU.uUp.value.copy(up);DU.uSun.value.copy(sunNow);
        earth.rotation.y=t*.02*WI.smooth(1.01,3.8,p.length());
        RU.uFade.value=1;
        K.setSun(sunNow,1);
        RU.uSun.value.copy(sunNow);tilt.updateMatrixWorld();
        RU.uSunL.value.copy(sunNow).transformDirection(new THREE.Matrix4().copy(tilt.matrixWorld).invert());
        K.sun.visible=!onGround;
        const landed=to.ground&&tr>=1&&to.g;

        if(landed){   // standing on a generated landscape, with the rings computed in the sky
          const Gp=to.g,sun=Gp.sun,day=WI.smooth(-.12,.12,sun.y),SU=G.SU;
          // does the ring plane shade the Sun right here?
          let shade=1;{const C=new THREE.Vector3(0,-1,0),dn=sun.dot(Gp.axis);if(Math.abs(dn)>1e-5){const tt=C.dot(Gp.axis)/dn;if(tt>0){const r=sun.clone().multiplyScalar(tt).sub(C).length();
            shade=1-ringD(r)*.85;}}}
          G.setSun(sun,WI.smooth(-.02,.08,sun.y)*shade);
          SU.uAxis.value.copy(Gp.axis);SU.uRings.value=1;SU.uRingLit.value=Math.sign(sun.dot(Gp.axis))===(Gp.north?1:-1)?1:.35;
          const k=Math.max(day,.02);G.setSky(EP.skyZ.map(v=>v*k),EP.skyH.map(v=>v*k),EP.fog.map(v=>v*k));
          SU.uStars.value=1-day;SU.uClouds.value=.55*day;G.hemi.intensity=EP.hemi*(.05+.95*day)+.08*(1-day);
          renderer.toneMappingExposure=EP.expo*(1+(1-day)*1.6);
          const f=Gp.fwd.clone(),fw=new THREE.Vector3();
          fw.copy(f).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);const pa=Math.asin(WI.clamp(fw.y,-1,1))+pitch;const hz=Math.hypot(fw.x,fw.z)||1;
          const dir=new THREE.Vector3(fw.x/hz*Math.cos(pa),Math.sin(pa),fw.z/hz*Math.cos(pa));
          const eye=new THREE.Vector3(0,1.7,0);G.render(t,eye,eye.clone().add(dir),innerWidth<760?78:64);
        }
        else{renderer.toneMappingExposure=1;K.frame(t);}
        const s=SH[ch],gv=cam.position.length()<1.02;
        ctx.reads(gv&&s.k==='ground'?[['Where you are',s.lat<5?'The equator':s.lat>60?'68° N, the Arctic':'New York, 40.7° N'],['Local time',s.ha>2?'Midnight':s.lat<5?'Morning':'3 PM']]
          :[['Ring width','6,400 km'],['Ring thickness','about 10 m']]);
      },
      stop(){earth.material=earthMat;groundMat.dispose();G.dispose();K.dispose();}
    };
  }
});
})();
