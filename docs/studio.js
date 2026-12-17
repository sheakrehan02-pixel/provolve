(() => {
  const root = document.documentElement;
  const trigger = document.createElement('button');
  trigger.id = 'studio-open';
  trigger.textContent = '☷  Customize';
  const panel = document.createElement('dialog');
  panel.id = 'studio';
  panel.setAttribute('aria-label', 'Customize Provolve');
  panel.innerHTML = `
    <form method="dialog">
      <strong>Customize</strong><button>Close</button>
    </form>
    <label>Theme<select id="look"><option>Original</option><option>Dusk</option><option>Newsprint</option></select></label>
    <label>Cursor<select id="pointer"><option>Default</option><option>Crosshair</option><option>Star</option></select></label>
    <label>Music<select id="song">
      <option value="synthwavehouse" data-artist="Fupi" data-page="content/synthwave-house-loop">Synthwave House Loop</option>
      <option value="ascend" data-artist="Tricks &amp; Traps" data-page="content/free-rhythm-game-music-pack-1">Ascend</option>
      <option value="first-light" data-artist="Yoiyami" data-page="node/182244">First Light Particles</option>
    </select></label>
    <p class="music-source"><a target="_blank" rel="noopener"></a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">CC0</a></p>
    <label>Volume<input type="range" min="0" max="100" value="30"></label>
    <button id="listen">Play music</button>
    <output role="status"></output>`;
  document.body.append(trigger,panel);
  const header = document.querySelector(".cover header, body:has(.board) .top");
  if(header) header.append(trigger);
  trigger.onclick = () => panel.showModal();
  panel.onclick = e => { if(e.target===panel && !panel.matches(':hover')) panel.close() };
  const [theme,cursor,song,volume] = panel.querySelectorAll('select,input');
  const audio = new Audio();
  audio.loop = true;
  const play = panel.querySelector('#listen');
  const message = panel.querySelector('output');
  function update(){
    root.dataset.look=theme.value;
    root.dataset.pointer=cursor.value;
    audio.volume=volume.value/100;
    if(song.selectedIndex<0)song.selectedIndex=0;
    const source=panel.querySelector('.music-source a');
    const track=song.selectedOptions[0].dataset;
    source.href='https://opengameart.org/'+track.page;
    source.textContent=track.artist+' on OpenGameArt';
  }
  for(const control of [theme,cursor,song,volume]){
    const key='provolve.studio.'+ (control.id || 'volume');
    try{
      const saved=localStorage.getItem(key);
      if(saved!==null) control.value=saved;
    }catch{}
    control.oninput=()=>{
      update();
      try{localStorage.setItem(key,control.value)}catch{}
    };
  }
  update();
  async function start(){
    message.textContent='';
    if(!audio.src.endsWith('/'+song.value+'.mp3')) audio.src='/'+song.value+'.mp3';
    try{await audio.play()}catch(e){
      if(e.name!=='AbortError')message.textContent='Audio unavailable. Try again.';
    }
  }
  song.onchange=()=>{
    update();
    if(!audio.paused)start();
  };
  play.onclick=()=>audio.paused?start():audio.pause();
  audio.onplaying=()=>{
    play.textContent='Pause music';
    trigger.textContent='♫  Customize';
  };
  audio.onpause=()=>{
    play.textContent='Play music';
    trigger.textContent='☷  Customize';
  };
})();
