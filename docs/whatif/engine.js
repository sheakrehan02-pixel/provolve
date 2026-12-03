/* What if: the player. Each mystery is a short film you can poke at:
   a real-image scene, a big title, one or two sentences per chapter. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const small=()=>innerWidth<760;

/* ---------- real pictures, straight from Wikimedia Commons ---------- */
const ASSETS={
  milkyway:['6/60','ESO_-_Milky_Way.jpg',6000],
  earthDay:['0/04','Solarsystemscope_texture_8k_earth_daymap.jpg',8192],
  earthNight:['b/b3','Solarsystemscope_texture_8k_earth_nightmap.jpg',8192],
  earthClouds:['7/7a','Solarsystemscope_texture_8k_earth_clouds.jpg',8192],
  moon:['d/d1','Solarsystemscope_texture_8k_moon.jpg',8192],
  mars:['7/70','Solarsystemscope_texture_8k_mars.jpg',8192],
  jupiter:['5/5e','Solarsystemscope_texture_8k_jupiter.jpg',4096],
  mercury:['2/27','Solarsystemscope_texture_8k_mercury.jpg',8192],
  venus:['5/57','Solarsystemscope_texture_4k_venus_atmosphere.jpg',4096],
  saturn:['1/1e','Solarsystemscope_texture_8k_saturn.jpg',4096],
  ringAlpha:['7/7d','Solarsystemscope_texture_2k_saturn_ring_alpha.png',2048],
  sun:['a/a4','Solarsystemscope_texture_8k_sun.jpg',4096],
  reactor:['8/87','IAEA_02790015_(5613115146).jpg',1328],
  copter:['6/6b','IAEA_02790036_(5613126700).jpg',3536],
  pripyat:['d/d4','Центр_города_Припять_на_фоне_4_энергоблокаа_ЧАЭС.jpg',3852],
  cliffs:['4/44','NASA’s_Webb_Reveals_Cosmic_Cliffs,_Glittering_Landscape_of_Star_Birth.jpg',14575]
};
function assetURLs(key,want){
  if(window.__WI_LOCAL&&__WI_LOCAL[key])return[__WI_LOCAL[key]];
  const [h,n,ow]=ASSETS[key],e=encodeURIComponent(n).replace(/\(/g,'%28').replace(/\)/g,'%29'),out=[];
  const w=want>=3840?3840:want>=1920?1920:1280;
  if(w<ow){out.push(`https://upload.wikimedia.org/wikipedia/commons/thumb/${h}/${e}/${w}px-${e}`);out.push(`https://thumb.wikimedia.org/wikipedia/commons/thumb/${h}/${e}/${w}px-${e}`);}
  if(ow<=8192)out.push(`https://upload.wikimedia.org/wikipedia/commons/${h}/${e}`);
  return out;
}
const texCache={};
function tex(key,want){
  want=want||(small()?1920:3840);
  const id=key+'@'+want;if(texCache[id])return texCache[id];
  const L=new THREE.TextureLoader();L.setCrossOrigin('anonymous');
  const list=assetURLs(key,want);
  return texCache[id]=new Promise(res=>{
    (function next(i){
      if(i>=list.length){res(null);return;}
      L.load(list[i],t=>{t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());res(t);},undefined,()=>next(i+1));
    })(0);
  });
}
function img(key,want){return assetURLs(key,want||(small()?1920:3840));}

/* ---------- renderer ---------- */
const canvas=$('#c');
let renderer=null;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.outputEncoding=THREE.sRGBEncoding;}catch(e){renderer=null;}
let pixel=1;
function applySize(){if(!renderer)return;renderer.setPixelRatio(Math.min(2,devicePixelRatio||1)*pixel);renderer.setSize(innerWidth,innerHeight,false);}

/* ---------- the films ---------- */
const ORDER=['blackhole','chernobyl','sun','rings','worlds','pi','fourd'];
const FILMS={};
window.WI={register(f){FILMS[f.id]=f;if(waiting&&waiting.id===f.id){const w=waiting;waiting=null;play(w.id,w.step);}},tex,img,clamp,reduce,small,
  ease:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,
  lerp:(a,b,t)=>a+(b-a)*t,smooth:(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);}};
