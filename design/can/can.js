// Draws a tin-can telephone in ink and coloured pencil. Everything is drawn stroke by stroke.
let S=1; const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const R=rng(41), rr=(a,b)=>a+(b-a)*R();
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), css=(c,a=1)=>`rgba(${c.map(v=>Math.max(0,Math.min(255,v))|0)},${a})`, hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const smooth=(P,closed)=>{const o=[],n=P.length,g=i=>closed?P[(i+n)%n]:P[Math.max(0,Math.min(n-1,i))];for(let i=0;i<(closed?n:n-1);i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),k=Math.max(4,Math.hypot(c[0]-b[0],c[1]-b[1])/2|0);for(let j=0;j<k;j++){const t=j/k,f=m=>.5*(2*b[m]+(c[m]-a[m])*t+(2*a[m]-5*b[m]+4*c[m]-d[m])*t*t+(3*b[m]-a[m]-3*c[m]+d[m])*t*t*t);o.push([f(0),f(1)])}}o.push(closed?o[0]:P[n-1]);return o};
const noise1=step=>{let a=rr(-1,1),b=rr(-1,1),t=0;return d=>{t+=d/step;while(t>=1){t--;a=b;b=rr(-1,1)}const k=t*t*(3-2*t);return a+(b-a)*k}};
function ink(g,P,w=3.2,wob=.8,col='#16130f'){ // a brush pen: the line swells and thins, and the hand shakes a little
  const sx=noise1(38),sy=noise1(38),fx=noise1(11),sw=noise1(26),edge=noise1(3);g.fillStyle=col;let last;
  for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/.45));for(let j=0;j<n;j++){const t=j/n,d=L/n,x=a[0]+(b[0]-a[0])*t+sx(d)*wob+fx(d)*wob*.25,y=a[1]+(b[1]-a[1])*t+sy(d)*wob,e=Math.min(1,(i+t)/5+.45,(P.length-i-t)/5+.45);g.beginPath();g.arc(x,y,Math.max(.4,w/2*(1+sw(d)*.24+edge(d)*.07)*e),0,7);g.fill()}}}
const trace=(g,P)=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath()};
let grain;
function makeGrain(w,h){const n=new Float32Array(w*h),m=new Float32Array(w*h);for(let i=0;i<n.length;i++)n[i]=R();const q=1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0,c=0;for(let v=-q;v<=q;v++)for(let u=-q;u<=q;u++){const yy=y+v,xx=x+u;if(yy<0||xx<0||yy>=h||xx>=w)continue;s+=n[yy*w+xx];c++}m[y*w+x]=(s/c-.5)*(q*2+1)*1.25+.5}grain=m}
// coloured pencil inside a shape. shade(x,y) is 0 (light) to 1 (pressed hard); dir(x,y) is the way the hand moves
function pencil(G,P,color,{dir=()=>-.8,shade=()=>.4,dark,light=.55,dense=1,gap=.3}={}){
  const c=document.createElement('canvas');c.width=G.canvas.width;c.height=G.canvas.height;const g=c.getContext('2d');g.scale(S,S);
  const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);const col=hex(color),dk=dark?hex(dark):mix(col,[20,12,50],.42),lt=mix(col,[255,255,250],light);
  g.save();trace(g,P);g.clip();g.fillStyle=css(mix(col,[255,255,250],.34),.9);g.fillRect(x0,y0,x1-x0,y1-y0);g.lineCap='round';
  const area=(x1-x0)*(y1-y0),n=area*.055*dense|0;
  for(let pass=0;pass<3;pass++)for(let i=0;i<n;i++){const x=rr(x0-6,x1+6),y=rr(y0-6,y1+6),s=shade(x,y);if(pass===2&&R()>s*1.25-.12)continue;if(pass===1&&R()>.35+s)continue;
    const a=dir(x,y)+rr(-.1,.1),L=rr(9,30),bx=Math.cos(a)*L/2,by=Math.sin(a)*L/2,k=rr(-.5,.5)*2.2;
    const base=pass===2?mix(col,dk,Math.min(1,s*1.05)):mix(lt,col,Math.min(1,.45+s*.9+rr(-.2,.2)));g.strokeStyle=css(base.map(v=>v+rr(-9,9)),pass===2?rr(.22,.5):rr(.3,.62));g.lineWidth=rr(.8,1.9);g.beginPath();g.moveTo(x-bx,y-by);g.quadraticCurveTo(x-by*.05+k,y+k,x+bx,y+by);g.stroke()}
  g.restore();
  const X=Math.max(0,x0*S-4|0),Y=Math.max(0,y0*S-4|0),W=Math.min(c.width-X,(x1-x0)*S+8|0),H=Math.min(c.height-Y,(y1-y0)*S+8|0),im=g.getImageData(X,Y,W,H),D=im.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(!D[i+3])continue;const s=shade((X+x)/S,(Y+y)/S),t=grain[(Y+y)*c.width+X+x],hole=Math.max(0,Math.min(1,(t-(.62+s*.5))*5));const k=hole*gap;D[i]+=(255-D[i])*k;D[i+1]+=(253-D[i+1])*k;D[i+2]+=(246-D[i+2])*k}
  g.putImageData(im,X,Y);G.save();G.setTransform(1,0,0,1,0,0);G.drawImage(c,0,0);G.restore()}
