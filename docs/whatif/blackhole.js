/* What if you fell into a black hole?
   Every pixel is a ray of light traced backwards through curved space (Schwarzschild),
   over ESO's real 360° photograph of the Milky Way. */
(function(){
const FS=`
precision highp float;
uniform vec2 uRes,uShift;uniform vec3 uCam;uniform mat3 uRot,uGal;
uniform float uFocal,uLens,uTime,uInside,uEnd,uHasSky,uFade;
uniform sampler2D uSky;
#define PI 3.14159265
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 sky(vec3 d){
 d=uGal*d;
 if(uHasSky>.5){
  float u=atan(d.z,d.x)/(2.*PI)+.5,v=asin(clamp(d.y,-1.,1.))/PI+.5;
  vec3 c=texture2D(uSky,vec2(u,v)).rgb;return c*c*1.25;
 }
 vec3 p=d*260.,id=floor(p);float h=hash(id);vec3 c=vec3(0.);
 if(h>.993)c=vec3(1.,.95,.9)*pow(max(0.,1.-length(fract(p)-.5)*2.4),3.)*4.;
 float band=exp(-pow(d.y*3.5,2.));c+=vec3(.10,.085,.09)*band*(.4+.8*noise(d*9.));
 return c;
}
vec3 heat(float t){return mix(vec3(1.,.22,.04),mix(vec3(1.,.66,.36),vec3(.82,.9,1.),smoothstep(.55,1.,t)),smoothstep(0.,.55,t));}
vec4 disk(vec3 p,vec3 v){
 float r=length(p.xz);if(r<2.95||r>16.)return vec4(0.);
 float ang=atan(p.z,p.x),om=1.4/pow(r,1.5),a2=ang+uTime*om*2.4;
 vec2 az=vec2(cos(a2),sin(a2));
 float eddy=noise(vec3(az*4.,r*2.7));
 float n=eddy*.48+noise(vec3(az*10.,r*9.+eddy))*.32+noise(vec3(az*21.,r*25.))*.2;
 // Sheared turbulence stays continuous across the azimuth seam.
 vec3 orbit=vec3(cos(a2),sin(a2),r);
 float filaments=noise(orbit*vec3(15.,15.,79.));
 n=smoothstep(.13,.94,n*.8+filaments*.2);
 n*=.7+.3*noise(vec3(orbit.xy*5.,r*43.+n));
 float prof=pow(3./r,2.1)*(1.-sqrt(2.95/r)+.06)*6.;
 float edge=smoothstep(2.95,3.5,r)*(1.-smoothstep(9.,16.,r));
 vec3 vel=normalize(vec3(-p.z,0.,p.x))*sqrt(.5/(r-1.));
 float b=length(vel),gm=1./sqrt(1.-b*b);
 float dop=1./(gm*(1.-dot(vel,normalize(-v))));
 float g=dop*sqrt(1.-1./r);
 float t=clamp(.3+.5*pow(3./r,.8)+(g-1.)*.55,0.,1.);
 float flare=pow(max(0.,cos(a2*3.+r*1.6)),10.)*exp(-abs(r-4.6)*1.3);
 vec3 col=heat(t*.83+.07*flare)*prof*pow(g,3.6)*(.16+n*1.6+flare*.75)*edge;
 float a=clamp(edge*(.35+.65*n),0.,.96);
 return vec4(col*2.6,a);
}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y-uShift;
 vec3 rd=normalize(uRot*vec3(uv,-uFocal));
 vec3 col=vec3(0.);
 if(uInside>0.){
  vec3 o=normalize(uCam);float ca=dot(rd,o),ang=acos(clamp(ca,-1.,1.));
  float w=mix(1.25,.035,uInside);
  if(ang<w){float k=ang/w,na=k*k*PI;vec3 side=normalize(rd-o*ca+1e-5);
   vec3 sd=o*cos(na)+side*sin(na);
   col=sky(sd)*mix(vec3(1.),vec3(.55,.8,1.6),uInside)*(1.4+uInside*5.);}
  col+=vec3(1.,.5,.2)*exp(-pow((ang-w)*(10.+uInside*30.),2.))*1.6;
  col+=vec3(.18,.03,.01)*(1.-smoothstep(0.,w*2.5,ang))*.35;
 }else{
  vec3 p=uCam,v=rd;vec3 hv=cross(p,v);float h2=dot(hv,hv),tr=1.;
  for(int i=0;i<224;i++){
   float r=length(p);
   if(r<1.){tr=0.;break;}
   if(r>70.&&dot(p,v)>0.)break;
   float dt=clamp(mix(.032,.067,smoothstep(1.7,4.,r))*r,.012,4.);
   vec3 a=-1.5*h2*p/pow(r,5.)*uLens;
   vec3 np=p+v*dt+.5*a*dt*dt;
   vec3 na=-1.5*h2*np/pow(length(np),5.)*uLens;
   vec3 nv=v+.5*(a+na)*dt;
   if(p.y*np.y<0.){float k=p.y/(p.y-np.y);vec4 d=disk(mix(p,np,k),v);col+=tr*d.rgb*d.a;tr*=1.-d.a;if(tr<.02)break;}
   p=np;v=nv;
  }
  if(tr>0.)col+=tr*sky(normalize(v));
 }
 col=mix(col,vec3(1.),uEnd*uEnd);
 col=1.-exp(-col*1.5);
 col=pow(col,vec3(1./2.2))*uFade;
 vec2 q=gl_FragCoord.xy/uRes;col*=.55+.45*pow(16.*q.x*q.y*(1.-q.x)*(1.-q.y),.18);
 gl_FragColor=vec4(col,1.);
}`;

const RS=12.7e6,C=299792.458;          // Sagittarius A*: 4.3 million Suns, horizon radius 12.7 million km
const DIST=[30,14,6,1.9,.72,.22,.015];
function km(v){if(v>=1e9)return (v/1e9).toFixed(2)+' billion km';if(v>=1e6)return (v/1e6).toFixed(v<1e7?2:1)+' million km';if(v>=1e3)return Math.round(v).toLocaleString()+' km';return v.toFixed(0)+' km';}
function dur(s){if(s<1)return (s*1000).toFixed(0)+' ms';if(s<120)return s.toFixed(1)+' s';if(s<7200)return (s/60).toFixed(1)+' min';return (s/3600).toFixed(1)+' h';}

WI.register({
  views:['First person','Third person'],
  id:'blackhole',q:'What if you fell into a black hole?',t1:'Beyond the',t2:'event horizon',pixel:.62,
  hint:'Click to switch the lens off · drag to orbit · scroll for the next chapter',
  credit:'Milky Way: ESO / S. Brunier (CC BY 4.0) · light bending traced live around a non-spinning black hole the size of Sagittarius A*',
  chapters:[
    {h:'The approach',p:'A black disc ringed with fire. The shadow is 2.6 times wider than the horizon itself, because light that comes too close is bent inward and swallowed.',
     more:'This one has the mass of Sagittarius A*, the black hole at the center of our galaxy: 4.3 million Suns, a horizon about 25 million km across. The Event Horizon Telescope photographed its shadow in 2022. Click to switch gravity’s lens off and see how much it bends the sky behind it.'},
    {h:'The accretion disk',p:'Gas orbits here at a large fraction of light speed. The side rushing toward you burns brighter. The arc over the top is the far side of the disk, its light bent up and over the hole.',
     more:'Real disks are gas heated to millions of degrees and shine mostly in X-rays. The lopsided glow, called relativistic beaming, is visible in the 2019 image of M87*: its ring is clearly brighter on one side.'},
    {h:'Where orbits end',p:'Closer than three times the horizon’s radius, nothing can orbit. Gas stops circling and pours straight in. The thin bright ring is light itself, looping around the hole.',
     more:'At 1.5 times the horizon’s radius is the photon sphere, where light can travel in a circle. In principle you could look sideways there and see the back of your own head.'},
    {h:'The edge',p:'A friend watching from far away would see you slow down, turn red and freeze just above the horizon. You feel nothing special at all.',
     more:'Their view and yours are both right. Time runs differently for each of you, and the light carrying your image out takes longer and longer to escape.'},
    {h:'Past the horizon',p:'No wall, no sign. But every path now leads inward. The universe you left shrinks to a bright window behind you.',
     more:'Inside, the center is no longer a place ahead of you; it is a moment in your future, as unavoidable as tomorrow. Firing a rocket in any direction only gets you there sooner.'},
    {h:'The final stretch',p:'The pull on your feet grows far stronger than on your head. Whatever you are made of is drawn out into a thread. Physicists really call it spaghettification.',
     more:'The stretch depends on mass divided by distance cubed. That makes small black holes deadly before the horizon; for a giant like this one you only feel it near the very end.'},
    {h:'The singularity',p:'Here the equations of general relativity stop giving answers. What really happens needs a theory of quantum gravity nobody has finished yet.',
     more:'Ideas include a dense quantum core instead of a point, a bounce into new space, or information leaking back out as Hawking radiation over unimaginable times. Nobody knows.'}
  ],
  start(ctx){
    const {renderer}=ctx;
    const scene=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const g=new THREE.Matrix4().makeRotationX(1.05).multiply(new THREE.Matrix4().makeRotationZ(.42));
    const U={uRes:{value:new THREE.Vector2()},uShift:{value:new THREE.Vector2()},uCam:{value:new THREE.Vector3()},uRot:{value:new THREE.Matrix3()},
      uGal:{value:new THREE.Matrix3().setFromMatrix4(g)},uFocal:{value:1},uLens:{value:1},uTime:{value:0},uInside:{value:0},uEnd:{value:0},
      uHasSky:{value:0},uFade:{value:0},uSky:{value:null}};
    const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:U,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FS,depthTest:false,depthWrite:false}));
    quad.frustumCulled=false;scene.add(quad);
    WI.tex('milkyway').then(t=>{if(t){t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.wrapS=THREE.RepeatWrapping;U.uSky.value=t;U.uHasSky.value=1;}ctx.ready();});

    // third person: a spacesuit falling just ahead of you, lit by the disk
    const aScene=new THREE.Scene(),aCam=new THREE.PerspectiveCamera(40,1,.1,100);
    const man=WI_TERRAIN.astronaut();const holder=new THREE.Group();holder.add(man);man.position.y=-.95;aScene.add(holder);
    const key=new THREE.DirectionalLight(0xffc48a,3.2);key.position.set(-1,-.4,-2);aScene.add(key);
    const rim=new THREE.DirectionalLight(0x9fbaff,1.4);rim.position.set(1.5,1,1);aScene.add(rim);aScene.add(new THREE.AmbientLight(0x30343c,.6));
    let view=0;
    let D=DIST[0]*1.6,yaw=.5,pitch=.09,vy=0,vp=0,lens=1,lensT=1,fade=0,end=0,ch=0,wasIn=false;
    const look=new THREE.Matrix4(),eye=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),tgt=new THREE.Vector3();
    function resize(){const s=renderer.getDrawingBufferSize(new THREE.Vector2());U.uRes.value.copy(s);
      const sm=innerWidth<760;U.uFocal.value=.5/Math.tan((sm?62:52)*Math.PI/360);U.uShift.value.set(sm?0:.16*innerWidth/innerHeight*.5,sm?-.04:0);}
    resize();
    return{
      experiment:{name:'Orbit elevation',value:()=>.5+pitch/2.4,
        format:x=>Math.round((x-.5)*2.4*180/Math.PI)+'°',set:x=>{pitch=(x-.5)*2.4;}},
      chapter(i,prev){ch=i;if(i>=4)lensT=1;if(prev<0)D=DIST[i]*(i>=4?1.25:1.6);},
      click(){if(ch<4){lensT=lensT>.5?0:1;}},
      view(i){view=i;},
      drag(dx,dy){vy=-dx*.004;vp=dy*.003;yaw+=vy;pitch=WI.clamp(pitch+vp,-1.2,1.2);},
      resize,
      frame(t,dt,ct){
        resize();if(!(D<1))U.uShift.value.x*=1-WI.smooth(5,1.6,D);
        const target=DIST[ch];
        D=Math.exp(Math.log(D)+(Math.log(target)-Math.log(D))*Math.min(1,dt*(ch>=4?.55:.8)));
        if(Math.abs(D-target)<target*.002)D=target;
        if(!WI.reduce){yaw+=dt*.018*(ch<4?1:.4);vy*=.94;vp*=.9;}
        if(!WI.reduce)man.userData.pose(.43+.19*Math.sin(t*.84));
        lens+=(lensT-lens)*Math.min(1,dt*3);
        fade=Math.min(1,fade+dt*.6);
        const inside=D<1;
        if(inside!==wasIn){wasIn=inside;ctx.flash(.5);}
        const r=Math.max(D,.0001);
        eye.set(Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch),Math.cos(pitch)*Math.cos(yaw)).multiplyScalar(r);
        if(inside){tgt.copy(eye).multiplyScalar(3);}
        else{   // close in, the hole fills the sky, so turn to watch the warped universe slide past
          const k=WI.smooth(5,1.2,D)*.8,e=eye.clone().normalize(),side=new THREE.Vector3().crossVectors(up,e).normalize();
          tgt.copy(eye).add(e.multiplyScalar(-Math.cos(k)).add(side.multiplyScalar(Math.sin(k))));
        }
        look.lookAt(eye,tgt,up);U.uRot.value.setFromMatrix4(look);
        U.uCam.value.copy(eye);U.uTime.value=t;U.uLens.value=lens;
        U.uInside.value=inside?WI.clamp(1-D,0,1):0;
        end=ch===6?Math.min(1,end+dt*.25):Math.max(0,end-dt);U.uEnd.value=WI.smooth(.55,1,end)*.85;
        U.uFade.value=fade*(ch===6?1-WI.smooth(.9,1,end)*.95:1);
        renderer.render(scene,cam);
        if(view){ // tumble slowly; in the last chapters the tide stretches the suit out along the fall
          const sm=innerWidth<760,st=ch===5?1+2.6*WI.smooth(0,8,ct):ch===6?3.6:1;
          aCam.aspect=innerWidth/innerHeight;aCam.updateProjectionMatrix();
          holder.position.set(sm?0:1.2+Math.sin(t*.3)*.08,sm?-.2:-.1+Math.cos(t*.23)*.06,-6.2);
          holder.rotation.set(t*.11+.12*Math.sin(t*.54),t*.17,t*.07);holder.scale.set(1/Math.sqrt(st),st,1/Math.sqrt(st));
          key.intensity=(ch>=4?1.4:3.2)*(ch===6?Math.max(0,1-end*1.4):1);rim.intensity=ch>=4?.4:1.4;
          renderer.autoClear=false;renderer.clearDepth();renderer.render(aScene,aCam);renderer.autoClear=true;
        }
        const x=D,sp=x>=1?(Math.sqrt(1/x)*100).toFixed(1)+'% of light':'inside horizon';
        const tid=1.14e-4/(x*x*x);
        ctx.reads([['Distance to center',km(x*RS)],['Your speed',sp],['Your time left',dur((2/3)*(RS/C)*Math.pow(x,1.5))],
          ['Stretch, head to toe',tid<.01?'none you’d feel':tid<1e3?tid.toFixed(tid<10?2:0)+' g':'fatal']]);
      },
      stop(){aScene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});quad.geometry.dispose();quad.material.dispose();}
    };
  }
});
})();
