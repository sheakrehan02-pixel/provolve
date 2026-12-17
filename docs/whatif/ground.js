/* What if: small, carefully made places to stand. Real 3D ground with detailed surface maps,
   grass that moves in the wind, scattered rocks, real shadows, and a sky with its own sun and air.
   Scanned materials and baked vegetation are credited in design/BRIEF.md. */
(function(){
/* ---------- noise ---------- */
function hash(x,y,s){const h=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return h-Math.floor(h);}
function vn(x,y,s,P){let xi=Math.floor(x),yi=Math.floor(y);const xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const w=a=>P?((a%P)+P)%P:a;const x0=w(xi),x1=w(xi+1),y0=w(yi),y1=w(yi+1);
  const a=hash(x0,y0,s),b=hash(x1,y0,s),c=hash(x0,y1,s),d=hash(x1,y1,s);return(a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v)*2-1;}
function fbm(x,y,o,s,P){let a=0,b=.5,f=1;for(let i=0;i<o;i++){a+=b*vn(x*f,y*f,s+i*13,P?P*f:0);b*=.5;f*=2;}return a;}
const sm=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};

/* ---------- each world ---------- */
const P={
  earth:{scale:160,amp:9,far:60,soil:[.24,.2,.13],rock:[.42,.4,.36],tint:[.3,.42,.16],grass:1,rocks:14,rough:.95,
    skyZ:[.08,.23,.48],skyH:[.66,.78,.92],fog:[.66,.75,.86],fogD:.0052,clouds:1,sunCol:[1,.83,.63],sunI:2.35,hemi:.72,expo:.93},
  moon:{scale:120,amp:2.2,far:40,crater:1,curv:1/1.74e6,soil:[.42,.41,.4],rock:[.33,.325,.32],tint:[.45,.44,.43],rocks:140,rough:1,pebble:1,
    skyZ:[0,0,0],skyH:[0,0,0],fog:[0,0,0],fogD:0,stars:1,planet:1,sunCol:[1,.98,.95],sunI:4.2,hemi:.3,expo:1},
  mars:{scale:140,amp:5,far:120,dune:1.6,soil:[.5,.25,.12],rock:[.36,.19,.11],tint:[.55,.3,.16],rocks:120,rough:.95,pebble:1,
    skyZ:[.46,.33,.24],skyH:[.82,.62,.44],fog:[.78,.56,.4],fogD:.0016,sunCol:[1,.9,.78],sunI:2.8,hemi:.55,expo:1},
  mercury:{scale:130,amp:2.6,far:50,crater:1.3,curv:1/2.44e6,soil:[.34,.33,.32],rock:[.26,.255,.25],tint:[.36,.35,.34],rocks:110,rough:1,pebble:1,
    skyZ:[0,0,0],skyH:[0,0,0],fog:[0,0,0],fogD:0,stars:.8,sunCol:[1,.99,.96],sunI:5.2,sunSize:2.6,hemi:.28,expo:.95},
  venus:{scale:120,amp:3,far:40,slab:1,soil:[.42,.27,.14],rock:[.32,.21,.12],tint:[.48,.3,.15],rocks:60,rough:.9,
    skyZ:[.55,.33,.14],skyH:[.88,.58,.26],fog:[.74,.46,.2],fogD:.012,sunCol:[1,.64,.32],sunI:1.1,sunSize:0,hemi:1.1,expo:1.05},
  jupiter:{scale:110,amp:9,far:120,billow:1,soil:[.86,.74,.58],rock:[.7,.55,.42],tint:[.9,.8,.66],rocks:0,rough:1,
    skyZ:[.2,.28,.46],skyH:[.78,.7,.62],fog:[.78,.7,.6],fogD:.004,sunCol:[1,.95,.85],sunI:2.4,sunSize:.2,hemi:.9,expo:1},
  comet:{scale:45,amp:5,far:80,crater:.5,jag:1,curv:1/2000,soil:[.11,.105,.1],rock:[.08,.077,.074],tint:[.13,.125,.12],rocks:160,rough:1,pebble:1,
    skyZ:[0,0,0],skyH:[0,0,0],fog:[0,0,0],fogD:0,stars:1,sunCol:[1,.98,.95],sunI:5,sunSize:.4,hemi:.3,expo:1.25},
  pripyat:{scale:200,amp:1.2,far:8,soil:[.2,.18,.15],rock:[.3,.29,.27],tint:[.18,.22,.12],grass:1,rocks:0,rough:.95,
    skyZ:[.08,.23,.48],skyH:[.66,.78,.92],fog:[.66,.75,.86],fogD:.002,clouds:1,sunCol:[1,.95,.86],sunI:3,hemi:.9,expo:1}
};

function craterH(x,z,S,seed){
  const cx=Math.floor(x/S),cz=Math.floor(z/S);let h=0;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const gx=cx+i,gz=cz+j,r=hash(gx,gz,seed);if(r<.45)continue;
    const ox=(gx+.1+.8*hash(gx,gz,seed+1))*S,oz=(gz+.1+.8*hash(gx,gz,seed+2))*S,R=S*(.12+.3*hash(gx,gz,seed+3));
    const d=Math.hypot(x-ox,z-oz)/R;h+=((d<1?(d*d-1)*.55:0)+Math.exp(-(d-1)*(d-1)*7)*.16)*R*.25;}
  return h;}