const arc=(cx,cy,rx,ry,a,b,n=60)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return[cx+Math.cos(t)*rx,cy+Math.sin(t)*ry]});

window.can=(W,H,o,scale)=>{S=scale;const C=document.createElement('canvas');C.width=W*S;C.height=H*S;const g=C.getContext('2d');g.scale(S,S);makeGrain(C.width,C.height);
  const {l,r,cy,ry,rxl,rxr,silver,band,note}=o,T=cy-ry,B=cy+ry;
  const ring=(x)=>{const k=(x-l)/(r-l);return arc(x,cy,rxl+(rxr-rxl)*k*.5,ry,-Math.PI/2,-Math.PI*1.5)};        // one hoop round the can, top to bottom
  const strip=(a,b)=>[...ring(a),...ring(b).reverse()];
  const roundShade=(hi=.3)=>(x,y)=>{const t=(y-T)/(B-T),d=Math.abs(t-hi)/(t<hi?hi:1-hi);return Math.min(1,.1+Math.pow(Math.max(0,d),1.55)*.95)};
  const along=(x,y)=>-Math.PI/2+.18+(y-cy)/ry*.16;
  // string, behind the can
  const str=smooth(o.string);const rope=(Q,w)=>{ink(g,Q,w+4.6,.35);ink(g,Q,w,.35,'#efe2c3');let acc=0;for(let i=3;i<Q.length-3;i++){acc+=Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]);if(acc>5.2){acc=0;const a=Math.atan2(Q[i+1][1]-Q[i-1][1],Q[i+1][0]-Q[i-1][0])+.9,k=w*.52;ink(g,[[Q[i][0]-Math.cos(a)*k,Q[i][1]-Math.sin(a)*k],[Q[i][0],Q[i][1]],[Q[i][0]+Math.cos(a)*k,Q[i][1]+Math.sin(a)*k]],1.25,.1,'#8a6a3c')}}};
  // drop shadow in pencil, under the can
  pencil(g,smooth([[l+20,B-4],[l+(r-l)*.5,B-1],[r+6,B-6],[r+rxr*.3,B+5],[l+(r-l)*.5,B+13],[l,B+8]],true),'#c9bfae',{dir:()=>.02,shade:(x,y)=>.55-(y-B)/26,light:.3,gap:.9});
  rope(str,o.rope);
  // metal
  const metal={dir:along,shade:(x,y)=>{const t=(y-T)/(B-T);return Math.min(1,roundShade(.27)(x,y)*.85+(t>.5&&t<.6?.16:0))},dark:'#3c4352',light:.8};
  pencil(g,strip(l,r),'#aeb8c4',metal);
  // label
  const a=l+silver,b=r-silver;pencil(g,strip(a,b),o.color,{dir:along,shade:roundShade(.28),dark:o.dark,light:.35,dense:1.15});
  const cols=o.bands;cols.forEach((c,i)=>{const k=band;[[a+i*k,a+(i+1)*k],[b-(i+1)*k,b-i*k]].forEach(([p,q])=>pencil(g,strip(p,q),c,{dir:along,shade:roundShade(.28),light:.3,dense:1.5}))});
  // ribs and edges
  for(let i=0;i<=cols.length;i++){ink(g,ring(a+i*band),i?2.1:3.2,.7);ink(g,ring(b-i*band),i?2.1:3.2,.7)}
  const rib=(x)=>{ink(g,ring(x),2,.6);ink(g,ring(x+4.5).slice(4,-4),1,.5,'#5b6270')};o.ribs.forEach(k=>{rib(l+silver*k);rib(r-silver*k)});
  // open end
  const rim=arc(r,cy,rxr,ry+3,2,Math.PI*2+2.1,96),rim2=arc(r+1,cy,rxr-7,ry-8,2,Math.PI*2+2.1,96);pencil(g,rim,'#c6ced7',{dir:(x,y)=>Math.atan2((y-cy)/ry,(x-r)/rxr)+Math.PI/2,shade:(x,y)=>.2+.5*Math.max(0,(y-cy)/ry),dark:'#4a5160',light:.8});
  pencil(g,rim2,'#4b5060',{dir:along,shade:(x,y)=>Math.max(.25,Math.min(1,.95-(x-r+rxr)/(rxr*2)*.75+(cy-y)/ry*.25)),dark:'#14141c',light:.25,dense:1.6,gap:.18});
  for(const k of[.45,.15,-.2]){ink(g,arc(r+1,cy,(rxr-7)*Math.abs(k)+.1,ry-10,k>0?-1.15:Math.PI-1.1,k>0?1.15:Math.PI+1.1).slice(4,-4),1.2,.5,'#8d93a3')}
  ink(g,rim,3.6,.7);ink(g,rim2,2.6,.7);
  // silhouette
  ink(g,[...arc(l,cy,rxl,ry,-Math.PI/2,-Math.PI*1.5)],4,.8);ink(g,smooth([[l,T],[l+(r-l)*.33,T-.8],[l+(r-l)*.66,T+.6],[r,T-2]]),4,.9);ink(g,smooth([[l,B],[l+(r-l)*.3,B+.9],[l+(r-l)*.7,B-.5],[r,B+2]]),4.4,.9);
  // knot where the string goes in
  const [kx,ky]=o.string[0];pencil(g,arc(kx,ky,o.rope+3.5,o.rope+5,0,Math.PI*2,30),'#e6d3a8',{shade:()=>.4});ink(g,arc(kx,ky,o.rope+3.5,o.rope+5,0,Math.PI*2,30),2.6,.5);ink(g,[[kx-5,ky-5],[kx,ky],[kx+5,ky+4]],1.8,.3);ink(g,[[kx-4,ky+6],[kx,ky],[kx+4,ky-6]],1.8,.3);
  // the paper you write on
  const [nx,ny,nw,nh]=note,cor=[[nx,ny+2],[nx+nw,ny-2],[nx+nw+2,ny+nh-1],[nx-2,ny+nh+2]];
  const side=(p,q,bow)=>smooth([p,[p[0]+(q[0]-p[0])*.33-(q[1]-p[1])/nh*bow*.6,p[1]+(q[1]-p[1])*.33+(q[0]-p[0])/nw*bow*.6],[p[0]+(q[0]-p[0])*.7-(q[1]-p[1])/nh*bow,p[1]+(q[1]-p[1])*.7+(q[0]-p[0])/nw*bow],q]);
  const edges=[side(cor[0],cor[1],-1.6),side(cor[1],cor[2],1.4),side(cor[2],cor[3],1.2),side(cor[3],cor[0],-1.2)],paper=edges.flat();
  g.save();g.translate(4.5,5.5);pencil(g,paper,'#1c3f38',{shade:()=>.85,dir:()=>-.8,gap:.3});g.restore();
  trace(g,paper);g.fillStyle='#fffefa';g.fill();
  for(const y of o.lines)ink(g,smooth([[nx+12,y+rr(-.6,.6)],[nx+nw*.35,y+rr(-.8,.8)],[nx+nw*.7,y+rr(-.8,.8)],[nx+nw-12,y+rr(-.6,.6)]]),1.1,.5,'#9fb4d4');
  edges.forEach(e=>ink(g,e,3.3,.5));
  // tape
  for(const [tx,ty,ta] of o.tape){g.save();g.translate(tx,ty);g.rotate(ta);const q=[[-19,-7],[-16,-3],[-19,1],[-16,5],[-18,8],[18,7],[16,3],[19,0],[16,-4],[18,-8],[-19,-7]];trace(g,q);g.fillStyle='#fbe48c';g.fill();for(let i=0;i<26;i++){const x=rr(-16,16);ink(g,[[x-3,-6],[x,0],[x+2,6]],1,.2,i%3?'#f3cf57':'#fff3b8')}ink(g,q,2,.3);g.restore()}
  // shout marks by the open end
  for(const m of o.marks)ink(g,smooth(m),3.2,.4);
  return C.toDataURL('image/png')};
window.tag=(W,H,color,dark,scale,seed)=>{S=scale;const C=document.createElement('canvas');C.width=W*S;C.height=H*S;const g=C.getContext('2d');g.scale(S,S);makeGrain(C.width,C.height);
  const P=smooth([[22,7],[W*.5,5],[W-12,6],[W-6,14],[W-7,H*.5],[W-6,H-15],[W-13,H-8],[W*.5,H-6],[22,H-8],[7,H*.5]],true);
  g.save();g.translate(2.5,3);trace(g,P);g.fillStyle='#16130f';g.fill();g.restore();pencil(g,P,color,{dir:()=>-.7,shade:(x,y)=>.12+.75*Math.pow(y/H,2.2),dark,light:.35,dense:1.5});ink(g,P,3.4,.6);pencil(g,arc(24,H/2,4.2,4.2,0,7,20),'#ffffff',{shade:()=>0});ink(g,arc(24,H/2,4.2,4.2,0,Math.PI*2,20),2.2,.2);return C.toDataURL('image/png')};