let waiting=null;
function loadFilm(id){
  if(document.querySelector('script[data-film="'+id+'"]'))return;
  const s=document.createElement('script');s.src='whatif/'+id+'.js';s.dataset.film=id;document.head.appendChild(s);
}

const S={film:null,inst:null,ch:0,chT:0,t0:0};
const sim=$('#sim');

function words(el,text){el.innerHTML='';text.split(' ').forEach((w,i)=>{const s=document.createElement('span');s.className='w';s.textContent=w;s.style.transitionDelay=(.15+i*.09)+'s';el.appendChild(s);el.appendChild(document.createTextNode(' '));});}

function open(id,step){
  if(!renderer){showHome();return;}
  if(!FILMS[id]){waiting={id,step};loadFilm(id);showShell(id);return;}
  play(id,step);
}
function showShell(id){
  $('#home').classList.add('hidden');$('#stars').classList.add('hidden');sim.classList.remove('hidden');
  $('#load').classList.remove('done');
}
function play(id,step){
  stop();
  const f=FILMS[id];S.film=f;S.ch=clamp(step|0,0,f.chapters.length-1);
  showShell(id);
  sim.classList.remove('on');
  const n=ORDER.indexOf(id)+1;
  $('#no').textContent='What if · '+String(n).padStart(2,'0');
  words($('#t1'),f.t1);words($('#t2'),f.t2);
  $('#t').setAttribute('aria-label',f.q);
  $('#pn').textContent=String(n).padStart(2,'0');$('#pt').textContent=String(ORDER.length).padStart(2,'0');
  $('#hint').textContent=f.hint||'';
  $('#credit').textContent=f.credit||'';
  document.title=f.q;
  const rail=$('#rail');rail.innerHTML='';
  f.chapters.forEach((c,i)=>{const b=document.createElement('button');b.innerHTML='<span>'+String(i+1).padStart(2,'0')+' '+c.h+'</span><i></i>';b.setAttribute('aria-label','Chapter '+(i+1)+': '+c.h);b.onclick=()=>chapter(i);rail.appendChild(b);});
  pixel=f.pixel||1;applySize();
  $('#reads').innerHTML='';
  const ctx={renderer,THREE,W:innerWidth,H:innerHeight,tex,img,fx:$('#fx'),
    reads(rows){const box=$('#reads');if(box.children.length!==rows.length)box.innerHTML=rows.map(()=>'<div><span></span><b></b></div>').join('');
      rows.forEach((r,k)=>{const d=box.children[k];if(d.children[0].textContent!==r[0])d.children[0].textContent=r[0];if(d.children[1].textContent!==r[1])d.children[1].textContent=r[1];});},
    flash(a){const el=$('#flash');el.style.transition='none';el.style.opacity=a==null?1:a;requestAnimationFrame(()=>{el.style.transition='opacity 1.6s';el.style.opacity=0;});},
    ready(){$('#load').classList.add('done');setTimeout(()=>sim.classList.add('on'),200);},
    get chapter(){return S.ch;}};
  S.ctx=ctx;
  S.inst=f.start(ctx);
  S.t0=performance.now();S.chT=S.t0;
  showChapter(true);
  if(S.inst.chapter)S.inst.chapter(S.ch,-1);
  setTimeout(()=>{if(S.film===f){$('#load').classList.add('done');sim.classList.add('on');}},6000);  // never hang on a slow picture
  ORDER.forEach(o=>{if(o!==id&&Math.abs(ORDER.indexOf(o)-ORDER.indexOf(id))===1)setTimeout(()=>loadFilm(o),2500);});
}
function stop(){
  if(S.inst&&S.inst.stop)S.inst.stop();
  S.inst=null;S.film=null;$('#fx').innerHTML='';
  if(renderer){renderer.setClearColor(0x000000,1);renderer.clear();}
}
function showChapter(first){
  const f=S.film,c=f.chapters[S.ch],box=$('#chap');
  $('#ck').innerHTML='<b>'+String(S.ch+1).padStart(2,'0')+'</b><span>'+c.h+'</span>';
  $('#cp').textContent=c.p;
  const m=$('#cm');m.textContent=c.more||'';m.hidden=true;$('#deeper').hidden=!c.more;$('#deeper').textContent='Go deeper';
  const nx=$('#nextc');
  if(S.ch<f.chapters.length-1){nx.textContent='Next: '+f.chapters[S.ch+1].h+' ↓';nx.hidden=false;}
  else{const n=ORDER[(ORDER.indexOf(f.id)+1)%ORDER.length];nx.textContent='Next mystery →';nx.hidden=false;nx.dataset.film=n;}
  if(S.ch<f.chapters.length-1)delete nx.dataset.film;
  [...$('#rail').children].forEach((b,i)=>{b.classList.toggle('on',i===S.ch);b.classList.toggle('done',i<S.ch);});
  if(!first){box.classList.remove('swap');void box.offsetWidth;box.classList.add('swap');}
  const h=location.hash.replace('#','').split('/')[0];
  if(h===f.id)history.replaceState(null,'','#'+f.id+(S.ch?'/'+S.ch:''));
}
function chapter(i){
  if(!S.film)return;i=clamp(i,0,S.film.chapters.length-1);if(i===S.ch)return;
  const prev=S.ch;S.ch=i;S.chT=performance.now();showChapter(false);
  if(S.inst&&S.inst.chapter)S.inst.chapter(i,prev);
}
function film(d){const i=ORDER.indexOf(S.film?S.film.id:ORDER[0]);location.hash=ORDER[(i+d+ORDER.length)%ORDER.length];}

