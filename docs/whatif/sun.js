/* What if the Sun suddenly vanished?  Earth from space, real day and night maps. */
(function(){
const fmtT=s=>s<60?Math.round(s)+' s':s<3600?Math.floor(s/60)+' min '+String(Math.round(s%60)).padStart(2,'0')+' s':s<86400*2?(s/3600).toFixed(1)+' hours':s<86400*60?Math.round(s/86400)+' days':(s/86400/365).toFixed(1)+' years';
// [seconds since the Sun vanished, average surface °C, ice on land, ocean ice, city lights]
const ST=[[-500,15,0,0,1],[30,15,0,0,1],[86400,10,.05,0,1],[86400*7,-17,.55,.05,.75],[86400*365,-73,.9,.85,.15],[86400*365*1e3,-240,1,1,0]];
WI.register({
  views:['First person','Third person'],defaultView:1,
  id:'sun',q:'What if the Sun suddenly vanished?',t1:'The day the Sun',t2:'goes dark',pixel:.8,
  hint:'Drag to turn the Earth · scroll for the next chapter',
  credit:'Ground view generated live · Earth: Solar System Scope, from NASA data (CC BY 4.0) · Milky Way: ESO / S. Brunier (CC BY 4.0) · temperatures are scientific estimates',
  chapters:[
    {h:'8 minutes, 20 seconds',p:'Sunlight takes 8 minutes and 20 seconds to reach us. So when the Sun vanishes, nothing happens. Not yet.',
     more:'The Sun in your sky is always the Sun as it was 8 minutes ago. Gravity travels at the speed of light too, so Earth keeps orbiting an empty point for the same 8 minutes.'},
    {h:'Lights out',p:'The last sunlight arrives and day ends everywhere at once. The Moon goes dark too: it was only ever a mirror.',
     more:'The planets would wink out one by one over the next hours as the last light reflected off them reaches us. Jupiter would vanish after about an hour and a half, Neptune after about 8 hours.'},
    {h:'Straight ahead',p:'With nothing to circle, Earth flies off in a straight line at 30 km every second, into the dark between the stars.',
     more:'The rest of the solar system scatters the same way. Earth would leave the Moon’s company intact: the two still orbit each other.'},
    {h:'One week',p:'The average surface falls below −17 °C. Photosynthesis has stopped. Most plants are dying.',
     more:'Big trees could survive for decades on stored sugar, frozen like in winter. Cities could last longer by burning fuel, but power grids would struggle within days.'},
    {h:'One year',p:'About −73 °C. The oceans freeze over, but only on top. The ice is a lid that keeps the water beneath liquid for a very long time.',
     more:'It would take hundreds of thousands of years for the oceans to freeze solid. Earth’s core keeps leaking heat out through the seafloor.'},
    {h:'Still alive down there',p:'Life clings on at deep-sea vents, where Earth’s own heat keeps water warm. A frozen planet drifts through the galaxy, still inhabited.',
     more:'Microbes around hydrothermal vents do not need sunlight at all; they live on chemical energy. Some scientists think life on Earth might have started in exactly such places.'}
  ],
  start(ctx){
    const renderer=ctx.renderer;
    const K=WI.space(),{cam,earth,tilt,EU,SU}=K;
    tilt.rotation.z=-.41;
    const moon=new THREE.Mesh(new THREE.SphereGeometry(.27,64,48),new THREE.MeshStandardMaterial({color:0x888888,roughness:1,metalness:0}));
    moon.position.set(.3,2.5,-8);K.scene.add(moon);
    const sunL=new THREE.DirectionalLight(0xffffff,2.2);K.scene.add(sunL);
    WI.tex('moon',2048).then(t=>{if(t){moon.material.map=t;moon.material.color.set(0xffffff);moon.material.needsUpdate=true;}});
    K.load().then(()=>ctx.ready());
    // first person: you, standing in a field, as the light goes (all generated, no photos)
    const G=WI_GROUND.make(ctx,"earth",{seed:5,lite:innerWidth<760}),EP=WI_GROUND.presets.earth;
    const groundSun=new THREE.Vector3(-.55,.32,-.62).normalize();
    let lyaw=.35,lpitch=.04,lvy=0,lvp=0;
    let view=1;
    const sunDir=new THREE.Vector3(1,.22,.55).normalize();
    let ch=0,cht=0,yaw=0,vy=0,amt=1,drift=0,sim=-500;
    const target=[ -500, 40, 3600*3, 86400*7, 86400*365, 86400*365*5e2 ];
    function place(){const sm=innerWidth<760;cam.fov=sm?48:32;
      const x=sm?0:-.75,y=0;cam.position.set(x,y+.3,sm?4.9:4.4);cam.lookAt(x,y,0);}
    place();
    let override=null;
    return{
      experiment:{name:'Sunlight',value:()=>amt,format:x=>Math.round(100*x)+'%',
        set:x=>{amt=override=x}},
      chapter(i,prev){ch=i;override=null;if(i===0)sim=-500;cht=0;if(prev<0)sim=i?target[i]*.5:-500;if(i>=1&&prev===0)ctx.flash(.12);},
      drag(dx,dy){if(view===0){lvy-=dx*.004;lvp-=dy*.003;}else vy+=dx*.0035;},
      view(i){view=i;},
      resize:place,
      frame(t,dt,ct){
        place();
        // the clock: race through each chapter's time on a log scale
        const tg=target[ch];
        if(ch===0){sim=Math.min(sim+dt*60,-1);}   // a minute of countdown each second
        else{const a=Math.log10(Math.max(1,sim)),b=Math.log10(tg);sim=Math.pow(10,a+(b-a)*Math.min(1,dt*.9));}
        const on=ch===0||sim<1;
        if(override===null)amt+=((on?1:0)-amt)*(1-Math.exp(-dt*(on?2:1.6)));
        let k=0;while(k<ST.length-2&&sim>ST[k+1][0])k++;
        const A=ST[k],B=ST[k+1],f=WI.clamp((Math.log10(Math.max(1,sim))-Math.log10(Math.max(1,A[0])))/(Math.log10(Math.max(1,B[0]))-Math.log10(Math.max(1,A[0]))||1),0,1);
        const T=WI.lerp(A[1],B[1],f);
        EU.uIce.value=WI.lerp(A[2],B[2],f);EU.uOceanIce.value=WI.lerp(A[3],B[3],f);EU.uLights.value=WI.lerp(A[4],B[4],f);
        EU.uAmb.value=.012+.035*(1-amt);SU.uBright.value=.45+.9*(1-amt);
        const pan=WI.motion(ctx.cameraDt,.93);yaw+=vy*pan.travel;vy*=pan.decay;earth.rotation.y=t*.03+yaw;
        drift+=((ch>=2?.14*(ch-1):0)-drift)*(1-Math.exp(-dt*.42));
        moon.position.set(.3+Math.sin(t*.043)*2.1,2.5-.23*Math.sin(t*.073),-8-drift*3);
        tilt.position.set(-drift*.6,0,-drift*3);
        K.setSun(sunDir,amt);sunL.position.copy(sunDir);sunL.intensity=2.2*amt;
        if(view===1){renderer.toneMappingExposure=1;K.frame(t);}
        else{
          const night=1-amt,k=Math.max(amt,.02),nb=[.004,.006,.014].map(v=>v*night);
          G.setSun(groundSun,amt);
          G.setSky(EP.skyZ.map((v,i)=>v*k+nb[i]),EP.skyH.map((v,i)=>v*k+nb[i]*2),EP.fog.map((v,i)=>v*k+nb[i]*1.5));
          G.SU.uStars.value=night;G.SU.uClouds.value=1-EU.uOceanIce.value*.7;G.frost(EU.uIce.value);
          G.hemi.intensity=EP.hemi*(.05+.95*amt)+.06*night;renderer.toneMappingExposure=EP.expo*(1+night*1.8);
          const look=WI.motion(ctx.cameraDt,.88);lyaw+=lvy*look.travel;lpitch=WI.clamp(lpitch+lvp*look.travel,-.6,1.2);lvy*=look.decay;lvp*=look.decay;
          const sm=innerWidth<760,eye=new THREE.Vector3(0,1.7,0),tgt=eye.clone().add(new THREE.Vector3(Math.sin(lyaw)*Math.cos(lpitch),Math.sin(lpitch),-Math.cos(lyaw)*Math.cos(lpitch)));
          G.render(t,eye,tgt,sm?68:55);
        }
        ctx.reads([['Since the Sun vanished',sim<0?'not yet · '+Math.ceil(-sim/60)+' min of light left':fmtT(sim)],
          ['Average temperature',Math.round(T)+' °C'],['Distance flown off course',sim<=0?'none yet':sim*30<1e6?Math.round(sim*30).toLocaleString()+' km':sim*30<1e9?Math.round(sim*30/1e6).toLocaleString()+' million km':(sim*30/1e9).toFixed(1)+' billion km']]);
      },
      stop(){G.dispose();K.dispose();}
    };
  }
});
})();
