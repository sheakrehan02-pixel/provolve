/* What if: a real-time ground you can stand on. No photographs: every pixel is a ray marched
   across a generated landscape, lit by its own sun and sky, with soft shadows and air. */
(function(){
const FS=`
precision highp float;
uniform vec2 uRes;uniform vec3 uCam;uniform mat3 uRot;uniform float uFocal,uTime;
uniform vec3 uSun;uniform float uSunI,uSunSize;uniform vec3 uSunCol;
uniform float uScale,uAmp,uErode,uCrater,uCurv,uDune,uSnow,uWet,uPad,uSeed;
uniform vec3 uC1,uC2,uC3,uSkyZ,uSkyH,uFog;uniform float uFogD,uHaze,uStars,uClouds,uAirGlow,uBillow;
uniform float uPlanet;uniform vec3 uPlanetDir,uPlanetCol;uniform float uPlanetSize;
uniform float uRings,uLat,uRingLit;uniform vec3 uAxis;
uniform float uExpo,uGrain;
const mat2 m2=mat2(.8,-.6,.6,.8);
float hash1(vec2 p){p=50.*fract(p*.3183099+vec2(.71,.113));return -1.+2.*fract(p.x*p.y*(p.x+p.y));}
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 noised(vec2 x){vec2 i=floor(x),f=fract(x);vec2 u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);
 float a=hash1(i),b=hash1(i+vec2(1,0)),c=hash1(i+vec2(0,1)),d=hash1(i+vec2(1,1));
 float k1=b-a,k2=c-a,k3=a-b-c+d;return vec3(a+k1*u.x+k2*u.y+k3*u.x*u.y,du*vec2(k1+k3*u.y,k2+k3*u.x));}
float noise(vec2 x){return noised(x).x;}
float fbm(vec2 p){float a=0.,b=.5;for(int i=0;i<5;i++){a+=b*noise(p);b*=.5;p=m2*p*2.03;}return a;}
float crater(vec2 p,float s){
 vec2 c=floor(p/s);float h=0.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=c+vec2(i,j);float r=hash2(g+uSeed);if(r<.45)continue;
  vec2 o=(vec2(hash2(g*1.7+3.1),hash2(g*2.3+7.7))*.8+.1+g)*s;float R=s*(.12+.3*hash2(g+11.3));float x=length(p-o)/R;
  h+=(x<1.?(x*x-1.)*.55:0.)*R*.25+exp(-(x-1.)*(x-1.)*7.)*.16*R*.25;}
 return h;}
float gH0=0.;
float raw(vec2 p,int oct){
 vec2 q=p/uScale+uSeed;float a=0.,b=1.;vec2 d=vec2(0.);
 for(int i=0;i<11;i++){if(i>=oct)break;vec3 n=noised(q);d+=n.yz;a+=b*n.x/(1.+uErode*dot(d,d));b*=.5;q=m2*q*2.;}
 return a;}
float terr(vec2 p,int oct){
 float r0=length(p);
 float h=(raw(p,oct)-gH0)*uAmp*mix(.12,1.,smoothstep(12.,480.,r0));   // gentle where you stand, rising toward the horizon
 if(uBillow>0.)h=-uAmp*.5+uAmp*(1.-abs(noise(p/uScale*.7)))*.9+abs(noise(p/uScale*2.1+3.))*uAmp*.35;
 if(uDune>0.){vec2 r=m2*p;h+=uDune*(1.-abs(sin(r.x*.045+noise(p*.004)*6.)))*(.6+.4*noise(p*.01));}
 if(uCrater>0.){h+=uCrater*(crater(p,90.)+crater(p+37.,26.)*.6);if(oct>8)h+=uCrater*crater(p+91.,7.)*.35;}
 float r=length(p);h=mix(uPad,h,smoothstep(6.,38.,r));
 return h-r*r*uCurv;}
float map(vec3 p,int o){return p.y-terr(p.xz,o);}
float march(vec3 ro,vec3 rd,float tmax){
 float t=.2,h=1.,k=uCrater>0.?.4:.5;
 for(int i=0;i<300;i++){vec3 p=ro+rd*t;h=map(p,7);if(abs(h)<.0015*t||t>tmax)break;t+=max(h*k,.002*t);}
 if(t<=tmax&&h>.02*t)t=tmax+1.;   // never settled on the ground: it's sky
 return t;}
vec3 calcN(vec3 p,float t){float e=.0015*t+.012;
 return normalize(vec3(terr(p.xz-vec2(e,0),11)-terr(p.xz+vec2(e,0),11),2.*e,terr(p.xz-vec2(0,e),11)-terr(p.xz+vec2(0,e),11)));}
float shadow(vec3 ro,vec3 rd){float res=1.,t=.3;
 for(int i=0;i<48;i++){vec3 p=ro+rd*t;float h=map(p,6);res=min(res,10.*h/t);t+=clamp(h,.3,60.);if(res<.002||t>2500.)break;}
 return clamp(res,0.,1.);}
float ringDens(float r){if(r<1.3||r>2.3)return 0.;float d=smoothstep(1.3,1.36,r)*(1.-smoothstep(2.24,2.3,r));
 d*=1.-.92*(smoothstep(1.9,1.93,r)*(1.-smoothstep(1.99,2.02,r)));d*=r<1.55?.45:1.;d*=.78+.22*sin(r*97.)*sin(r*41.);d*=.85+.15*sin(r*331.)*sin(r*173.);return d;}
vec4 rings(vec3 o,vec3 rd){  // Earth radius = 1 unit; observer stands on top of the sphere
 vec3 C=vec3(0.,-1.,0.);float dn=dot(rd,uAxis);if(abs(dn)<1e-5)return vec4(0.);
 float t=-dot(o-C,uAxis)/dn;if(t<0.)return vec4(0.);
 vec3 P=o+rd*t;float r=length(P-C);float d=ringDens(r);if(d<=0.)return vec4(0.);
 vec3 rel=P-C;float ps=dot(rel,uSun);float sh=(ps<0.&&length(rel-ps*uSun)<1.)?.03:1.;
 vec3 c=vec3(.96,.92,.85)*(.25+.95*uRingLit)*sh;
 return vec4(c,d*.92);}
float ringShadow(vec3 wp){ // does the ring plane block the Sun for this point on the ground?
 vec3 o=wp*1.57e-7,C=vec3(0.,-1.,0.);float dn=dot(uSun,uAxis);if(abs(dn)<1e-5)return 1.;
 float t=-dot(o-C,uAxis)/dn;if(t<0.)return 1.;return 1.-ringDens(length(o+uSun*t-C))*.85;}
vec3 sky(vec3 rd,bool withSun){
 float sd=max(dot(rd,uSun),0.),h=max(rd.y,0.);
 vec3 c=mix(uSkyH,uSkyZ,pow(h,.45));
 c+=uSunCol*uHaze*pow(sd,6.)*.35*uSunI+uSunCol*pow(sd,64.)*.25*uSunI*uHaze;
 if(uStars>0.){vec3 p=rd*380.,id=floor(p);float r=hash2(id.xy+id.z*7.13);
  if(r>.992&&rd.y>-.05){float s=pow(max(0.,1.-length(fract(p)-.5)*2.3),3.);c+=vec3(.9+.1*hash2(id.yz),.9,1.)*s*uStars*(r-.992)*160.*(.7+.3*sin(uTime*3.+r*40.));}
  vec3 aw=abs(rd)+.001;float mw=(fbm(rd.yz*5.+1.)*aw.x+fbm(rd.xz*5.+2.)*aw.y+fbm(rd.xy*5.+3.)*aw.z)/(aw.x+aw.y+aw.z);
  c+=vec3(.055,.05,.065)*uStars*exp(-pow(dot(rd,normalize(vec3(.3,.8,-.5)))*3.,2.))*(.35+.65*mw);}
 if(withSun&&uSunSize>0.){float sz=uSunSize;c+=uSunCol*smoothstep(1.-sz*.00006,1.-sz*.00004,sd)*20.*uSunI+uSunCol*pow(sd,900./sz)*2.*uSunI;}
 if(uPlanet>0.){float pd=dot(rd,uPlanetDir),ang=acos(clamp(pd,-1.,1.));
  if(ang<uPlanetSize*1.02){vec3 tx=normalize(cross(uPlanetDir,vec3(0.,1.,0.))),ty=cross(tx,uPlanetDir);
   vec2 q=vec2(dot(rd,tx),dot(rd,ty))/sin(uPlanetSize);float z=sqrt(max(0.,1.-dot(q,q)));
   vec3 n=tx*q.x+ty*q.y-uPlanetDir*z;float lit=max(dot(n,uSun),0.);
   vec3 pc=mix(uPlanetCol,vec3(.32,.3,.18),smoothstep(.56,.6,fbm(q*2.4+9.)));
   pc=mix(pc,vec3(1.),smoothstep(.5,.78,fbm(q*5.+3.))*.85);
   vec3 pcol=pc*lit*1.3+vec3(.25,.45,1.)*pow(1.-z,3.)*lit*.6;
   c=mix(c,pcol,smoothstep(1.,.96,length(q)));}}
 if(uClouds>0.&&rd.y>0.01){vec2 q=rd.xz/(rd.y+.06)*2.2+uTime*.006;float cl=fbm(q*1.3)*.6+fbm(q*3.7+4.)*.4;cl=smoothstep(.42,.78,cl)*smoothstep(.01,.2,rd.y)*uClouds;
  vec3 cc=mix(vec3(.7,.72,.78)*(.2+.8*uSunI),vec3(1.)*(.15+.95*uSunI),pow(sd,3.))+uSunCol*pow(sd,12.)*.4*uSunI;c=mix(c,cc,cl*.85);}
 if(uRings>0.){vec4 R=rings(vec3(0.),rd);c=mix(c,R.rgb*max(uSunI,.04)*1.6,R.a*uRings);}
 return c;}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;
 vec3 rd=normalize(uRot*vec3(uv,-uFocal)),ro=uCam;
 gH0=raw(vec2(0.),4);
 float tmax=3500.;float t=march(ro,rd,tmax);
 vec3 col;
 if(t>tmax){col=sky(rd,true);}
 else{
  vec3 p=ro+rd*t,n=calcN(p,t);
  float sl=n.y,ht=p.y/max(uAmp,1.);
  float v1=fbm(p.xz*.02),v2=noise(p.xz*.35),v3=noise(p.xz*2.7);
  vec3 alb=mix(uC1,uC2,smoothstep(.75,.55,sl+v1*.15));          // flats vs. steep rock
  alb*=.82+.25*v2+.12*v3;
  alb=mix(alb,alb*vec3(1.35,1.2,.7),smoothstep(.1,.5,fbm(p.xz*.006+7.))*.6);
  alb=mix(alb,alb*.45,smoothstep(.25,.55,fbm(p.xz*.011+2.))*.55);
  alb=mix(alb,uC3,uSnow*smoothstep(.45,.85,sl+v1*.3+uSnow*.25));  // frost settles on flat ground
  alb=mix(alb,alb*.55,uWet*smoothstep(.2,-.2,v1));
  // tiny bumps up close
  if(t<60.){vec2 gq=p.xz*3.;vec3 b=noised(gq)*.5+noised(gq*2.3)*.25;n=normalize(n+vec3(b.y,0.,b.z)*.14*(1.-t/60.));}
  float dif=max(dot(n,uSun),0.),sha=dif>0.?shadow(p+n*.25,uSun):0.;
  if(uRings>0.)sha*=ringShadow(p);
  vec3 amb=mix(uSkyH,uSkyZ,.5)*(.55+.45*n.y);
  float bou=max(dot(n,normalize(vec3(-uSun.x,0.,-uSun.z))),0.)*.12;
  col=alb*(uSunCol*dif*sha*3.2*uSunI+amb*1.1+uC1*bou*uSunI+vec3(uAirGlow));
  // air between you and the ground
  float fo=1.-exp(-t*uFogD);
  vec3 fc=uFog+uSunCol*pow(max(dot(rd,uSun),0.),8.)*.3*uSunI*uHaze;
  col=mix(col,fc,fo);
 }
 col*=uExpo;
 col=aces(col);
 col=pow(col,vec3(1./2.2));
 vec2 q=gl_FragCoord.xy/uRes;col*=.62+.38*pow(16.*q.x*q.y*(1.-q.x)*(1.-q.y),.15);
 col+=(hash2(gl_FragCoord.xy+fract(uTime)*91.)-.5)*uGrain;
 gl_FragColor=vec4(col,1.);
}`;

/* each world's ground, rock, air and sky */
const P={
  earth:{scale:220,amp:38,erode:1.6,c1:[.11,.15,.055],c2:[.26,.24,.2],c3:[.82,.86,.92],skyZ:[.16,.34,.78],skyH:[.62,.76,.92],fog:[.62,.72,.84],fogD:.00045,haze:1,clouds:1,sunCol:[1,.96,.88],sunSize:1,expo:1},
  moon:{scale:260,amp:9,erode:.8,crater:1,curv:1/3.4e6,c1:[.36,.35,.34],c2:[.27,.265,.26],c3:[.5,.5,.5],skyZ:[0,0,0],skyH:[0,0,0],fog:[0,0,0],fogD:0,haze:0,stars:1,planet:1,planetCol:[.18,.35,.75],planetSize:.033,sunCol:[1,.98,.95],sunSize:1,expo:1.05},
  mars:{scale:240,amp:26,erode:2,dune:3.5,c1:[.42,.2,.09],c2:[.3,.15,.08],c3:[.6,.42,.3],skyZ:[.42,.3,.22],skyH:[.78,.58,.4],fog:[.72,.5,.34],fogD:.0006,haze:.8,sunCol:[1,.9,.78],sunSize:.66,expo:1},
  mercury:{scale:300,amp:12,erode:.8,crater:1.25,curv:1/4.9e6,c1:[.3,.29,.28],c2:[.22,.215,.21],c3:[.42,.41,.4],skyZ:[0,0,0],skyH:[0,0,0],fog:[0,0,0],fogD:0,haze:0,stars:.8,sunCol:[1,.99,.96],sunSize:2.6,expo:.9},
  venus:{scale:260,amp:14,erode:1.2,c1:[.36,.22,.1],c2:[.28,.18,.1],c3:[.5,.32,.15],skyZ:[.5,.3,.12],skyH:[.85,.55,.25],fog:[.72,.44,.18],fogD:.004,haze:.3,sunCol:[1,.62,.3],sunSize:0,expo:1,airGlow:.04},
  jupiter:{scale:300,amp:55,billow:1,c1:[.82,.7,.55],c2:[.62,.48,.36],c3:[.9,.86,.8],skyZ:[.18,.25,.42],skyH:[.75,.68,.6],fog:[.74,.66,.56],fogD:.00055,haze:.8,sunCol:[1,.95,.85],sunSize:.19,expo:1},
  comet:{scale:70,amp:22,erode:3,crater:.6,curv:1/4200,c1:[.07,.068,.065],c2:[.05,.048,.046],c3:[.3,.3,.3],skyZ:[0,0,0],skyH:[0,0,0],fog:[0,0,0],fogD:0,haze:0,stars:1,sunCol:[1,.98,.95],sunSize:.4,expo:1.6}
};
function terrain(ctx){
  const v3=a=>new THREE.Vector3(...a);
  const U={uRes:{value:new THREE.Vector2()},uCam:{value:new THREE.Vector3(0,1.7,0)},uRot:{value:new THREE.Matrix3()},uFocal:{value:1},uTime:{value:0},
    uSun:{value:new THREE.Vector3(.4,.5,-.7).normalize()},uSunI:{value:1},uSunSize:{value:1},uSunCol:{value:new THREE.Vector3(1,1,1)},
    uScale:{value:200},uAmp:{value:30},uErode:{value:1},uCrater:{value:0},uCurv:{value:0},uDune:{value:0},uSnow:{value:0},uWet:{value:0},uPad:{value:0},uSeed:{value:0},
    uC1:{value:new THREE.Vector3()},uC2:{value:new THREE.Vector3()},uC3:{value:new THREE.Vector3()},uSkyZ:{value:new THREE.Vector3()},uSkyH:{value:new THREE.Vector3()},uFog:{value:new THREE.Vector3()},
    uFogD:{value:0},uHaze:{value:0},uStars:{value:0},uClouds:{value:0},uAirGlow:{value:0},uBillow:{value:0},
    uPlanet:{value:0},uPlanetDir:{value:new THREE.Vector3(.2,.5,-.8).normalize()},uPlanetCol:{value:new THREE.Vector3()},uPlanetSize:{value:.03},
    uRings:{value:0},uLat:{value:0},uRingLit:{value:1},uAxis:{value:new THREE.Vector3(0,1,0)},uExpo:{value:1},uGrain:{value:.018}};
  const scene=new THREE.Scene(),ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:U,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FS,depthTest:false,depthWrite:false}));
  quad.frustumCulled=false;scene.add(quad);
  const look=new THREE.Matrix4();
  const T={U,scene,presets:P,
    use(name,seed){const p=P[name];
      U.uScale.value=p.scale;U.uAmp.value=p.amp;U.uErode.value=p.erode||0;U.uCrater.value=p.crater||0;U.uCurv.value=(p.curv||0)/2;U.uDune.value=p.dune||0;U.uBillow.value=p.billow||0;
      U.uC1.value.set(...p.c1);U.uC2.value.set(...p.c2);U.uC3.value.set(...p.c3);U.uSkyZ.value.set(...p.skyZ);U.uSkyH.value.set(...p.skyH);U.uFog.value.set(...p.fog);
      U.uFogD.value=p.fogD;U.uHaze.value=p.haze;U.uStars.value=p.stars||0;U.uClouds.value=p.clouds||0;U.uAirGlow.value=p.airGlow||0;
      U.uPlanet.value=p.planet||0;if(p.planetCol)U.uPlanetCol.value.set(...p.planetCol);U.uPlanetSize.value=p.planetSize||.03;
      U.uSunCol.value.set(...p.sunCol);U.uSunSize.value=p.sunSize;U.uExpo.value=p.expo;U.uSeed.value=seed||0;U.uSnow.value=0;U.uWet.value=0;U.uSunI.value=1;},
    view(eye,target,fov){
      const s=ctx.renderer.getDrawingBufferSize(new THREE.Vector2());U.uRes.value.copy(s);
      U.uFocal.value=.5/Math.tan(fov*Math.PI/360);
      look.lookAt(eye,target,new THREE.Vector3(0,1,0));U.uRot.value.setFromMatrix4(look);U.uCam.value.copy(eye);
    },
    // the same ground height the shader sees, for placing things on it (only the near, flattened part is used)
    render(t){U.uTime.value=t;ctx.renderer.render(scene,ortho);},
    dispose(){quad.geometry.dispose();quad.material.dispose();}
  };
  return T;
}

