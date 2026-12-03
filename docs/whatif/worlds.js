/* What if you could jump on other worlds?  Real planet maps, and a jump with the real gravity of each. */
(function(){
const W=[
  {n:'Earth',g:9.81,tex:'earthDay',h:'Home',p:'A good jump lifts you about half a meter, and you’re back down in two-thirds of a second. Remember that feeling. Everything else gets compared to it.',
   more:'The jump uses the same push everywhere: the speed your legs give you at takeoff, about 3.1 meters per second. Only the gravity changes.'},
  {n:'The Moon',g:1.62,tex:'moon',h:'The Moon',p:'One sixth of Earth’s gravity. The same push sends you three meters up, and you float for almost four seconds.',
   more:'Apollo astronauts found running awkward and settled into a kangaroo hop instead. Their suits weighed as much as they did, which kept the jumps far smaller than this.'},
  {n:'Mars',g:3.71,tex:'mars',h:'Mars',p:'Just over a third of Earth’s pull. A jump clears your own height and lasts a lazy second and a half.',
   more:'On Mars you’d weigh about 38% of what you do now. Muscles and bones weaken in low gravity, so the first Mars settlers would need to exercise hard.'},
  {n:'Mercury',g:3.70,tex:'mercury',h:'Mercury',p:'Smaller than Jupiter’s moon Ganymede, yet it pulls just as hard as Mars. Mercury is mostly a giant iron core.',
   more:'Its surface swings from about 430 °C in the day to −180 °C at night, because there is almost no air to hold the heat.'},
  {n:'Venus',g:8.87,tex:'venus',h:'Venus',p:'Gravity almost like home, so the jump is almost like home. Everything else is not: 465 °C and air 90 times thicker than ours.',
   more:'The air at Venus’s surface is so dense it would slow a falling person noticeably, a bit like moving through water. The thick clouds you see are sulfuric acid.'},
  {n:'Jupiter',g:24.79,tex:'jupiter',h:'Jupiter',p:'If there were somewhere to stand, you’d feel two and a half times heavier. Your jump barely clears the height of a book.',
   more:'There is no surface. Jupiter is gas and liquid all the way down, and the pressure would crush you long before you found anything solid.'},
  {n:'Comet 67P',g:.0002,tex:null,h:'A comet',p:'The same jump launches you into space. Comet 67P’s gravity is so weak you would never come back down.',
   more:'In 2014 the Philae lander bounced off 67P twice, flying for nearly two hours on its first bounce. The escape speed is about one meter per second, a gentle jog.'}
];
const V0=Math.sqrt(2*9.81*.5);
const FIG='<svg viewBox="0 0 40 100" aria-hidden="true"><circle cx="20" cy="9" r="8"/><path d="M11 20q9-4 18 0l3 30q-3 2-5 0l-2-18-1 26 3 38q-3 3-6 0l-3-30-3 30q-3 3-6 0l3-38-1-26-2 18q-2 2-5 0z"/></svg>';
WI.register({
  views:['First person','Third person'],defaultView:1,
  id:'worlds',q:'What if you could jump on other worlds?',t1:'How high',t2:'could you jump?',pixel:1,
  hint:'Click or press J to jump · scroll for the next world',
  credit:'Photos: NASA (Apollo 11; Mars from the Curiosity rover), Luc Viatour (CC BY-SA 3.0) · planet maps: Solar System Scope, from NASA data (CC BY 4.0) · Milky Way: ESO / S. Brunier (CC BY 4.0) · same 3.1 m/s takeoff on every world, no air',
  chapters:W.map(w=>({h:w.h,p:w.p,more:w.more})),
  start(ctx){
    const renderer=ctx.renderer;
    const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,innerWidth/innerHeight,.01,500);
    const K=WI.space({clouds:false});scene.add(K.sky);   // reuse the Milky Way backdrop
    const sunL=new THREE.DirectionalLight(0xffffff,2.6);sunL.position.set(4,1.4,3);scene.add(sunL);scene.add(new THREE.AmbientLight(0x223044,.25));
    const mk=()=>new THREE.Mesh(new THREE.SphereGeometry(1,128,96),new THREE.MeshStandardMaterial({color:0x777777,roughness:.95,metalness:0,transparent:true}));
    const P=[mk(),mk()];P.forEach(m=>scene.add(m));
    const comet=new THREE.Mesh((()=>{const g=new THREE.SphereGeometry(1,160,120),p=g.attributes.position,v=new THREE.Vector3();
      for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=1+.26*Math.sin(v.x*2.1+1)*Math.cos(v.y*1.7)+.1*Math.sin(v.z*5.3+v.x*3)+.04*Math.sin(v.y*11+v.z*7)+.025*Math.sin(v.x*23+v.y*17)*Math.sin(v.z*19)+.005*Math.sin(v.x*61+v.z*47);
        const neck=1-.35*Math.exp(-Math.pow(v.y*2.2,2));v.multiplyScalar(n);v.x*=neck;v.z*=neck;v.y*=1.35;p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();return g;})(),
      new THREE.MeshStandardMaterial({color:0x34312e,roughness:1,metalness:0,transparent:true}));
    scene.add(comet);
    const texs={};let loaded=0;
    W.forEach(w=>{if(w.tex)WI.tex(w.tex,2048).then(t=>{texs[w.tex]=t;if(++loaded>=2)ctx.ready();});});
    setTimeout(()=>ctx.ready(),2500);
    K.load();
    // the jumper and a measuring pole, drawn over the scene
    const box=document.createElement('div');box.className='jumpbox';
    box.innerHTML='<style>.jumpbox{position:absolute;inset:0;pointer-events:none;font:500 10px/1 "DM Mono",monospace;letter-spacing:.1em;color:rgba(244,237,228,.7)}'+
      '.jumpbox .pole{position:absolute;width:1px;background:rgba(244,237,228,.4)}.jumpbox .tk{position:absolute;left:0;width:10px;height:1px;background:rgba(244,237,228,.6)}'+
      '.jumpbox .tk span{position:absolute;left:16px;top:-5px;white-space:nowrap}.jumpbox .fig{position:absolute;width:18px;height:46px;fill:#f4ede4;filter:drop-shadow(0 0 12px rgba(255,220,180,.35));transform-origin:50% 100%}'+
      '.jumpbox .fig svg{width:100%;height:100%;display:block}.jumpbox .gr{position:absolute;height:1px;background:linear-gradient(90deg,transparent,rgba(244,237,228,.55),transparent)}'+
      '.jumpbox .big{position:absolute;font:italic 400 clamp(40px,5vw,72px)/1 "Instrument Serif",Georgia,serif;letter-spacing:0;color:#f4ede4;text-shadow:0 2px 30px rgba(0,0,0,.7)}'+
      '.jumpbox .big small{display:block;font:500 10px/1.4 "DM Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:rgba(244,237,228,.6);margin-top:6px}</style>'+
      '<div class="pole"></div><div class="gr"></div><div class="fig">'+FIG+'</div><div class="big"></div>';
    ctx.fx.appendChild(box);
    const pole=box.querySelector('.pole'),fig=box.querySelector('.fig'),gr=box.querySelector('.gr'),big=box.querySelector('.big');
    let ch=0,cur=0,mix=1,jt=-1,yaw=0,vy=0,autoJ=1.2,peak=0;
    function setPlanet(i){
      const w=W[i],m=P[cur^1];cur^=1;
      if(w.tex){const t=texs[w.tex];m.material.map=t||null;m.material.color.set(t?0xffffff:[0x6b8fb8,0x8a8a8a,0xb35a35,0x8c8378,0xd8c08a,0xc9a27a][i]||0x888888);m.material.needsUpdate=true;}
      mix=0;
    }
    function layout(){
      const sm=innerWidth<760,w=W[ch],h=Math.pow(V0,2)/(2*w.g);
      const x=sm?innerWidth*.78:innerWidth*.5,base=sm?innerHeight*.62:innerHeight*.8,top=sm?innerHeight*.3:innerHeight*.18;
      const maxH=w.g<.01?3:h,ppm=(base-top)/Math.max(maxH,.6);
      pole.style.cssText=`left:${x}px;top:${top}px;height:${base-top}px`;
      gr.style.cssText=`left:${x-60}px;width:120px;top:${base}px`;
      [...box.querySelectorAll('.tk')].forEach(e=>e.remove());
      const step=maxH>2?1:maxH>.9?.5:maxH>.3?.1:.05;
      for(let v=step;v<=maxH+1e-6;v+=step){const d=document.createElement('div');d.className='tk';d.style.cssText=`left:${x}px;top:${base-v*ppm}px`;d.innerHTML='<span>'+(+v.toFixed(2))+' m</span>';box.appendChild(d);}
      big.style.cssText=sm?`left:18px;top:${innerHeight*.33}px`:`left:${x+90}px;top:${top}px`;
      return{x,base,ppm,h,T:2*V0/w.g};
    }
    let L=layout();
    // first person: real photographs where people (or rovers) have stood; elsewhere, the planet's own horizon
    const PHOTO={0:['field','center 70%'],1:['aldrin','center 62%'],2:['marsGround','center 60%']};
    const fpv=document.createElement('div');fpv.style.cssText='position:absolute;inset:0;opacity:0;transition:opacity .9s;overflow:hidden';
    fpv.innerHTML='<div style="position:absolute;left:-4%;right:-4%;top:-30%;bottom:-6%;background-size:cover;will-change:transform"></div>';
    ctx.fx.insertBefore(fpv,box);const fph=fpv.firstChild;let view=1;
    function fpPhoto(){const p=PHOTO[ch];if(p){fph.style.backgroundImage='url("'+WI.img(p[0],1920)[0]+'")';fph.style.backgroundPosition=p[1];}}
    function jump(){if(jt<0||(performance.now()/1000-jt)>L.T+.2||W[ch].g<.01){jt=performance.now()/1000;peak=0;}}
    function show(i){const w=W[i],h=Math.pow(V0,2)/(2*w.g);
      big.innerHTML=w.g<.01?'Forever<small>you never come down</small>':(h<1?h.toFixed(2):h.toFixed(1))+' m<small>your jump on '+w.n.replace('The ','the ')+'</small>';}
    show(0);
    return{
      chapter(i,prev){ch=i;if(prev>=0)setPlanet(i);else{const m=P[cur];const w=W[i];const FB=[0x6b8fb8,0x8a8a8a,0xb35a35,0x8c8378,0xd8c08a,0xc9a27a];m.material.color.set(FB[i]||0x888888);const go=()=>{const t=texs[w.tex];if(t){m.material.map=t;m.material.color.set(0xffffff);m.material.needsUpdate=true;}};go();setTimeout(go,1500);setTimeout(go,4000);mix=1;}
        L=layout();show(i);jt=-1;autoJ=1;this.view(view);},
      click(){jump();},
      view(i){view=i;const has=!!PHOTO[ch];fpv.style.opacity=i===0&&has?1:0;pole.style.opacity=fig.style.opacity=i===0?0:1;box.querySelectorAll('.tk,.gr').forEach(e=>e.style.opacity=i===0?0:1);fpPhoto();},
      key(e){if(e.key==='j'||e.key==='J')jump();},
      drag(dx){vy+=dx*.004;},
      resize(){L=layout();},
      frame(t,dt){
        const sm=innerWidth<760,w=W[ch];
        cam.aspect=innerWidth/innerHeight;cam.fov=30;cam.position.set(0,0,sm?9:7.2);cam.lookAt(0,0,0);cam.updateProjectionMatrix();
        mix=Math.min(1,mix+dt*.8);const e=WI.ease(mix);
        const px=sm?0:2.1,py=sm?-1.9:0,R=sm?1.7:1.75;
        const isComet=w.g<.01;
        P[cur].material.opacity=isComet?1-e:e;P[cur^1].material.opacity=1-e;
        P[cur].visible=!isComet||e<1;P[cur^1].visible=e<1;
        P[cur].scale.setScalar(R*(.85+.15*e));P[cur^1].scale.setScalar(R*(1+.25*e));
        P.forEach(m=>{m.position.set(px,py,0);m.rotation.y+=dt*.05+vy;});
        comet.visible=isComet;comet.material.opacity=isComet?e:0;comet.position.set(px,py,0);comet.scale.setScalar(R*.42);comet.rotation.y+=dt*.12+vy;comet.rotation.z=.4;
        vy*=.9;
        if(autoJ>0){autoJ-=dt;if(autoJ<=0)jump();}
        // the jump, in real time with this world's gravity
        let y=0,sq=1;
        if(jt>=0){const tt=performance.now()/1000-jt;
          y=Math.max(0,V0*tt-.5*w.g*tt*tt);if(isComet)y=V0*tt;
          if(tt<.08)sq=.86;else if(!isComet&&tt>L.T&&tt<L.T+.12)sq=.88;
          if(!isComet&&tt>L.T+1.4)jump();}
        const ypx=Math.min(y*L.ppm,innerHeight*1.5);
        fig.style.left=(L.x-9)+'px';fig.style.top=(L.base-46-ypx)+'px';fig.style.transform=`scaleY(${sq})`;
        const tt=jt>=0?performance.now()/1000-jt:0;
        ctx.reads([['Gravity',w.g<.01?'about 1/50,000 of Earth':(w.g/9.81).toFixed(2)+' × Earth'],['Time in the air',isComet?'forever':(2*V0/w.g).toFixed(2)+' s'],
          ['Height right now',(isComet?y:Math.max(0,y)).toFixed(2)+' m']]);
        if(view===0){
          const fy=isComet?y:y;const lift=Math.min(fy/Math.max(L.h,.3),isComet?50:1);
          if(PHOTO[ch]){fph.style.transform=`translateY(${(lift*innerHeight*.32).toFixed(1)}px) scale(1.02)`;}
          else{ // standing on the planet: eye height, rising with the jump
            const up=new THREE.Vector3(0,1,0),c=new THREE.Vector3(px,py,0),rr=(isComet?R*.42:R);
            cam.position.copy(c).addScaledVector(up,rr*(1.012+.06*Math.min(lift,isComet?40:1)));
            cam.lookAt(c.x,c.y+rr*.8,-rr*2.2);cam.fov=60;cam.updateProjectionMatrix();
          }
        }
        if(!(view===0&&PHOTO[ch]))renderer.render(scene,cam);
      },
      stop(){box.remove();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}
    };
  }
});
})();