function heightFn(p,seed){
  return (x,z,detail)=>{
    const r=Math.hypot(x,z);let h;
    if(p.billow)h=p.amp*(1-Math.abs(fbm(x/p.scale,z/p.scale,5,seed)))*.9-p.amp*.5;
    else h=fbm(x/p.scale,z/p.scale,detail?7:4,seed)*p.amp;
    if(p.jag)h+=Math.abs(fbm(x/18,z/18,4,seed+5))*3.5;
    if(p.dune){const rx=x*.8-z*.6;h+=p.dune*(1-Math.abs(Math.sin(rx*.06+fbm(x*.004,z*.004,2,seed+9)*6)))*(.6+.4*fbm(x*.01,z*.01,2,seed+3));}
    if(p.crater){h+=p.crater*(craterH(x,z,70,seed)+craterH(x+31,z-17,22,seed+7)*.6);if(detail)h+=p.crater*craterH(x-11,z+5,6,seed+11)*.35;}
    if(!p.billow){
      const ridge=1-Math.abs(fbm(x/220,z/220,6,seed+42));
      h+=sm(115,570,r)*ridge*ridge*p.far*(p.grass?.94:1.65);
    }
    h*=.18+.82*sm(6,90,r);                       // a gentle spot where you stand
    h+=sm(150,1200,r)*fbm(x/700,z/700,3,seed+21)*p.far;   // hills and ridges toward the horizon
    if(detail&&!p.billow&&r<55){
      const relief=fbm(x*.65,z*.65,4,seed+83)+.26*fbm(x*3,z*3,2,seed+71);
      h+=relief*(p.grass?.09:p.jag?.46:.22)*sm(.32,2,r)*(1-sm(22,55,r));
    }
    if(p.curv)h-=r*r*p.curv/2;
    return h;};
}

/* ---------- surface maps, drawn once and tiled ---------- */
function surfaceMaps(p,seed){
  const N=512,P=8,al=document.createElement('canvas'),nm=document.createElement('canvas');al.width=al.height=nm.width=nm.height=N;
  const ga=al.getContext('2d'),gn=nm.getContext('2d'),A=ga.createImageData(N,N),B=gn.createImageData(N,N),H=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*P,v=y/N*P;
    let h=fbm(u,v,5,seed,P)*.6+fbm(u*4,v*4,3,seed+3,P*4)*.25;
    if(p.pebble){const q=fbm(u*6,v*6,2,seed+8,P*6);h+=Math.max(0,q-.25)*1.6;}
    if(p.slab){const c=Math.abs(fbm(u*1.5,v*1.5,3,seed+4,P*1.5));h-=sm(.06,0,c)*.6;}
    H[y*N+x]=h;}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,h=H[i];
    const hx=H[y*N+(x+1)%N]-H[y*N+(x-1+N)%N],hy=H[((y+1)%N)*N+x]-H[((y-1+N)%N)*N+x];
    const nx=-hx*3,ny=-hy*3,nz=1,l=Math.hypot(nx,ny,nz);
    B.data[i*4]=(nx/l*.5+.5)*255;B.data[i*4+1]=(ny/l*.5+.5)*255;B.data[i*4+2]=(nz/l*.5+.5)*255;B.data[i*4+3]=255;
    const k=Math.min(1,Math.max(0,.55+h*.7)),mix=Math.min(1,Math.max(0,h*1.2-.1));
    const c=p.soil.map((s,j)=>(s*(1-mix)+p.rock[j]*mix)*(.75+.5*k)*255);
    A.data[i*4]=c[0];A.data[i*4+1]=c[1];A.data[i*4+2]=c[2];A.data[i*4+3]=255;}
  ga.putImageData(A,0,0);gn.putImageData(B,0,0);
  const map=new THREE.CanvasTexture(al),nmap=new THREE.CanvasTexture(nm);
  [map,nmap].forEach(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;});map.encoding=THREE.sRGBEncoding;
  return{map,normalMap:nmap};
}

