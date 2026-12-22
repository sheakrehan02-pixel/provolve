/* What if π = 3?  Draw circles on a curved world (a real Earth) and measure them. */
(function(){
const R=6371;
const th3=(()=>{let x=.5;for(let i=0;i<30;i++){const f=Math.sin(x)/x-3/Math.PI,d=(x*Math.cos(x)-Math.sin(x))/(x*x);x-=f/d;}return x;})();   // where sin θ / θ = 3/π
const piAt=th=>th<1e-4?Math.PI:Math.PI*Math.sin(th)/th;
WI.register({
  id:'pi',q:'What if π = 3?',t1:'A world where',t2:'π equals three',pixel:1,
  hint:'Drag to spin the world · scroll for the next chapter',
  credit:'Earth: Solar System Scope, from NASA data (CC BY 4.0) · Milky Way: ESO / S. Brunier (CC BY 4.0) · distances measured along the surface',
  chapters:[
    {h:'Every circle, everywhere',p:'Walk around any circle, then walk straight across it. Divide the two and you always get π, 3.14159… On flat ground, anyway.',
     more:'π is defined by flat geometry. It never changes there, which is why you can’t simply decide that π is 3. But you can stand somewhere that isn’t flat.'},
    {h:'Bigger circles',p:'On a ball, a big circle is drawn on a curved surface. The walk across bulges over the top, so it comes out longer than flat geometry expects. Watch the measured π shrink.',
     more:'This is the trick: the orange circle is centered on the North Pole, and the blue line measures straight across it, over the pole, along the surface.'},
    {h:'π = 3',p:'Draw your circle along the 60th parallel, through Oslo, Helsinki, St. Petersburg and Anchorage, and measure across over the pole. π comes out at exactly 3.',
     more:'The circle is 20,015 km around and 6,672 km across, measured along the ground. Both are real distances you could walk (or sail, or fly) on the real Earth.'},
    {h:'The equator',p:'Grow the circle all the way to the equator. Around it: 40,030 km. Across it, over the pole: 20,015 km. Here, π is 2.',
     more:'Keep going past the equator and the circle starts shrinking again while the distance across keeps growing. At the South Pole, the circle is a point and π is 0.'},
    {h:'Three right angles',p:'Walk from the North Pole down to the equator, turn 90°, walk a quarter of the way around, turn 90° again and head home. A triangle with three right angles: 270°.',
     more:'In flat space a triangle’s angles always add to 180°. Carl Friedrich Gauss measured a giant triangle between three German mountaintops in the 1820s. The story that he was testing whether space itself is curved is probably a legend, but the triangle was real.'},
    {h:'Is our universe curved?',p:'Measurements of the oldest light in the universe say space is flat to within about half a percent. So out there, π stays 3.14159…',
     more:'The Planck satellite mapped the cosmic microwave background and found the universe’s large-scale curvature to be zero within its errors. If it were curved like a ball, π for cosmic-sized circles would be a little less than 3.14159.'}
  ],
  start(ctx){
    const K=WI.space(),{cam,earth,tilt,EU}=K;
    K.load().then(()=>ctx.ready());
    let ch=0,th=.12,thT=.12,tri=0,yaw=0,vy=0,dist=4.6,distT=4.6,diam=1;
    const sunDir=new THREE.Vector3(.8,.9,1).normalize();
    tilt.rotation.x=.95;
    let custom=false;
    return{
      get experiment(){
        if(ch===4)return null;
        return {name:'Latitude',value:()=>1-th/(Math.PI/2),
          format:x=>(x*90).toFixed(1)+'° N',
          set:x=>{custom=true;th=thT=Math.max(.001,(1-x)*Math.PI/2)}};
      },
      chapter(i){custom=false;ch=i;thT=[.12,.12,th3,Math.PI/2,0,th3][i];distT=i===5?11:4.6;if(i===1)th=.12;},
      drag(dx){vy+=dx*.004;},
      frame(t,dt){
        const sm=innerWidth<760;
        if(ch===1&&!custom)thT=Math.min(.46,thT+dt*.045);
        th+=(thT-th)*Math.min(1,dt*(ch===1?3:1.4));
        tri+=((ch===4?1:0)-tri)*Math.min(1,dt*2);
        dist+=(distT-dist)*Math.min(1,dt*1.2);
        diam+=((ch===4?0:1)-diam)*Math.min(1,dt*2);
        EU.uCircle.value=ch===4?0:Math.max(.001,th);EU.uTri.value=tri;EU.uDiam.value=diam;EU.uDiamLon.value=.6;
        const pan=WI.motion(ctx.cameraDt,.92);yaw+=vy*pan.travel;vy*=pan.decay;earth.rotation.y=-t*.025+yaw;
        cam.fov=sm?46:34;
        const lx=sm?0:-1.05*(dist/4.6),ly=0;
        cam.position.set(lx,ly+.15,dist);cam.lookAt(lx,ly,0);
        K.setSun(sunDir,1);EU.uAmb.value=.05;
        K.frame(t);
        if(ch===4)ctx.reads([['The three angles','90° + 90° + 90°'],['Total','270°']]);
        else{const p=piAt(th);ctx.reads([['Measured π',p.toFixed(4)],['Around the circle',Math.round(2*Math.PI*R*Math.sin(th)).toLocaleString()+' km'],['Across, over the pole',Math.round(2*th*R).toLocaleString()+' km']]);}
      },
      stop(){K.dispose();}
    };
  }
});
})();