/* a spacesuit, built from simple solids and lit like everything else */
function astronaut(){
  const g=new THREE.Group();
  const suit=new THREE.MeshStandardMaterial({color:0xe9e6df,roughness:.82,metalness:0});
  const dark=new THREE.MeshStandardMaterial({color:0x5b5d63,roughness:.6,metalness:.3});
  const visor=new THREE.MeshStandardMaterial({color:0xc9932f,roughness:.12,metalness:1,envMapIntensity:1});
  const red=new THREE.MeshStandardMaterial({color:0xb3262b,roughness:.7});
  const part=(geo,mat,x,y,z,sx,sy,sz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(sx)m.scale.set(sx,sy,sz);m.castShadow=true;g.add(m);return m;};
  const sph=new THREE.SphereGeometry(1,32,24),cyl=new THREE.CylinderGeometry(1,1,1,24);
  const limb=(x1,y1,z1,x2,y2,z2,r,mat)=>{const a=new THREE.Vector3(x1,y1,z1),b=new THREE.Vector3(x2,y2,z2),d=b.clone().sub(a),m=new THREE.Mesh(cyl,mat||suit);
    m.position.copy(a).add(b).multiplyScalar(.5);m.scale.set(r,d.length(),r);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());g.add(m);
    part(sph,mat||suit,x2,y2,z2,r,r,r);part(sph,mat||suit,x1,y1,z1,r,r,r);};
  part(sph,suit,0,1.22,0,.27,.34,.2);                 // torso
  part(new THREE.BoxGeometry(1,1,1),suit,0,1.24,.24,.46,.6,.24); // life-support pack
  part(new THREE.BoxGeometry(1,1,1),dark,0,1.1,-.19,.2,.14,.05); // chest controls
  part(sph,suit,0,1.68,0,.17,.18,.17);                // helmet
  const v=part(sph,visor,0,1.69,-.07,.135,.12,.12);v.scale.z=.11;
  part(cyl,dark,0,1.5,0,.13,.06,.13);                 // neck ring
  limb(-.3,1.42,0,-.36,1.08,-.06,.075);limb(-.36,1.08,-.06,-.32,.82,-.12,.068);part(sph,dark,-.32,.76,-.13,.07,.08,.07);
  limb(.3,1.42,0,.36,1.08,-.06,.075);limb(.36,1.08,-.06,.32,.82,-.12,.068);part(sph,dark,.32,.76,-.13,.07,.08,.07);
  part(sph,suit,0,.86,0,.24,.16,.17);                 // hips
  limb(-.13,.82,0,-.15,.46,-.02,.09);limb(-.15,.46,-.02,-.15,.12,0,.08);
  limb(.13,.82,0,.15,.46,-.02,.09);limb(.15,.46,-.02,.15,.12,0,.08);
  part(new THREE.BoxGeometry(1,1,1),dark,-.15,.06,-.04,.13,.11,.27);part(new THREE.BoxGeometry(1,1,1),dark,.15,.06,-.04,.13,.11,.27);
  part(cyl,red,-.36,1.2,-.02,.078,.03,.078);          // a red stripe, like Apollo commanders wore
  return g;
}
window.WI_TERRAIN={terrain,astronaut,presets:P};
})();