function showHome(){stop();sim.classList.add('hidden');sim.classList.remove('on');$('#home').classList.remove('hidden');$('#stars').classList.remove('hidden');document.title='What if…';}
function route(){
  const h=location.hash.replace('#','').split('/');
  if(ORDER.includes(h[0])){if(S.film&&S.film.id===h[0]){if(h[1]!=null)chapter(+h[1]);return;}open(h[0],h[1]!=null?+h[1]:0);}
  else showHome();
}
addEventListener('hashchange',route);

/* ---------- input ---------- */
const P={down:false,x:0,y:0,moved:0};
canvas.addEventListener('pointerdown',e=>{P.down=true;P.x=e.clientX;P.y=e.clientY;P.moved=0;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{
  if(S.inst&&S.inst.hover)S.inst.hover(e.clientX/innerWidth,e.clientY/innerHeight);
  if(!P.down)return;const dx=e.clientX-P.x,dy=e.clientY-P.y;P.x=e.clientX;P.y=e.clientY;P.moved+=Math.abs(dx)+Math.abs(dy);
  if(P.moved>5)canvas.classList.add('drag');
  if(S.inst&&S.inst.drag)S.inst.drag(dx,dy);
});
const up=e=>{if(!P.down)return;P.down=false;canvas.classList.remove('drag');
  if(P.moved<6&&S.inst&&S.inst.click)S.inst.click(e.clientX/innerWidth,e.clientY/innerHeight);
  if(P.moved<6&&S.inst&&!S.inst.click&&small())chapter(S.ch+1);};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
let wheelLock=0;
sim.addEventListener('wheel',e=>{if(!S.film)return;e.preventDefault();const now=performance.now();if(now<wheelLock||Math.abs(e.deltaY)<18)return;wheelLock=now+900;chapter(S.ch+(e.deltaY>0?1:-1));},{passive:false});
let ty=null;
sim.addEventListener('touchstart',e=>{ty=e.touches[0].clientY;},{passive:true});
sim.addEventListener('touchend',e=>{if(ty==null)return;const d=ty-e.changedTouches[0].clientY;ty=null;if(Math.abs(d)>70&&P.moved<70)chapter(S.ch+(d>0?1:-1));},{passive:true});
addEventListener('keydown',e=>{
  if(!S.film)return;
  if(e.key==='ArrowDown'||e.key==='PageDown'||e.key===' '){e.preventDefault();chapter(S.ch+1);}
  else if(e.key==='ArrowUp'||e.key==='PageUp'){e.preventDefault();chapter(S.ch-1);}
  else if(e.key==='ArrowRight')film(1);
  else if(e.key==='ArrowLeft')film(-1);
  else if(e.key==='Escape')location.hash='';
  else if(S.inst&&S.inst.key)S.inst.key(e);
});
$('#prevF').onclick=()=>film(-1);$('#nextF').onclick=()=>film(1);
$('#back').onclick=e=>{e.preventDefault();location.hash='';};
$('#deeper').onclick=()=>{const m=$('#cm');m.hidden=!m.hidden;$('#deeper').textContent=m.hidden?'Go deeper':'Less';};
$('#nextc').onclick=e=>{const f=e.currentTarget.dataset.film;if(f)location.hash=f;else chapter(S.ch+1);};
addEventListener('resize',()=>{applySize();if(S.inst&&S.inst.resize)S.inst.resize(innerWidth,innerHeight);});

/* ---------- the loop ---------- */
let last=performance.now(),ft=16,frames=0;
function loop(now){
  requestAnimationFrame(loop);
  if(!S.inst||document.hidden)return;
  const dt=Math.min(.1,(now-last)/1000);last=now;frames++;
  ft=ft*.95+dt*1000*.05;
  if(S.film.pixel&&frames%40===0){   // keep heavy scenes smooth on slower machines
    const max=S.film.pixel;
    if(ft>30&&pixel>.35){pixel*=.85;applySize();}
    else if(ft<18&&pixel<max){pixel=Math.min(max,pixel*1.08);applySize();}
  }
  S.inst.frame((now-S.t0)/1000,dt,(now-S.chT)/1000);
}
requestAnimationFrame(loop);

/* ================= the landing ================= */
(function(){
  const qs=['you fell into a black hole?','you were at Chernobyl the night it exploded?','the Sun suddenly vanished?','Earth had rings like Saturn?','you could jump on other worlds?','π = 3?','we were 4D beings?'];
  const el=$('#typed');let qi=0,ci=0,del=false,wait=0;
  if(reduce){el.textContent=qs[0];return;}
  setInterval(()=>{if(S.film)return;if(wait>0){wait--;return;}const q=qs[qi];
    if(!del){ci++;el.textContent=q.slice(0,ci);if(ci>=q.length){del=true;wait=38;}}
    else{ci-=2;el.textContent=q.slice(0,Math.max(0,ci));if(ci<=0){del=false;qi=(qi+1)%qs.length;wait=6;}}},55);
})();
(function(){
  const c=$('#stars');const g=c.getContext&&c.getContext('2d');if(!g)return;
  let W=0,H=0,mx=0,my=0;const St=[];let sd=3;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let i=0;i<260;i++)St.push([r(),r(),r()*1.4+.2,r()*6.28,r()*.8+.2]);
  function rs(){W=c.width=innerWidth*Math.min(devicePixelRatio||1,2);H=c.height=innerHeight*Math.min(devicePixelRatio||1,2);}
  rs();addEventListener('resize',rs);
  addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;});
  function draw(tm){requestAnimationFrame(draw);if(S.film)return;g.clearRect(0,0,W,H);
    for(const s of St){const a=.35+.65*Math.abs(Math.sin(tm*.0006*s[4]+s[3]));g.fillStyle='rgba(244,237,228,'+(a*.8)+')';
      const x=((s[0]+mx*s[4]*.03)%1)*W,y=((s[1]+my*s[4]*.03)%1)*H;g.beginPath();g.arc(x,y,s[2]*(W/innerWidth),0,6.283);g.fill();}}
  requestAnimationFrame(draw);
})();
if(!matchMedia('(pointer: coarse)').matches&&!reduce){
  document.querySelectorAll('.card').forEach(card=>{
    card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.transform='perspective(900px) rotateY('+(x*5)+'deg) rotateX('+(-y*5)+'deg)';});
    card.addEventListener('pointerleave',()=>{card.style.transform='';});
  });
}
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>{
  if(!renderer){alert('These need WebGL. Turn on hardware acceleration in your browser settings and reload.');return;}
  location.hash=b.dataset.go;}));
$('#surprise').onclick=()=>{location.hash=ORDER[Math.floor(Math.random()*ORDER.length)];};
applySize();route();
})();