/* ---------- the sky: gradient, sun, stars, clouds, a planet, rings ---------- */
const SKY_FS=`
varying vec3 vD;
uniform vec3 uSun,uSunCol,uSkyZ,uSkyH,uPlanetDir,uPlanetCol,uAxis;
uniform float uSunI,uSunSize,uStars,uClouds,uTime,uPlanet,uPlanetSize,uRings,uRingLit,uHaze;
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=0.,b=.5;for(int i=0;i<5;i++){a+=b*n2(p);b*=.5;p=p*2.03+7.1;}return a;}
float ringDens(float r){if(r<1.3||r>2.3)return 0.;float d=smoothstep(1.3,1.36,r)*(1.-smoothstep(2.24,2.3,r));
 d*=1.-.92*(smoothstep(1.9,1.93,r)*(1.-smoothstep(1.99,2.02,r)));d*=r<1.55?.45:1.;d*=.78+.22*sin(r*97.)*sin(r*41.);d*=.85+.15*sin(r*331.)*sin(r*173.);return d;}
void main(){
 vec3 rd=normalize(vD);float sd=max(dot(rd,uSun),0.),h=max(rd.y,0.);
 vec3 c=mix(uSkyH,uSkyZ,pow(h,.45));
 c+=uSunCol*uHaze*(pow(sd,6.)*.35+pow(sd,64.)*.3)*uSunI;
 if(uStars>0.){vec3 p=rd*420.,id=floor(p);float r=hash2(id.xy+id.z*7.13);
  if(r>.993){float s=pow(max(0.,1.-length(fract(p)-.5)*2.3),3.);c+=vec3(.92,.94,1.)*s*uStars*(r-.993)*200.;}
  vec3 aw=abs(rd)+.001;float mw=(fbm(rd.yz*5.+1.)*aw.x+fbm(rd.xz*5.+2.)*aw.y+fbm(rd.xy*5.+3.)*aw.z)/(aw.x+aw.y+aw.z);
  c+=vec3(.05,.045,.06)*uStars*exp(-pow(dot(rd,normalize(vec3(.3,.8,-.5)))*3.,2.))*mw;}
 if(uSunSize>0.){float sz=uSunSize;c+=uSunCol*smoothstep(1.-sz*.000055,1.-sz*.00004,sd)*30.*uSunI+uSunCol*pow(sd,900./sz)*2.5*uSunI;}
 if(uPlanet>0.){float pd=dot(rd,uPlanetDir),ang=acos(clamp(pd,-1.,1.));
  if(ang<uPlanetSize*1.02){vec3 tx=normalize(cross(uPlanetDir,vec3(0.,1.,0.))),ty=cross(tx,uPlanetDir);
   vec2 q=vec2(dot(rd,tx),dot(rd,ty))/sin(uPlanetSize);float z=sqrt(max(0.,1.-dot(q,q)));
   vec3 n=tx*q.x+ty*q.y-uPlanetDir*z;float lit=max(dot(n,uSun),0.);
   vec3 pc=mix(uPlanetCol,vec3(.32,.3,.18),smoothstep(.56,.6,fbm(q*2.4+9.)));pc=mix(pc,vec3(1.),smoothstep(.5,.78,fbm(q*5.+3.))*.85);
   c=mix(c,pc*lit*1.4+vec3(.25,.45,1.)*pow(1.-z,3.)*lit*.6,smoothstep(1.,.96,length(q)));}}
 if(uClouds>0.&&rd.y>.01){vec2 q=rd.xz/(rd.y+.06)*2.2+uTime*.006;float cl=fbm(q*1.3)*.6+fbm(q*3.7+4.)*.4;cl=smoothstep(.45,.78,cl)*smoothstep(.01,.2,rd.y)*uClouds;
  float shade=fbm(q*1.3+uSun.xz*.14);
  vec3 cc=mix(vec3(.72,.74,.8)*(.15+.85*uSunI),vec3(1.)*(.1+.95*uSunI),pow(sd,3.))+uSunCol*pow(sd,12.)*.4*uSunI;cc*=.73+.38*smoothstep(.16,.64,shade);
  cc+=uSunCol*pow(sd,18.)*smoothstep(.1,.35,cl)*(1.-smoothstep(.35,.8,cl))*uSunI;
  c=mix(c,cc,cl*.9);}
 if(uRings>0.){vec3 C=vec3(0.,-1.,0.);float dn=dot(rd,uAxis);
  if(abs(dn)>1e-5){float t=dot(C,uAxis)/dn;if(t>0.){vec3 Pp=rd*t,rel=Pp-C;float d=ringDens(length(rel));
   float ps=dot(rel,uSun);float sh=ps<0.?mix(.03,1.,smoothstep(.975,1.025,length(rel-ps*uSun))):1.;
   c=mix(c,mix(vec3(.62,.48,.32),vec3(.98,.96,.91),.65+.35*sin(length(rel)*53.))*(.2+.75*uRingLit)*sh,d*.9*uRings);}}}
 gl_FragColor=vec4(c,1.);
}`;

