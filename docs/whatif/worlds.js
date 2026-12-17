/* What if you could jump on other worlds?  Stand on each one: generated ground, its own sky and gravity. */
(function(){
const W=[
  {n:'Earth',g:9.81,land:'earth',sun:[.55,.45,.5],h:'Home',p:'A good jump lifts you about half a meter, and you’re back down in two-thirds of a second. Remember that feeling. Everything else gets compared to it.',
   more:'The jump uses the same push everywhere: the speed your legs give you at takeoff, about 3.1 meters per second. Only the gravity changes.'},
  {n:'The Moon',g:1.62,land:'moon',sun:[.75,.28,.35],h:'The Moon',p:'One sixth of Earth’s gravity. The same push sends you three meters up, and you float for almost four seconds. Earth hangs in a black sky.',
   more:'Apollo astronauts found running awkward and settled into a kangaroo hop instead. Their suits weighed as much as they did, which kept the jumps far smaller than this.'},
  {n:'Mars',g:3.71,land:'mars',sun:[.5,.32,.45],h:'Mars',p:'Just over a third of Earth’s pull. A jump clears your own height and lasts a lazy second and a half, under a butterscotch sky.',
   more:'On Mars you’d weigh about 38% of what you do now. The dust in the air makes the daytime sky tan and the sunsets blue.'},
  {n:'Mercury',g:3.70,land:'mercury',sun:[.6,.25,.4],h:'Mercury',p:'Smaller than Jupiter’s moon Ganymede, yet it pulls just as hard as Mars. Mercury is mostly a giant iron core. The Sun looks almost three times bigger.',
   more:'Its surface swings from about 430 °C in the day to −180 °C at night, because there is almost no air to hold the heat.'},
  {n:'Venus',g:8.87,land:'venus',sun:[.3,.7,-.4],h:'Venus',p:'Gravity almost like home, so the jump is almost like home. Everything else is not: 465 °C and air 90 times thicker than ours.',
   more:'The air at Venus’s surface is so dense it would slow a falling person noticeably, a bit like moving through water. The clouds overhead are sulfuric acid.'},
  {n:'Jupiter',g:24.79,land:'jupiter',sun:[.5,.38,.45],h:'Jupiter',p:'Pretend the cloud tops could hold you. You’d feel two and a half times heavier, and your jump would barely clear the height of a book.',
   more:'There is no surface. Jupiter is gas and liquid all the way down, and the pressure would crush you long before you found anything solid.'},
  {n:'Comet 67P',g:.0002,land:'comet',sun:[.6,.3,.45],h:'A comet',p:'The same jump launches you into space. Comet 67P’s gravity is so weak you would never come back down. Watch the ground fall away.',
   more:'In 2014 the Philae lander bounced off 67P twice, flying for nearly two hours on its first bounce. The escape speed is about one meter per second, a gentle jog.'}
];
const V0=Math.sqrt(2*9.81*.5);
WI.register({
  views:['First person','Third person'],defaultView:1,
  id:'worlds',q:'What if you could jump on other worlds?',t1:'How high',t2:'could you jump?',pixel:1,
  hint:'Click or press J to jump · drag to look around · scroll for the next world',
  credit:'Live terrain · Intro maps by Solar System Scope (CC BY 4.0) · default takeoff 3.1 m/s, no air',
  chapters:W.map(w=>({h:w.h,p:w.p,more:w.more})),
  start(ctx){
    const renderer=ctx.renderer,GR=WI_GROUND;
    let G=null;const man=GR.astronaut();
    const big=document.createElement('div');
    big.style.cssText='position:absolute;right:clamp(18px,3vw,40px);top:50%;transform:translateY(-50%);text-align:right;font:italic 400 clamp(40px,5vw,76px)/1 "Instrument Serif",Georgia,serif;color:#f4ede4;text-shadow:0 2px 30px rgba(0,0,0,.6);pointer-events:none;margin-top:90px';
    ctx.fx.appendChild(big);
    let ch=0,view=1,jt=-1,yaw=0,pitch=-.06,vy=0,vp=0,autoJ=1.2,fade=0;
    function show(){const w=W[ch],h=takeoff*takeoff/(2*w.g);big.innerHTML=(w.g<.01?'Forever':(h<1?h.toFixed(2):h.toFixed(1))+' m')+'<div style="font:500 10px/1.4 DM Mono,monospace;letter-spacing:.12em;text-transform:uppercase;color:rgba(244,237,228,.6);margin-top:6px">'+(w.g<.01?'you never come down':'your jump on '+w.n.replace('The ','the '))+'</div>';}
    function setWorld(i){const w=W[i];if(G){G.scene.remove(man);G.dispose();}
      G=GR.make(ctx,w.land,{seed:3+i*7,lite:innerWidth<760});G.scene.add(man);
      G.setSun(new THREE.Vector3(...w.sun),1);}
    setTimeout(()=>ctx.ready(),200);
    let takeoff=V0;
    function jump(){
      if(jt<0||W[ch].g<.01||jt>2*takeoff/W[ch].g+.15){jt=0;autoJ=0}
    }
    return{
      experiment:{name:'Takeoff',value:()=>(takeoff-1)/4,format:x=>(1+x*4).toFixed(2)+' m/s',
        set:x=>{takeoff=1+4*x;show();jt=0;autoJ=0}},
      chapter(i){ch=i;setWorld(i);show();jt=-1;autoJ=WI.reduce?0:1.1;fade=WI.reduce?1:0;},
      view(i){view=i;},
      click(){jump();},key(e){if(e.key==='j'||e.key==='J')jump();},
      drag(dx,dy){vy-=dx*.004;vp-=dy*.003;},
      frame(t,dt){
        const w=W[ch],sm=innerWidth<760;fade=Math.min(1,fade+dt*1.5);
        if(autoJ>0){autoJ-=dt;if(autoJ<=0)jump();}
        let y=0;if(jt>=0)jt+=dt;const tt=Math.max(jt,0);
        if(jt>=0){y=w.g<.01?takeoff*tt:Math.max(0,takeoff*tt-.5*w.g*tt*tt);if(w.g>=.01&&tt>2*takeoff/w.g+1.6&&!WI.reduce)jump();if(w.g<.01&&tt>40)jt=-1;}
        const pan=WI.motion(ctx.cameraDt,.88);
        yaw+=vy*pan.travel;pitch=WI.clamp(pitch+vp*pan.travel,-1,1.1);vy*=pan.decay;vp*=pan.decay;
        const ground=G.H(0,0,true),flight=2*takeoff/w.g;
        const impact=tt-flight;
        const settle=impact>0&&impact<.38?.13*Math.sin(impact*Math.PI/.38)*Math.exp(-impact*4):0;
        if(!WI.reduce)yaw+=dt*.012;
        const fov=sm?68:50;let eye,tgt;
        if(view===0){eye=new THREE.Vector3(0,ground+1.62+y-settle,0);
          const pd=pitch-(w.g<.01?Math.min(.9,y*.02):0);
          tgt=eye.clone().add(new THREE.Vector3(Math.sin(yaw)*Math.cos(pd),Math.sin(pd),-Math.cos(yaw)*Math.cos(pd)));}
        else{const lift=Math.min(y,w.g<.01?60:8),d=(sm?6.2:5)+Math.min(7,lift*.68);
          eye=new THREE.Vector3(Math.sin(yaw)*d,ground+1.6+lift*.55+Math.max(0,pitch+.06)*3,Math.cos(yaw)*d);
          tgt=new THREE.Vector3(0,ground+1.05+lift*.85,0);if(!sm){const side=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));eye.addScaledVector(side,-1.4);tgt.addScaledVector(side,-1.4);}}
        man.userData.pose(Math.min(1,Math.sqrt(y*1.8)));man.visible=view===1;man.position.set(0,ground+y,0);
        man.rotation.y=Math.PI+.5;
        man.rotation.x=settle*.9;
        man.scale.y=1-settle*.65;
        renderer.toneMappingExposure=G.p.expo*fade;
        G.render(t,eye,tgt,fov);
        ctx.reads([['Gravity',w.g<.01?'about 1/50,000 of Earth':(w.g/9.81).toFixed(2)+' × Earth'],['Time in the air',w.g<.01?'forever':(2*takeoff/w.g).toFixed(2)+' s'],['Height right now',y.toFixed(2)+' m']]);
      },
      stop(){big.remove();if(G)G.dispose();man.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}
    };
  }
});
})();
