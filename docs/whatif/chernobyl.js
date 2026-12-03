/* What if you were at Chernobyl the night it exploded?  Real photographs, graded to the hour, with light and smoke drawn over them. */
(function(){
// where Reactor 4 sits in the Pripyat photograph (it is under the arch today)
const R4={u:.64,v:.37};
const P_ASPECT=3852/2167;
WI.register({
  id:'chernobyl',q:'What if you were at Chernobyl the night it exploded?',t1:'The night',t2:'it exploded',pixel:1,
  hint:'Scroll through the night · the numbers are the real timeline',
  credit:'Photos: Konung yaropolk (CC BY-SA 4.0); IAEA Imagebank (CC BY-SA 2.0) · the arch over Reactor 4 in the city view was built in 2016',
  chapters:[
    {h:'An ordinary night',p:'Pripyat: 49,000 people, average age 26, built for the workers of the power plant 3 km away. Tonight Reactor 4 is running a delayed safety test.',
     more:'The test asked a simple question: if the power went out, could the slowing turbines keep the cooling pumps running until the diesel generators started? It had been postponed by ten hours, so a night shift that hadn’t prepared for it ran it.'},
    {h:'The test',p:'Power is cut for the test. The reactor stalls at a dangerously low, unstable level. To push it back up, operators pull out almost every control rod.',
     more:'At low power, the RBMK reactor design became unstable: more steam in the core meant more reaction, not less. The safety rules said at least 15 rods had to stay in. By the end, only about 6 to 8 were.'},
    {h:'1:23:44 AM',p:'The emergency stop, AZ-5, is pressed. A design flaw makes things worse for a few seconds. Power surges about a hundredfold. Steam blows the 1,000-tonne lid off the reactor.',
     more:'The control rods had graphite tips that briefly increased the reaction as they entered the core. A second explosion seconds later threw burning graphite and fuel across the site.'},
    {h:'The blue glow',p:'Witnesses saw a pillar of blue light above the ruins: air glowing from the radiation. Burning graphite pours radioactive smoke into the night sky.',
     more:'In Pripyat, many people slept through it. Some went to a railway bridge to watch the glow, not knowing what it meant. The fire burned for about ten days.'},
    {h:'The firefighters',p:'They came within minutes, in ordinary gear, with no warning about radiation. They stopped the fire spreading to the other reactors.',
     more:'Two plant workers died on the night. Twenty-eight more people, many of them firefighters and staff, died of acute radiation sickness in the weeks after.'},
    {h:'Evacuation',p:'36 hours later, about 1,200 buses carried the whole of Pripyat away in three hours. People were told to pack for three days. Nobody came back.',
     more:'Helicopters dropped thousands of tonnes of sand, clay, lead and boron onto the burning reactor. Eventually about 350,000 people were moved from the area around the plant.'},
    {h:'Today',p:'A forest grows through the empty city. Since 2016 a steel arch, the largest movable land structure ever built, covers Reactor 4.',
     more:'The New Safe Confinement is 108 m tall and was slid into place on rails. The exclusion zone has become an accidental wildlife refuge for wolves, elk and lynx.'}
  ],
  start(ctx){
    const fx=ctx.fx;
    const css='<style>.cb{position:absolute;inset:0;overflow:hidden;background:#000}.cb .ph{transition:opacity 1.8s,filter 2.4s}.cb canvas{position:absolute;inset:0;width:100%;height:100%}.cb .tint{position:absolute;inset:0;transition:opacity 2s;pointer-events:none}</style>';
    fx.insertAdjacentHTML('beforeend',css+'<div class="cb"><div class="ph" id="cbA"></div><div class="ph" id="cbB"></div><div class="ph" id="cbC"></div><div class="tint" id="cbT"></div><canvas id="cbFx"></canvas></div>');
    const A=fx.querySelector('#cbA'),B=fx.querySelector('#cbB'),Cc=fx.querySelector('#cbC'),T=fx.querySelector('#cbT'),cv=fx.querySelector('#cbFx'),g=cv.getContext('2d');
    const url=k=>'url("'+WI.img(k)[0]+'")';
    A.style.backgroundImage=url('pripyat');B.style.backgroundImage=url('reactor');Cc.style.backgroundImage=url('copter');
    B.style.backgroundPosition='center 30%';
    const im=new Image();im.onload=()=>ctx.ready();im.onerror=()=>ctx.ready();im.src=WI.img('pripyat')[0];
    let W=0,H=0,D=1,ch=0,ct=0,shake=0,P=[];
    function size(){D=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;g.setTransform(D,0,0,D,0,0);}
    size();
    function r4(){ // photo coords to screen, for background-size:cover inside a box 8% bigger than the screen
      const bw=W*1.08,bh=H*1.08,s=Math.max(bw/P_ASPECT,bh),pw=s*P_ASPECT,ph=s;
      return{x:-W*.04+(bw-pw)/2+R4.u*pw,y:-H*.04+(bh-ph)/2+R4.v*ph,s:pw};
    }
    const GRADE=[
      {a:'brightness(.34) saturate(.45) contrast(1.15)',t:'linear-gradient(180deg,rgba(8,14,40,.75),rgba(5,8,22,.55))'},
      {a:'brightness(.26) saturate(.35) contrast(1.2)',t:'linear-gradient(180deg,rgba(6,10,32,.8),rgba(4,6,18,.65))'},
      {a:'brightness(.3) saturate(.5) contrast(1.25)',t:'linear-gradient(180deg,rgba(40,10,6,.55),rgba(8,6,14,.6))'},
      {a:'brightness(.28) saturate(.4) contrast(1.25)',t:'linear-gradient(180deg,rgba(6,12,36,.7),rgba(4,6,16,.6))'}
    ];
    function setScene(i){
      const which=i<=3?A:i===4?B:i===5?Cc:A;
      [A,B,Cc].forEach(e=>e.classList.toggle('on',e===which));
      if(i<=3){A.style.filter=GRADE[i].a;T.style.background=GRADE[i].t;T.style.opacity=1;}
      else if(i===6){A.style.filter='saturate(.92) contrast(1.04)';T.style.background='linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,.35))';T.style.opacity=1;}
      else{(i===4?B:Cc).style.filter='grayscale(1) contrast(1.15) brightness(.8)';T.style.background='linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,.55))';T.style.opacity=1;}
    }
    function clock(){
      const s=[['Apr 25, 1986 · 11:00 PM','1,600 MW'],['Apr 26 · 1:23:04 AM','200 MW'],['Apr 26 · 1:23:44 AM','~30,000 MW'],['Apr 26 · 1:40 AM','destroyed'],['Apr 26 · morning','destroyed'],['Apr 27 · 2:00 PM','sealed off'],['Today','shut down for good']][ch];
      ctx.reads([['Date and time',s[0]],['Reactor 4 power',s[1]],['People in Pripyat',ch<5?'49,000':'0']]);
    }
    return{
      chapter(i,prev){ch=i;ct=0;setScene(i);clock();if(i===2&&prev!==-1){ctx.flash(.95);shake=1;}if(i===2&&prev===-1)shake=.6;P=[];},
      resize:size,
      frame(t,dt){
        ct+=dt;
        // slow camera drift over the photograph
        const z=1+.04*Math.sin(t*.05)+ct*.004;
        shake=Math.max(0,shake-dt*.7);
        const sx=(Math.random()-.5)*28*shake*shake,sy=(Math.random()-.5)*22*shake*shake;
        [A,B,Cc].forEach(e=>{e.style.transform=`translate(${sx}px,${sy}px) scale(${z})`;});
        g.clearRect(0,0,W,H);
        const p=r4();p.x=W/2+(p.x-W/2)*z+sx;p.y=H/2+(p.y-H/2)*z+sy;
        // the fire, the glow and the smoke
        if(ch===2||ch===3){
          const k=ch===2?Math.min(1,ct*1.5):1,fl=.85+.15*Math.sin(t*13)*Math.sin(t*7.3);
          let gr=g.createRadialGradient(p.x,p.y,0,p.x,p.y,p.s*.22);
          gr.addColorStop(0,`rgba(255,190,110,${.85*k*fl})`);gr.addColorStop(.25,`rgba(255,90,30,${.45*k*fl})`);gr.addColorStop(1,'rgba(120,20,0,0)');
          g.globalCompositeOperation='lighter';g.fillStyle=gr;g.fillRect(0,0,W,H);
          if(ch===3){const bw=p.s*.035;const lg=g.createLinearGradient(0,p.y,0,0);lg.addColorStop(0,'rgba(140,190,255,.55)');lg.addColorStop(.6,'rgba(110,160,255,.18)');lg.addColorStop(1,'rgba(110,160,255,0)');
            g.fillStyle=lg;g.filter='blur(6px)';g.fillRect(p.x-bw/2,0,bw,p.y);g.filter='blur(22px)';g.fillRect(p.x-bw*1.6,0,bw*3.2,p.y);g.filter='none';}
          g.globalCompositeOperation='source-over';
          if(P.length<(ch===2?160:220)&&!WI.reduce)for(let n=0;n<4;n++)P.push({x:p.x+(Math.random()-.5)*p.s*.06,y:p.y,vx:(Math.random()-.5)*12+6,vy:-20-Math.random()*40,l:0,L:4+Math.random()*6,e:Math.random()<.35});
          P.forEach(q=>{q.l+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx+=dt*4;});
          P=P.filter(q=>q.l<q.L);
          P.forEach(q=>{const a=1-q.l/q.L;
            if(q.e){g.fillStyle=`rgba(255,${140+Math.random()*60|0},60,${a})`;g.fillRect(q.x,q.y,2,2);}
            else{const r=8+q.l*16;g.fillStyle=`rgba(${ch===3?70:90},${ch===3?72:60},${ch===3?80:55},${a*.08})`;g.beginPath();g.arc(q.x,q.y,r,0,7);g.fill();}});
        }
        // film grain
        g.globalAlpha=ch>=4&&ch<6?.12:.07;
        for(let n=0;n<160;n++){g.fillStyle=Math.random()<.5?'#fff':'#000';g.fillRect(Math.random()*W,Math.random()*H,1.4,1.4);}
        g.globalAlpha=1;
      },
      stop(){fx.innerHTML='';}
    };
  }
});
})();