// Cycles renders of the same crown from two angles. Anchor each view at
// the root, so the crossed close-up views stay together when seen from above.
function woodland(parent,plants){
  const dummy=new THREE.Object3D(),c=new THREE.Color();
  ['canopy0','canopy1','understory0'].forEach((name,index)=>{
    const items=plants.filter(p=>p.kind===index);
    if(!items.length)return;
    const tex=new THREE.TextureLoader().load('whatif/img/'+name+'.webp');
    tex.encoding=THREE.sRGBEncoding;
    const geo=new THREE.PlaneGeometry(1,1).translate([-.145,-.03,-.04][index],.45,0);
    const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:.33,side:THREE.DoubleSide});
    const mesh=new THREE.InstancedMesh(geo,mat,items.length);
    mesh.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:tex,alphaTest:.33,side:THREE.DoubleSide});
    items.forEach(({x,y,z,h,width,angle,light},i)=>{
      dummy.position.set(x,y,z);dummy.rotation.y=angle;dummy.scale.set(width,h,1);
      dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      mesh.setColorAt(i,c.setRGB(light,light*(.93+.13*Math.sin(x)),light*.83));
    });
    mesh.castShadow=true;parent.add(mesh);
  });
}

function terrainMaps(name,x=1,y=1){
  const load=type=>{
    const t=new THREE.TextureLoader().load('whatif/img/'+name+'-'+type+'.webp');
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(x,y);t.anisotropy=4;
    if(type==='diff')t.encoding=THREE.sRGBEncoding;
    return t;
  };
  return {map:load('diff'),normalMap:load('nor_gl')};
}

