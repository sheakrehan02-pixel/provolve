/* What if you could jump on other worlds?  Stand on each one: generated ground, its own sky and gravity. */
(function(){
const W=[
  {n:'Earth',g:9.81,land:'earth',sun:[.55,.42,-.5],h:'Home',p:'A good jump lifts you about half a meter, and you’re back down in two-thirds of a second. Remember that feeling. Everything else gets compared to it.',
   more:'The jump uses the same push everywhere: the speed your legs give you at takeoff, about 3.1 meters per second. Only the gravity changes.'},
  {n:'The Moon',g:1.62,land:'moon',sun:[.7,.22,-.45],h:'The Moon',p:'One sixth of Earth’s gravity. The same push sends you three meters up, and you float for almost four seconds. Earth hangs in a black sky.',
   more:'Apollo astronauts found running awkward and settled into a kangaroo hop instead. Their suits weighed as much as they did, which kept the jumps far smaller than this.'},
  {n:'Mars',g:3.71,land:'mars',sun:[.45,.3,-.6],h:'Mars',p:'Just over a third of Earth’s pull. A jump clears your own height and lasts a lazy second and a half, under a butterscotch sky.',
   more:'On Mars you’d weigh about 38% of what you do now. The dust in the air makes the daytime sky tan and the sunsets blue.'},
  {n:'Mercury',g:3.70,land:'mercury',sun:[.5,.2,-.6],h:'Mercury',p:'Smaller than Jupiter’s moon Ganymede, yet it pulls just as hard as Mars. Mercury is mostly a giant iron core. The Sun looks almost three times bigger.',
   more:'Its surface swings from about 430 °C in the day to −180 °C at night, because there is almost no air to hold the heat.'},
  {n:'Venus',g:8.87,land:'venus',sun:[.3,.7,-.4],h:'Venus',p:'Gravity almost like home, so the jump is almost like home. Everything else is not: 465 °C and air 90 times thicker than ours.',
   more:'The air at Venus’s surface is so dense it would slow a falling person noticeably, a bit like moving through water. The clouds overhead are sulfuric acid.'},
  {n:'Jupiter',g:24.79,land:'jupiter',sun:[.5,.32,-.55],h:'Jupiter',p:'Pretend the cloud tops could hold you. You’d feel two and a half times heavier, and your jump would barely clear the height of a book.',
   more:'There is no surface. Jupiter is gas and liquid all the way down, and the pressure would crush you long before you found anything solid.'},
  {n:'Comet 67P',g:.0002,land:'comet',sun:[.6,.25,-.5],h:'A comet',p:'The same jump launches you into space. Comet 67P’s gravity is so weak you would never come back down. Watch the ground fall away.',
   more:'In 2014 the Philae lander bounced off 67P twice, flying for nearly two hours on its first bounce. The escape speed is about one meter per second, a gentle jog.'}
];
const V0=Math.sqrt(2*9.81*.5);
WI.register({
  views:['First person','Third person'],defaultView:1,
  id:'worlds',q:'What if you could jump on other worlds?',t1:'How high',t2:'could you jump?',pixel:.7,
  hint:'Click or press J to jump · drag to look around · scroll for the next world',
  credit:'Every landscape here is generated live, not photographed · same 3.1 m/s takeoff on every world, no air',
  chapters:W.map(w=>({h:w.h,p:w.p,more:w.more})),
  start(ctx){
    const renderer=ctx.renderer,TR=WI_TERRAIN;
    const T=TR.terrain(ctx);
    const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1,.05,5000);
    const man=TR.astronaut();scene.add(man);
    const sunL=new THREE.DirectionalLight(0xffffff,3),hemi=new THREE.HemisphereLight(0x8899bb,0x332211,.6);scene.add(sunL,hemi);
    const shc=document.createElement('canvas');shc.width=shc.height=128;const sg=shc.getContext('2d'),gr=sg.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');sg.fillStyle=gr;sg.fillRect(0,0,128,128);
    const blob=new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.3),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shc),transparent:true,depthWrite:false}));
    blob.rotation.x=-Math.PI/2;blob.position.y=.01;scene.add(blob);
    const big=document.createElement('div');
    big.style.cssText='position:absolute;right:clamp(18px,3vw,40px);top:50%;transform:translateY(-50%);text-align:right;font:italic 400 clamp(40px,5vw,76px)/1 "Instrument Serif",Georgia,serif;color:#f4ede4;text-shadow:0 2px 30px rgba(0,0,0,.6);pointer-events:none;margin-top:90px';
    ctx.fx.appendChild(big);
    let ch=0,view=1,jt=-1,yaw=0,pitch=-.06,vy=0,vp=0,autoJ=1.2,fade=0;
    function show(){const w=W[ch],h=V0*V0/(2*w.g);big.innerHTML=(w.g<.01?'Forever':(h<1?h.toFixed(2):h.toFixed(1))+' m')+'<div style="font:500 10px/1.4 DM Mono,monospace;letter-spacing:.12em;text-transform:uppercase;color:rgba(244,237,228,.6);margin-top:6px">'+(w.g<.01?'you never come down':'your jump on '+w.n.replace('The ','the '))+'</div>';}
    function setWorld(i){const w=W[i];T.use(w.land,i*17.3);const s=new THREE.Vector3(...w.sun).normalize();T.U.uSun.value.copy(s);
      const p=TR.presets[w.land];if(w.land==='venus'){T.U.uSunI.value=.45;}
      sunL.position.copy(s);sunL.color.setRGB(...p.sunCol);sunL.intensity=w.land==='venus'?1.2:3.1;
      hemi.color.setRGB(...p.skyH.map(v=>Math.max(v,.05)));hemi.groundColor.setRGB(...p.c1);hemi.intensity=p.stars?.25:.7;
      if(w.land==='moon')T.U.uPlanetDir.value.set(-.35,.42,-.84).normalize();}
    setWorld(0);setTimeout(()=>ctx.ready(),300);
    function jump(){const w=W[ch],T2=2*V0/w.g;if(jt<0||w.g<.01||(performance.now()/1000-jt)>T2+.15)jt=performance.now()/1000;}
    return{
      chapter(i){ch=i;setWorld(i);show();jt=-1;autoJ=1.1;fade=0;},
      view(i){view=i;},
      click(){jump();},key(e){if(e.key==='j'||e.key==='J')jump();},
      drag(dx,dy){vy-=dx*.004;vp-=dy*.003;},
      frame(t,dt){
        const w=W[ch],sm=innerWidth<760;fade=Math.min(1,fade+dt*1.5);
        if(autoJ>0){autoJ-=dt;if(autoJ<=0)jump();}
        let y=0;const tt=jt>=0?performance.now()/1000-jt:0;
        if(jt>=0){y=w.g<.01?V0*tt:Math.max(0,V0*tt-.5*w.g*tt*tt);if(w.g>=.01&&tt>2*V0/w.g+1.6)jump();if(w.g<.01&&tt>40)jt=-1;}
        yaw+=vy;pitch=WI.clamp(pitch+vp,-1,1.1);vy*=.88;vp*=.88;
        if(!WI.reduce)yaw+=dt*.012;
        const fov=sm?68:52;cam.fov=fov;cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
        let eye,tgt;
        if(view===0){eye=new THREE.Vector3(0,1.62+y,0);
          const pd=pitch-(w.g<.01?Math.min(.9,y*.02):0);
          tgt=eye.clone().add(new THREE.Vector3(Math.sin(yaw)*Math.cos(pd),Math.sin(pd),-Math.cos(yaw)*Math.cos(pd)));}
        else{const d=sm?6.2:5.2,lift=Math.min(y,w.g<.01?60:8);
          eye=new THREE.Vector3(Math.sin(yaw)*d,1.75+lift*.55+Math.max(0,pitch+.06)*3,Math.cos(yaw)*d);
          tgt=new THREE.Vector3(0,1+lift*.85,0);if(!sm){const side=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));eye.addScaledVector(side,-1.5);tgt.addScaledVector(side,-1.5);}}
        T.U.uExpo.value=TR.presets[w.land].expo*fade;
        T.view(eye,tgt,fov);T.render(t);
        man.visible=view===1;blob.visible=view===1;
        if(view===1){man.position.y=y;man.rotation.y=Math.PI+.35;
          blob.material.opacity=Math.max(0,1-y/6);blob.scale.setScalar(1+y*.15);
          cam.position.copy(eye);cam.lookAt(tgt);
          renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,cam);renderer.autoClear=true;}
        ctx.reads([['Gravity',w.g<.01?'about 1/50,000 of Earth':(w.g/9.81).toFixed(2)+' × Earth'],['Time in the air',w.g<.01?'forever':(2*V0/w.g).toFixed(2)+' s'],['Height right now',y.toFixed(2)+' m']]);
      },
      stop(){big.remove();T.dispose();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}
    };
  }
});
})();
