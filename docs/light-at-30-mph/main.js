// What if light went 30 miles an hour?  Three toys that bend real pictures the way fast motion bends sight.
{
const C = 13.4112;                       // 30 miles an hour, in metres a second
const $ = i => document.getElementById(i);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/* ---------- small WebGL helper ---------- */
const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p; gl_Position = vec4(p,0.,1.); }`;
function stage(canvas, frag) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag));
  gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const loc = {}, u = n => loc[n] ??= gl.getUniformLocation(pr, n);
  const tex = (unit, name, repeat) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); gl.uniform1i(u(name), unit);
    return src => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); }; };
  const fit = (max = 1500) => { const r = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2, max / Math.max(1, r.width)), w = Math.round(r.width * k), h = Math.round(r.height * k);
    if (w && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, canvas.width, canvas.height); };
  return { gl, u, tex, fit, draw: () => gl.drawArrays(gl.TRIANGLES, 0, 3) };
}
const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const noGL = c => { c.insertAdjacentHTML('afterend', '<p class="small">This toy needs WebGL, which this browser has turned off.</p>'); };
// run a loop only while the thing is on screen
function live(el, frame) {
  let on = false, last = 0, id = 0;
  const tick = t => { if (!on) return; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; frame(dt, t / 1000); id = requestAnimationFrame(tick); };
  new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (v && !on) { on = true; last = performance.now(); id = requestAnimationFrame(tick); } else if (!v) { on = false; cancelAnimationFrame(id); el.onhide?.(); } }, { rootMargin: '80px' }).observe(el);
}

/* ---------- colour ----------
   lut.json holds 128 little 3x3 matrices. Each says what a colour lit by daylight turns into
   when its light is squeezed or stretched by some amount. It was worked out by treating sunlight as a
   5,800 K glow, because a squeezed glow is exactly a hotter glow. */
const TONE = `
vec3 dec(vec3 y){ y = min(y, .985); y *= y; return y/(1.-y); }
vec3 tone(vec3 c){ c = max(c, 0.); float m = max(c.r, max(c.g, c.b)); c *= (1. + m*.012)/(1. + m*.22); c = c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.), vec3(1./2.2)); }`;
const SIGHT = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D pic, lut; uniform vec2 view; uniform float beta, gain, colour, pitch, fade, dome, yaw, turn, expo; uniform vec3 white;
${TONE}
vec3 shift(vec3 c, float D){
  float x = clamp((log(D)+2.2)/4.4, 0., 1.)*127.; int i = int(floor(x)); float f = x-float(i); i = min(i,126);
  mat3 A = mat3(texelFetch(lut,ivec2(0,i),0).rgb, texelFetch(lut,ivec2(1,i),0).rgb, texelFetch(lut,ivec2(2,i),0).rgb);
  mat3 B = mat3(texelFetch(lut,ivec2(0,i+1),0).rgb, texelFetch(lut,ivec2(1,i+1),0).rgb, texelFetch(lut,ivec2(2,i+1),0).rgb);
  return max(mix(A*c, B*c, f), 0.);
}
vec3 look(vec2 q){
  vec3 d = normalize(vec3(q*view, 1.));
  float cp = cos(pitch), sp = sin(pitch); d = vec3(d.x, d.y*cp + d.z*sp, d.z*cp - d.y*sp);
  float ct = cos(turn), st = sin(turn); d = vec3(d.x*ct + d.z*st, d.y, d.z*ct - d.x*st);
  // d.z is now how much a sight line points the way you are going
  float D = sqrt(1.-beta*beta)/(1.-beta*d.z);
  float t = sqrt(max(0.,(1.-d.z)/(1.+d.z))) * sqrt((1.+beta)/(1.-beta));   // aberration: tan(half angle) simply scales
  float th = 2.*atan(t); vec2 a = length(d.xy) > 1e-6 ? normalize(d.xy) : vec2(0.);
  vec3 c;
  if(dome > .5){
    vec3 s = vec3(a*sin(th), cos(th)); float cy = cos(yaw), sy = sin(yaw); s = vec3(s.x*cy + s.z*sy, s.y, s.z*cy - s.x*sy);
    vec2 w = vec2(atan(s.x, s.z)/6.2831853 + .5, asin(clamp(s.y,-1.,1.))/3.1415927 + .5);
    c = textureLod(pic, w, 0.).rgb;
  } else {
    float r = th/2.2; for(int k=0;k<6;k++){ float r3 = r*r*r; r -= (1.3*r + 1.423*r3*r - th)/(1.3 + 5.692*r3); }
    c = texture(pic, .5 + .5*a*min(r,.975)).rgb;
  }
  c = dec(c)*white*expo;
  return mix(c, shift(c, D)*gain, colour);
}
void main(){
  vec2 px = .33/vec2(textureSize(pic,0)); vec2 e = fwidth(uv)*.25;
  vec3 c = (look(uv+vec2(e.x,e.y*.4)) + look(uv+vec2(-e.x*.4,e.y)) + look(uv+vec2(-e.x,-e.y*.4)) + look(uv+vec2(e.x*.4,-e.y)))*.25;
  c *= 1.-.32*pow(length(uv)*.72, 3.);
  o = vec4(tone(c)*(1.-fade), 1.);
}`;
const lutReady = fetch('lut.json').then(r => r.json());
let LUT = null; lutReady.then(l => LUT = l);
const lum = D => { if (!LUT) return 1; const i = Math.round(clamp((Math.log(D) + 2.2) / 4.4, 0, 1) * 127) * 9, m = LUT; let s = 0; for (let k = 0; k < 3; k++) s += .2126 * m[i + k * 3] + .7152 * m[i + 1 + k * 3] + .0722 * m[i + 2 + k * 3]; return s; };
// your eyes get used to the glare: dim the picture by most of how much brighter it is a little off centre
const eyes = b => { const D = Math.sqrt(1 - b * b) / (1 - b * Math.cos(.36)); return Math.pow(Math.max(1, lum(D)), -.93); };
function putLut(s) { const { gl, u } = s; const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u('lut'), 7);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const a = new Float32Array(3 * 128 * 4); for (let i = 0; i < 128 * 3; i++) { a.set(LUT.slice(i * 3, i * 3 + 3), i * 4); a[i * 4 + 3] = 1; }
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 3, 128, 0, gl.RGBA, gl.FLOAT, a); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); }
const mph = b => b * 30;
// the slider is how hard you have pushed. In our world that much push would keep adding speed; here it can't.
const pushed = v => { const p = (v / 100) ** 1.35 * 3.75; return p / Math.hypot(1, p); };   // p = push, in units of (your mass x 30 mph)
const num = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