function make(ctx,name,opt){
  opt=opt||{};const p=P[name],seed=opt.seed||3,renderer=ctx.renderer;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=p.expo;
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(55,1,.05,9000);
  scene.fog=new THREE.FogExp2(new THREE.Color(...p.fog),p.fogD);
  const H=heightFn(p,seed);
  const maps=p.billow?surfaceMaps(p,seed):terrainMaps(p.grass?'sparse_grass':p.crater?'rocky_gravel':'rocky_terrain_02');
  const soil=new THREE.Color(...p.soil).convertSRGBToLinear().multiplyScalar(5.2);
  if(p.billow||p.grass)soil.setRGB(1,1,1);
  const gmat=new THREE.MeshStandardMaterial({map:maps.map,color:soil,normalMap:maps.normalMap,normalScale:new THREE.Vector2(1.4,1.4),roughness:p.rough,metalness:0,vertexColors:true});
  // Keep broad mineral variations visible beyond the fine gravel mip levels.
  if(!p.grass&&!p.billow)gmat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float broad=texture2D(map,vUv*.084).r;
      float strata=texture2D(map,vUv*.022+vec2(.18,.33)).r;
      diffuseColor.rgb*=clamp(1.+(broad-.45)*.85+(strata-.45)*1.24,.48,1.48);`);
  };
  // near ground: 320 m across, finely shaped; far ground: rough shape out to the horizon
  function slab(size,seg,detail,drop){
    const g=new THREE.PlaneGeometry(size,size,seg,seg);g.rotateX(-Math.PI/2);
    const pos=g.attributes.position,col=new Float32Array(pos.count*3);
    // Put the far grid's samples near the visible ridge instead of spacing
    // them uniformly out to the 4.5 km horizon.
    const stretch=v=>v*(.13+.87*Math.abs(v)/(size*.5));
    for(let i=0;i<pos.count;i++){
      const x=stretch(pos.getX(i));
      const z=stretch(pos.getZ(i));
      const r=Math.hypot(x,z);
      const seam=drop?1-sm(136,159,r):0;
      pos.setXYZ(i,x,H(x,z,detail)-seam*6,z);
    }
    g.computeVertexNormals();const n=g.attributes.normal;
    for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),slope=1-n.getY(i),v=fbm(x/40,z/40,3,seed+30)*.5+.5;
      const rk=sm(.12,.35,slope+v*.08);for(let j=0;j<3;j++)col[i*3+j]=(p.tint[j]/Math.max(p.soil[j],.01)*(1-rk)+rk*.8)*(.8+.4*v);}
    g.setAttribute('color',new THREE.BufferAttribute(col,3));
    const m=new THREE.Mesh(g,gmat);m.receiveShadow=true;return m;}
  maps.map.repeat.set(1,1);
  const near=slab(320,220,true,false),far=slab(9000,opt.lite?200:310,false,true);
  // the tiled maps repeat every 5 m everywhere
  [near,far].forEach(m=>{const uv=m.geometry.attributes.uv,pos=m.geometry.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/5+.45*Math.sin(pos.getZ(i)*.09),pos.getZ(i)/5+.4*Math.cos(pos.getX(i)*.1));});
  scene.add(near,far);
  // rocks, half buried, casting real shadows
  if(p.rocks){
    const rg=new THREE.IcosahedronGeometry(1,3),rp=rg.attributes.position,v=new THREE.Vector3();
    for(let i=0;i<rp.count;i++){v.fromBufferAttribute(rp,i);const k=1+.32*fbm(v.x*1.7+3,v.z*1.7+v.y,3,seed+50)+.12*fbm(v.x*5,v.y*5+v.z,2,seed+60);v.multiplyScalar(k);v.y*=.7;rp.setXYZ(i,v.x,v.y,v.z);}
    rg.computeVertexNormals();
    const rmat=new THREE.MeshStandardMaterial({map:maps.map,normalMap:maps.normalMap,color:new THREE.Color(...p.rock).convertSRGBToLinear().multiplyScalar(4.8),roughness:1});
    const rocks=new THREE.InstancedMesh(rg,rmat,p.rocks),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3();
    let s=seed*97+1;const r=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<p.rocks;i++){const a=r()*6.283,d=4+Math.pow(r(),.7)*140,x=Math.cos(a)*d,z=Math.sin(a)*d,size=.15+Math.pow(r(),3)*2.2;
      q.setFromEuler(new THREE.Euler(r()*3,r()*6,r()*3));sc.set(size*(.8+r()*.6),size*(.6+r()*.5),size*(.8+r()*.6));
      m4.compose(new THREE.Vector3(x,H(x,z,true)-size*.25,z),q,sc);rocks.setMatrixAt(i,m4);}
    rocks.castShadow=rocks.receiveShadow=true;scene.add(rocks);
    // Scatter loose fragments around outcrops. One draw call for all sizes.
    if(!p.grass){
      const gravel=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),rmat,opt.lite?460:1150);
      const shade=new THREE.Color();
      for(let i=0;i<gravel.count;i++){
        const a=r()*6.283,d=.65+Math.pow(r(),1.45)*24;
        const x=d*Math.sin(a),z=d*Math.cos(a);
        const bed=Math.max(.12,.45+fbm(x*.24,z*.24,3,seed+9));
        const size=.012+bed*Math.pow(r(),4)*Math.min(.62,d*.067);
        q.setFromEuler(new THREE.Euler(.4*r(),r()*6,.45*r()));
        sc.set(size*(1+r()),size*(p.slab?.28:.38+r()*.55),size);
        m4.compose(v.set(x,H(x,z,true)-.009,z),q,sc);gravel.setMatrixAt(i,m4);
        const k=.39+r()*1.32;gravel.setColorAt(i,shade.setRGB(k,k,k));
      }
      gravel.castShadow=gravel.receiveShadow=true;scene.add(gravel);
    }
  }
  // grass that sways
  let grassMat=null;
  if(p.grass){
    const bg=new THREE.BufferGeometry(),w=.014,hb=1;
    bg.setAttribute('position',new THREE.Float32BufferAttribute([-w,0,0,w,0,0,-w*.7,hb*.45,0,w*.7,hb*.45,0,-w*.35,hb*.8,0,w*.35,hb*.8,0,0,hb,0],3));
    bg.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,.45,1,.45,0,.8,1,.8,.5,1],2));
    bg.setAttribute('normal',new THREE.Float32BufferAttribute(new Array(21).fill(0).map((_,i)=>i%3===1?1:0),3));
    bg.setIndex([0,1,2,1,3,2,2,3,4,3,5,4,4,5,6]);
    grassMat=new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide,roughness:.85});
    grassMat.onBeforeCompile=sh=>{sh.uniforms.uTime={value:0};grassMat.userData.sh=sh;
      sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\nvec4 ip=instanceMatrix[3];float sway=sin(uTime*1.7+ip.x*.21+ip.z*.17)*.5+sin(uTime*3.1+ip.x*.7)*.25;transformed.x+=(sway*.16+.12)*uv.y*uv.y;transformed.z+=sway*.08*uv.y*uv.y;\nvGy=uv.y;').replace('void main() {','varying float vGy;\nvoid main() {');
      sh.fragmentShader=sh.fragmentShader.replace('void main() {','varying float vGy;\nvoid main() {').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.32,1.36,vGy);');};
    const NB=opt.lite?31000:74000,grass=new THREE.InstancedMesh(bg,grassMat,NB),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color();
    let s=seed*31+7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<NB;i++){const a=r()*6.283,d=Math.pow(r(),.94)*29+.42,x=Math.cos(a)*d,z=Math.sin(a)*d,hh=(.045+r()*.18+.21*Math.max(0,fbm(x/4,z/4,2,seed+70)))*(1-sm(11,29,d));
      q.setFromAxisAngle(new THREE.Vector3(0,1,0),r()*6.283);m4.compose(new THREE.Vector3(x,H(x,z,true)-.02,z),q,new THREE.Vector3(1,hh,1));grass.setMatrixAt(i,m4);
      const dry=Math.max(0,fbm(x/14,z/14,2,seed+80))*1.4;c.setRGB(.09+.16*dry+r()*.04,.17+.1*dry+r()*.05,.04+.015*dry);grass.setColorAt(i,c);}
    grass.receiveShadow=true;scene.add(grass);
    const plants=[];
    for(let i=0;i<(opt.lite?240:440);i++){
      const a=r()*6.283,d=19+32*Math.sin(a*3)**2+r()*94;
      const x=d*Math.sin(a),z=d*Math.cos(a),h=5+r()*15;
      plants.push({kind:i%2,x,y:H(x,z,true)-.32,z,h,width:h*(.74+.45*r()),angle:a+Math.PI,light:1.1+r()*1.8});
    }
    woodland(scene,plants);
  }
  // sky
  const SU={uSun:{value:new THREE.Vector3(.5,.4,-.6).normalize()},uSunCol:{value:new THREE.Vector3(...p.sunCol)},uSkyZ:{value:new THREE.Vector3(...p.skyZ)},uSkyH:{value:new THREE.Vector3(...p.skyH)},
    uPlanetDir:{value:new THREE.Vector3(-.3,.2,-.93).normalize()},uPlanetCol:{value:new THREE.Vector3(.18,.35,.75)},uAxis:{value:new THREE.Vector3(0,1,0)},
    uSunI:{value:1},uSunSize:{value:p.sunSize==null?1:p.sunSize},uStars:{value:p.stars||0},uClouds:{value:p.clouds||0},uTime:{value:0},uPlanet:{value:p.planet||0},uPlanetSize:{value:.034},
    uRings:{value:0},uRingLit:{value:1},uHaze:{value:p.fogD>0?1:0}};
  const sky=new THREE.Mesh(new THREE.SphereGeometry(8000,48,24),new THREE.ShaderMaterial({uniforms:SU,side:THREE.BackSide,depthWrite:false,fog:false,
    vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',fragmentShader:SKY_FS}));
  sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky);
  // light
  const sun=new THREE.DirectionalLight(new THREE.Color(...p.sunCol),p.sunI);sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);const sc=sun.shadow.camera;sc.left=sc.bottom=-26;sc.right=sc.top=26;sc.near=1;sc.far=400;sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;
  scene.add(sun,sun.target);
  const hemi=new THREE.HemisphereLight(new THREE.Color(...p.skyH.map(v=>Math.max(v,.08))),new THREE.Color(...p.tint),p.hemi);scene.add(hemi);
  const G={scene,cam,sun,hemi,SU,p,H,grassMat,
    setSun(dir,k){SU.uSun.value.copy(dir).normalize();SU.uSunI.value=k;sun.intensity=p.sunI*k;sun.position.copy(SU.uSun.value).multiplyScalar(150);sun.visible=k>.001;},
    setSky(z,hz,fog){SU.uSkyZ.value.set(...z);SU.uSkyH.value.set(...hz);scene.fog.color.setRGB(...fog);hemi.color.setRGB(...hz);},
    frost(k){gmat.color.setRGB(1+k*1.6,1+k*1.4,1+k*1.6);if(grassMat)grassMat.color.setRGB(1+k*2.2,1+k*1.6,1+k*2.6);},
    render(t,eye,tgt,fov){
      SU.uTime.value=t;if(grassMat&&grassMat.userData.sh)grassMat.userData.sh.uniforms.uTime.value=t;
      cam.fov=fov;cam.aspect=innerWidth/innerHeight;cam.position.copy(eye);cam.lookAt(tgt);cam.updateProjectionMatrix();
      const f=new THREE.Vector3(tgt.x,0,tgt.z).sub(new THREE.Vector3(eye.x,0,eye.z));if(f.lengthSq()>0)f.setLength(Math.min(14,f.length()));
      sun.target.position.set(eye.x+f.x,0,eye.z+f.z);sun.position.copy(sun.target.position).addScaledVector(SU.uSun.value,150);
      renderer.render(scene,cam);},
    dispose(){scene.traverse(o=>{if(o.customDepthMaterial)o.customDepthMaterial.dispose();if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();if(o.material.normalMap)o.material.normalMap.dispose();o.material.dispose();}});
      renderer.shadowMap.enabled=false;renderer.toneMapping=THREE.NoToneMapping;renderer.toneMappingExposure=1;}
  };
  G.setSun(SU.uSun.value,1);
  return G;
}

/* ---------- a spacesuit ---------- */
function astronaut(){
  const g=new THREE.Group();
  const suit=new THREE.MeshStandardMaterial({color:0xbdb8ac,roughness:.78}),dark=new THREE.MeshStandardMaterial({color:0x4f5258,roughness:.55,metalness:.35});
  // Curved gold visor with a reflected horizon and low sun.
  const visor=new THREE.ShaderMaterial({
    vertexShader:`varying vec3 vN; varying vec3 vEye;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        vEye=p.xyz;vN=normalMatrix*normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec3 vN; varying vec3 vEye;
      void main(){
        vec3 n=normalize(vN),eye=normalize(vEye),r=reflect(eye,n);
        float horizon=smoothstep(-.09,.02,r.y+.024*sin(12.*r.x));
        vec3 dusk=mix(vec3(.98,.62,.18),vec3(.1,.052,.03),smoothstep(.0,.82,r.y));
        vec3 tint=mix(vec3(.16,.082,.02)+.08*abs(r.y),dusk,horizon);
        tint+=pow(max(0.,dot(r,normalize(vec3(-.5,.24,.9)))),128.)*vec3(2.,1.7,.8);
        gl_FragColor=vec4(tint+.35*pow(1.-abs(dot(n,eye)),4.),1.);
      }`
  }),red=new THREE.MeshStandardMaterial({color:0xb3262b,roughness:.7});
  const sph=new THREE.SphereGeometry(1,40,28),cyl=new THREE.CylinderGeometry(1,1,1,28);
  const part=(geo,mat,x,y,z,sx,sy,sz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=true;g.add(m);return m;};
  const limb=(a,b,r,mat)=>{a=new THREE.Vector3(...a);b=new THREE.Vector3(...b);const d=b.clone().sub(a),m=new THREE.Mesh(cyl,mat||suit);
    m.position.copy(a).add(b).multiplyScalar(.5);m.scale.set(r,d.length(),r);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=true;g.add(m);
    part(sph,mat||suit,b.x,b.y,b.z,r*1.05,r*1.05,r*1.05);part(sph,mat||suit,a.x,a.y,a.z,r*1.05,r*1.05,r*1.05);};
  part(sph,suit,0,1.22,0,.27,.34,.21);
  const pack=part(new THREE.BoxGeometry(1,1,1,4,4,4),suit,0,1.26,.25,.44,.58,.22);
  const pp=pack.geometry.attributes.position,v=new THREE.Vector3();for(let i=0;i<pp.count;i++){v.fromBufferAttribute(pp,i);const k=1-.12*(Math.abs(v.x*2)**4+Math.abs(v.y*2)**4)*.5;pp.setXYZ(i,v.x*k,v.y,v.z*k);}pack.geometry.computeVertexNormals();
  part(new THREE.BoxGeometry(1,1,1),dark,0,1.1,-.2,.2,.13,.05);
  part(sph,suit,0,1.69,0,.175,.185,.175);
  part(sph,dark,0,1.7,-.072,.165,.153,.14);
  part(sph,visor,0,1.7,-.09,.157,.139,.132);
  const panel=new THREE.BoxGeometry(1,1,1);
  part(panel,dark,0,1.32,-.208,.285,.164,.105);
  part(panel,suit,0,1.32,-.264,.266,.135,.02);
  const bootParts=[];
  for(const side of [-1,1]){
    bootParts.push(part(panel,dark,.15*side,.032,-.05,.175,.052,.26));
    part(panel,dark,.147*side,1.218,-.174,.038,.41,.04);
    bootParts.push(part(cyl,dark,.15*side,.145,0,.092,.049,.092));
    part(sph,side===1?red:dark,.092*side,1.3,-.28,.024,.024,.012);
    const hose=new THREE.CatmullRomCurve3([
      new THREE.Vector3(.11*side,1.1,-.25),new THREE.Vector3(.25*side,.87,-.23),
      new THREE.Vector3(.29*side,.94,.13),new THREE.Vector3(.21*side,1.13,.31)]);
    part(new THREE.TubeGeometry(hose,28,.021,10,false),dark,0,0,0,1,1,1);
    for(let i=0;i<7;i++){
      bootParts.push(part(cyl,i===3?red:suit,.149*side,.26+i*.032,-.01,.092,.018,.092));
    }
  }
  for(let i=0;i<4;i++)part(panel,dark,0,1.335-i*.016,-.277,.083,.008,.01);
  part(cyl,dark,0,1.51,0,.135,.06,.135);
  const armStart=g.children.length;
  limb([-.3,1.42,0],[-.36,1.08,-.06],.078);limb([-.36,1.08,-.06],[-.32,.83,-.12],.07);part(sph,dark,-.32,.77,-.13,.075,.085,.075);
  limb([.3,1.42,0],[.36,1.08,-.06],.078);limb([.36,1.08,-.06],[.32,.83,-.12],.07);part(sph,dark,.32,.77,-.13,.075,.085,.075);
  const arms=[-1,1].map(side=>{
    const pivot=new THREE.Group();
    pivot.position.set(.3*side,1.42,0);
    const parts=g.children.slice(armStart).filter(o=>o.isMesh&&side*o.position.x>0);
    g.add(pivot);
    parts.forEach(o=>pivot.attach(o));
    return pivot;
  });
  g.userData.pose=lift=>{
    arms.forEach((arm,i)=>{
      arm.rotation.x=lift*.95;
      arm.rotation.z=(i?1:-1)*lift*.54;
    });
  };
  part(sph,suit,0,.87,0,.24,.17,.18);
  const legStart=g.children.length;
  limb([-.13,.83,0],[-.15,.47,-.02],.095);limb([-.15,.47,-.02],[-.15,.13,0],.085);
  limb([.13,.83,0],[.15,.47,-.02],.095);limb([.15,.47,-.02],[.15,.13,0],.085);
  const boot=new THREE.SphereGeometry(1,24,16);part(boot,dark,-.15,.07,-.05,.1,.075,.17);part(boot,dark,.15,.07,-.05,.1,.075,.17);

  // Knee flexion counterbalances the arm swing during free flight.
  const legParts=bootParts.concat(g.children.slice(legStart));
  const legs=[-1,1].map(side=>{
    const hip=new THREE.Group(),knee=new THREE.Group();
    hip.position.set(.13*side,.83,0);knee.position.set(.15*side,.47,-.02);
    g.add(hip,knee);
    legParts.filter(m=>side*m.position.x>0).forEach(m=>(m.position.y<.47?knee:hip).attach(m));
    hip.attach(knee);return {hip,knee};
  });
  const swing=g.userData.pose;
  g.userData.pose=lift=>{
    swing(lift*.79);
    legs.forEach(({hip,knee},i)=>{
      hip.rotation.x=lift*(i?.43:.56);
      knee.rotation.x=-lift*(i?.85:.96);
    });
  };
  return g;
}
window.WI_GROUND={make,presets:P,astronaut,woodland,terrainMaps};
window.WI_TERRAIN={astronaut};
})();