/* ---------- 1. ride down the street ---------- */
{
  const cv = $('ride'), film = $('street'), sl = $('rs'), s = stage(cv, SIGHT);
  if (!s) noGL(cv); else {
    const put = s.tex(0, 'pic'), { gl, u } = s;
    let ready = false, colour = 1, colourTo = 1, shown = 0, fade = 1, demo = calm ? 0 : 1, demoT = 0, got = false, base = 1;
    Promise.all([lutReady, picture('street.jpg')]).then(([, i]) => { putLut(s); put(i); ready = true; });
    sl.addEventListener('input', () => { demo = 0; });
    $('rc').onclick = e => { colourTo = colourTo ? 0 : 1; e.target.textContent = colourTo ? 'hide the color change' : 'show the color change'; };
    const fresh = () => { if (film.readyState >= 2 && film.currentTime > .05) { put(film); got = true; } };
    if (film.requestVideoFrameCallback) { const f = () => { fresh(); film.requestVideoFrameCallback(f); }; film.requestVideoFrameCallback(f); }
    cv.onhide = () => film.pause();
    let seen = '';
    live(cv, dt => {
      if (!ready) return;
      if (demo) { demoT += dt; if (demoT > 1.2) sl.value = clamp((demoT - 1.2) / 7, 0, 1) ** 1.2 * 62; if (demoT > 9) demo = 0; }
      const b = pushed(+sl.value); shown += (b - shown) * (1 - Math.exp(-dt * 5)); colour += (colourTo - colour) * (1 - Math.exp(-dt * 6));
      const g = 1 / Math.sqrt(1 - shown * shown), rate = shown * g * C / 5 / 4.5;      // film is shot at 4.5 m a second and we watch at one fifth speed
      const want = rate > .02;
      if (want && film.paused) { const p = film.play(); p?.catch(() => {}); } if (!want && !film.paused) film.pause();
      if (want) { const r = clamp(rate, .07, 6); if (Math.abs(film.playbackRate - r) > .02) try { film.playbackRate = r; } catch { } }
      if (!film.requestVideoFrameCallback && !film.paused) fresh();   // older browsers: copy the film every frame
      const left = film.duration ? film.duration - film.currentTime : 9;
      const f = got ? clamp(1 - Math.min(film.currentTime, left) / (.35 * Math.max(rate, .3)), 0, 1) : 0; fade += ((film.paused ? 0 : f) - fade) * (1 - Math.exp(-dt * 14));
      s.fit(); const asp = cv.width / cv.height, fy = Math.tan(asp > 1.3 ? .57 : .66);
      gl.uniform2f(u('view'), fy * asp, fy); gl.uniform1f(u('beta'), shown); gl.uniform1f(u('gain'), eyes(shown)); gl.uniform1f(u('colour'), colour);
      gl.uniform1f(u('pitch'), -.10); gl.uniform1f(u('fade'), fade); gl.uniform1f(u('dome'), 0); gl.uniform1f(u('yaw'), 0); gl.uniform1f(u('turn'), 0); gl.uniform1f(u('expo'), .85); gl.uniform3f(u('white'), 1.1, 1, .86);
      s.draw();
      { const a = (188 - 196 * shown) * Math.PI / 180, x = 677 + 37 * Math.cos(a), y = 345.4 - 18.5 * Math.sin(a); $('needle').setAttribute('d', `M${677 - 9 * Math.cos(a)} ${345.4 + 4.5 * Math.sin(a)}L${x} ${y}`); }
      const same = shown * g * 30, w = 60 / g, txt = [num(mph(shown), 1), num(same), num(w, w < 59.95 ? 1 : 0)];
      if (txt.join() !== seen) { seen = txt.join(); $('r1').textContent = txt[0]; $('r2').textContent = txt[1]; $('r3').textContent = txt[2]; }
    });
  }
}

/* ---------- 2. a real photograph ---------- */
{
  const cv = $('photo'), sl = $('ps'), s = stage(cv, SIGHT);
  if (!s) noGL(cv); else {
    const put = s.tex(0, 'pic', true), { gl, u } = s; let ready = false, shown = 0, turn = 0, tt = 0, drag = null, go = 0, dirty = 1;
    Promise.all([lutReady, picture('venice.jpg')]).then(([, i]) => { putLut(s); put(i); ready = true; });
    cv.addEventListener('pointerdown', e => { drag = [e.clientX, tt]; cv.setPointerCapture(e.pointerId); $('pn').style.opacity = 0; });
    cv.addEventListener('pointermove', e => { if (drag) tt = drag[1] - (e.clientX - drag[0]) / cv.clientWidth * 1.9; });
    for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => drag = null);
    $('pb').onclick = () => { tt = Math.abs(((turn % 6.2832) + 6.2832) % 6.2832 - Math.PI) < 1 ? Math.round(turn / 6.2832) * 6.2832 : Math.round(turn / 6.2832) * 6.2832 + Math.PI; $('pn').style.opacity = 0; };
    live(cv, dt => {
      if (!ready) return; const b = +sl.value / 100 * .96; shown += (b - shown) * (1 - Math.exp(-dt * 7)); turn += (tt - turn) * (1 - Math.exp(-dt * 9));
      const back = Math.cos(turn) < -.3; $('pb').textContent = back ? 'look ahead' : 'look behind you';
      s.fit(); const asp = cv.width / cv.height, fy = Math.tan(asp > 1.3 ? .55 : .66);
      // eyes adjust to whatever part of the scene you are looking at
      const D = Math.sqrt(1 - shown * shown) / (1 - shown * Math.cos(Math.abs(((turn + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI) + (Math.cos(turn) > 0 ? .45 : -.45))), gain = clamp(Math.pow(lum(D), -.9), .001, 40);
      gl.uniform2f(u('view'), fy * asp, fy); gl.uniform1f(u('beta'), shown); gl.uniform1f(u('gain'), gain); gl.uniform1f(u('colour'), 1); gl.uniform1f(u('pitch'), 0);
      gl.uniform1f(u('fade'), 0); gl.uniform1f(u('dome'), 1); gl.uniform1f(u('yaw'), 2.2); gl.uniform1f(u('turn'), turn); gl.uniform1f(u('expo'), .8); gl.uniform3f(u('white'), 1, 1, 1);
      s.draw(); const t = num(mph(shown), 1); if ($('pv').textContent !== t) $('pv').textContent = t;
    });
  }
}

/* ---------- 3. switch on a street lamp ---------- */
{
  const cv = $('night'), box = $('lamps');
  const frag = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D base, far, la, lb; uniform highp sampler2D d0,d1,d2,d3,d4,i0,i1,i2,i3,i4;
uniform float now, asp; uniform vec3 cam, rt, up, fw, L[5]; uniform vec2 lens; uniform vec4 ev[5]; uniform float first[5];
${TONE}
float on(int k, float t, float w){ float s = first[k], g = 1.-2.*first[k];              // flips: up to four remembered switch presses
  vec4 e = ev[k]; s += g*smoothstep(-w,w,t-e.x); s -= g*smoothstep(-w,w,t-e.y); s += g*smoothstep(-w,w,t-e.z); s -= g*smoothstep(-w,w,t-e.w); return s; }
void main(){
  vec2 q = uv; if(asp < 1.7778) q.x = q.x*asp/1.7778 + mix(-.02,.0,asp/1.7778); else q.y *= 1.7778/asp; vec2 t = q*.5+.5;
  vec2 h = texture(far, t).rg; ivec2 sz = textureSize(far,0); vec4 z4 = texelFetch(far, clamp(ivec2(t*vec2(sz)),ivec2(0),sz-1), 0);
  float dist = (floor(z4.r*255.+.5)*256. + floor(z4.g*255.+.5))/65535.*120.;                           // how far away this pixel is, in metres
  vec3 X = cam + normalize(fw + rt*q.x*lens.x + up*q.y*lens.y)*dist;
  vec3 c = dec(texture(base,t).rgb)*BASE; float dl[5]; vec4 A = texture(la,t), B = texture(lb,t); float bo[5]; bo[0]=A.r; bo[1]=A.g; bo[2]=A.b; bo[3]=B.r; bo[4]=B.g;
  for(int k=0;k<5;k++) dl[k] = (distance(X,L[k]) + dist)/${C.toFixed(4)};
  float a; 
  #define ONE(k,dd,ii) a = on(k, now-dl[k], .035); if(a>0.) c += dec(texture(dd,t).rgb)*a; a = .55*on(k, now-max(dl[k],bo[k]*8.-.3), .3) + .45*on(k, now-max(dl[k],bo[k]*8.)-.25, .5); if(a>0.) c += dec(texture(ii,t).rgb)*a*GAINI;
  ONE(0,d0,i0) ONE(1,d1,i1) ONE(2,d2,i2) ONE(3,d3,i3) ONE(4,d4,i4)
  o = vec4(tone(c*EXPO), 1.);
}`;
  fetch('night.json').then(r => r.json()).then(async N => {
    const s = stage(cv, frag.replace('BASE', N.base.toFixed(4)).replace('EXPO', N.expo.toFixed(4)).replace('#define ONE', '#define GAINI ' + N.gi.toFixed(4) + '\n  #define ONE')); if (!s) return noGL(cv);
    const { gl, u } = s, names = ['base', 'far', 'la', 'lb', 'd0', 'd1', 'd2', 'd3', 'd4', 'i0', 'i1', 'i2', 'i3', 'i4'], put = names.map((n, i) => s.tex(i, n));
    gl.activeTexture(gl.TEXTURE1); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    const files = ['n_base.jpg', 'n_far.png', 'n_b0.png', 'n_b1.png', ...[0, 1, 2, 3, 4].map(i => `n_d${i}.jpg`), ...[0, 1, 2, 3, 4].map(i => `n_i${i}.jpg`)];
    gl.uniform3fv(u('cam'), N.cam); gl.uniform3fv(u('rt'), N.rt); gl.uniform3fv(u('up'), N.up); gl.uniform3fv(u('fw'), N.fw); gl.uniform2fv(u('lens'), N.lens); gl.uniform3fv(u('L'), N.lamps.flat());
    const ev = N.lamps.map(() => [1e6, 1e6, 1e6, 1e6]), first = N.lamps.map(() => 0), state = N.lamps.map(() => 0); let t = 0, last = null, ok = false, began = calm;
    const flip = i => { const e = ev[i], n = e.findIndex(x => x > 1e5); if (n < 0) { e.splice(0, 2); e.push(1e6, 1e6); e[2] = t; } else e[n] = t; state[i] ^= 1; bs[i].setAttribute('aria-pressed', !!state[i]); last = [t, state[i]]; began = true; };
    const place = () => { const asp = cv.clientWidth / cv.clientHeight; bs.forEach((b, i) => { let [x, y] = N.spots[i]; if (asp < 1.7778) x = (x - (-.02 + .02 * asp / 1.7778)) * 1.7778 / asp; else y = y * asp / 1.7778; b.style.left = (x * 50 + 50) + '%'; b.style.top = (50 - y * 50) + '%'; b.hidden = Math.abs(x) > .93; }); };
    const bs = N.lamps.map((_, i) => { const b = document.createElement('button'); b.className = 'lamp'; b.setAttribute('aria-label', 'Street lamp ' + (i + 1)); b.setAttribute('aria-pressed', false); b.onclick = () => flip(i); box.append(b); return b; });
    place(); new ResizeObserver(place).observe(cv);
    $('nall').onclick = () => { const w = state.some(x => !x) ? 1 : 0; state.forEach((x, i) => { if (x !== w) flip(i); }); };
    let slow = 1; $('nslow').onclick = e => { slow = slow === 1 ? .3 : 1; e.target.textContent = slow === 1 ? 'slow it down' : 'real speed'; };
    await Promise.all(files.map((f, i) => picture(f).then(put[i]))); ok = true; let wait = 0, said = '';
    live(cv, dt => { if (!ok) return; t += dt * slow; wait += dt; if (!began && wait > 1.4) flip(N.start);
      const asp = cv.clientWidth / cv.clientHeight; s.fit(1600); gl.uniform1f(u('now'), t); gl.uniform1f(u('asp'), asp); gl.uniform4fv(u('ev'), ev.flat()); gl.uniform1fv(u('first'), first); s.draw();
      const x = last ? `${last[1] ? 'The light' : 'The dark'} is ${num(Math.min(999, (t - last[0]) * 44))} feet from the lamp.` : 'Tap a lamp.'; if (x !== said) $('nt').textContent = said = x; });
  });
}

/* ---------- 4. how old is what you see ---------- */
{
  const P = [['a friend across the street', 44 / 5280], ['the far end of a football field', 300 / 5280], ['downtown Dallas', 28], ['Houston', 250], ['New York', 1390], ['Tokyo', 6440], ['the Moon', 238900], ['the Sun', 92960000]];
  const sel = $('os'); sel.innerHTML = P.map((p, i) => `<option value="${i}">${p[0]}</option>`).join(''); sel.value = 2;
  const show = () => { const [n, mi] = P[sel.value], sec = mi / 30 * 3600, then = new Date(Date.now() - sec * 1000);
    const age = sec < 90 ? num(sec, sec < 10 && sec > 1.05 ? 1 : 0) + (Math.round(sec * 10) === 10 ? ' second' : ' seconds') : sec < 5400 ? num(sec / 60) + ' minutes' : sec < 172800 ? num(sec / 3600) + ' hours' : sec < 86400 * 400 ? num(sec / 86400) + ' days' : num(sec / 86400 / 365.25) + ' years';
    const day = { month: 'long', day: 'numeric', year: 'numeric' }, hm = { hour: 'numeric', minute: '2-digit' };
    const when = sec < 90 ? 'at ' + then.toLocaleTimeString('en-US') : sec < 86400 * 3 ? 'at ' + then.toLocaleTimeString('en-US', hm) + ' on ' + then.toLocaleDateString('en-US', { weekday: 'long' }) : sec < 86400 * 400 ? 'on ' + then.toLocaleDateString('en-US', day) : 'in ' + then.getFullYear();
    $('o1').textContent = age; const line = `You'd be looking at ${n} as it was ${when}.`; if ($('o2').textContent !== line) $('o2').textContent = line; };
  sel.oninput = show; show(); setInterval(show, 1000);
}

/* ---------- 5. Zoe rides past ---------- */
{
  const v = $('pass'), bs = [...document.querySelectorAll('[data-pass]')];
  const pick = b => { bs.forEach(x => x.setAttribute('aria-pressed', x === b)); v.src = `pass${b.dataset.pass}.mp4`; v.poster = `pass${b.dataset.pass}.jpg`; if (!calm || pick.used) v.play()?.catch(() => { }); pick.used = 1; };
  bs.forEach(b => b.onclick = () => pick(b)); pick(bs[1]);
  new IntersectionObserver(e => { if (e[0].isIntersecting) { if (!calm) v.play()?.catch(() => { }); } else v.pause(); }).observe(v);
}
}
