import * as T from 'three';
const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const INK = '#3a3733', clamp = (x, a, b) => Math.min(b, Math.max(a, x)), TAU = Math.PI * 2;

// ---------- film ----------
{ const v = $('film'), b = $('fb'), u = () => b.textContent = v.paused ? 'play' : 'pause'; b.onclick = () => v.paused ? v.play().catch(() => {}) : v.pause(); v.onplay = v.onpause = u; if (calm) { v.autoplay = false; v.pause(); } u(); }

// ---------- one clock for everything; a toy only runs while you can see it ----------
const toys = []; let prev = 0;
function toy(id, h, resize, step) {
  const c = $(id), t = { c, w: 0, h: 0, seen: false, dirty: true, step };
  const ro = new ResizeObserver(() => { const w = c.clientWidth; if (!w || w === t.w) return; t.w = w; t.h = Math.round(h(w)); c.style.height = t.h + 'px'; resize(t.w, t.h, Math.min(2, devicePixelRatio || 1)); t.dirty = true; }); ro.observe(c);
  const io = new IntersectionObserver(e => { t.seen = e[0].isIntersecting; t.dirty = true; if (t.seen && t.first) { t.first(); t.first = null; } }, { rootMargin: '40px' }); io.observe(c);
  toys.push(t); return t;
}
requestAnimationFrame(function tick(n) { const dt = Math.min(.05, (n - prev) / 1000); prev = n; for (const t of toys) if (t.seen && t.w) t.step(dt, n / 1000, t); requestAnimationFrame(tick); });

// ---------- 3D toy box ----------
const tl = new T.TextureLoader(), pic = (f, x = 1, y = 1) => { const t = tl.load(f); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 8; return t; };
const paint = (f, o = {}) => new T.MeshStandardMaterial({ map: pic(`paint_${f}.jpg`), bumpMap: pic(`paint_${f}.jpg`), bumpScale: .6, roughness: .5, ...o });
const M = { wood: new T.MeshStandardMaterial({ map: pic('wood.jpg'), bumpMap: pic('wood.jpg'), bumpScale: .8, roughness: .6 }), red: paint('red'), blue: paint('blue'), white: paint('white'), yellow: paint('yellow'), wire: new T.MeshStandardMaterial({ color: '#8d8a86', roughness: .35, metalness: .9 }), hair: new T.MeshStandardMaterial({ color: '#3f2415', roughness: .6 }), skin: new T.MeshStandardMaterial({ color: '#dfae7c', roughness: .5 }), ink: new T.MeshStandardMaterial({ color: '#191714', roughness: .5 }), light: paint('yellow', { emissive: '#ffb400', emissiveIntensity: .1, roughness: .4 }), dots: new T.MeshBasicMaterial({ color: '#dc9a12' }), flame: new T.MeshBasicMaterial({ color: '#f3a81c' }) };
const add = (p, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = mat !== M.dots && mat !== M.flame; m.receiveShadow = true; p.add(m); return m; };
const slab = (w, h, d, r = .08) => { const s = new T.Shape(), a = w / 2 - r, b = d / 2 - r; s.absarc(a, b, r, 0, TAU / 4); s.absarc(-a, b, r, TAU / 4, TAU / 2); s.absarc(-a, -b, r, TAU / 2, TAU * .75); s.absarc(a, -b, r, TAU * .75, TAU); const g = new T.ExtrudeGeometry(s, { depth: h - .1, bevelSize: .05, bevelThickness: .05, bevelSegments: 3, curveSegments: 6 }); g.rotateX(-Math.PI / 2); g.translate(0, -h / 2 + .05, 0); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 13 + .5, u.getY(i) / 5 + .3); return g; };
const rodG = new T.CylinderGeometry(1, 1, 1, 20), ballG = new T.SphereGeometry(1, 36, 24), Y = new T.Vector3(0, 1, 0);
const rod = (p, a, b, r, mat) => { const m = add(p, rodG, mat); lay(m, a, b, r); return m; };
const lay = (m, a, b, r) => { const d = b.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, .5); m.scale.set(r, l || .001, r); m.quaternion.setFromUnitVectors(Y, d.normalize()); };
const V = (x, y, z = 0) => new T.Vector3(x, y, z);
const turned = [[0, 0], [.40, 0], [.43, .03], [.42, .2], [.36, .5], [.25, .76], [.15, .86], [.14, .95]].map(q => new T.Vector2(...q));
function doll(mat, bun) { const g = new T.Group(); add(g, new T.LatheGeometry([turned[0], turned[1], ...new T.SplineCurve(turned.slice(2)).getPoints(30)], 48), mat); if (bun) add(g, new T.CylinderGeometry(.372, .392, .07, 48), M.white, 0, .455); else add(g, new T.CylinderGeometry(.17, .205, .07, 40), M.white, 0, .835);
  const h = new T.Group(); h.position.y = 1.18; g.add(h); add(h, ballG, M.skin).scale.setScalar(.36); const hair = add(h, new T.SphereGeometry(.378, 48, 32, 0, TAU, 0, 1.62), M.hair); hair.rotation.x = -.72;
  if (bun) add(h, ballG, M.hair, 0, .45, -.05).scale.setScalar(.15); else for (const s of [-1, 1]) add(h, ballG, M.hair, .4 * s, -.03, -.04).scale.setScalar(.135);
  for (const s of [-1, 1]) { add(h, ballG, M.ink, .115 * s, -.01, .333).scale.setScalar(.034); const c = add(h, ballG, M.red, .2 * s, -.1, .278); c.scale.setScalar(.034); }
  const sm = add(h, new T.TorusGeometry(.085, .011, 8, 20, Math.PI * .8), M.ink, 0, -.085, .328); sm.rotation.z = Math.PI * 1.1; sm.rotation.x = .25; g.userData.head = h; return g; }
function rocket() { const g = new T.Group(), r = .32; const p = [[.2, -.62], [.3, -.5], [.36, -.1], [.33, .3], [.2, .68], [.0, .95]].map(q => new T.Vector2(...q)); const sp = new T.SplineCurve(p).getPoints(40); add(g, new T.LatheGeometry(sp, 40), M.white); add(g, new T.LatheGeometry(sp.filter(q => q.y > .4), 40), M.red).scale.set(1.03, 1.01, 1.03);
  const s = new T.Shape(); s.moveTo(0, .1); s.quadraticCurveTo(.42, -.1, .4, -.6); s.quadraticCurveTo(.2, -.42, 0, -.4); const f = new T.ExtrudeGeometry(s, { depth: .06, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }); f.translate(.26, -.2, -.03); for (let i = 0; i < 3; i++) add(g, f, M.red).rotation.y = i * TAU / 3 + .5;
  const w = add(g, new T.TorusGeometry(.13, .035, 12, 24), M.wire, 0, .18, .33); add(g, ballG, M.skin, 0, .18, .26).scale.set(.12, .12, .1); w.rotation.x = .02; g.userData.flame = add(g, new T.ConeGeometry(.13, .45, 20), M.flame, 0, -.85); g.userData.flame.rotation.x = Math.PI; return g; }
function stage(id, h, view, step) { // view(w,h) returns camera distance settings
  let R; const s = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 200), look = V(0, 0), base = V(0, 0), ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const sun = new T.DirectionalLight('#fff0da', 2.3); sun.position.set(-5, 11, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 9; sun.shadow.blurSamples = 16; sun.shadow.bias = -.0006; Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -6, near: 1, far: 40 }); s.add(sun);
  const fl = new T.Mesh(new T.PlaneGeometry(80, 40), new T.ShadowMaterial({ color: '#2a1c10', opacity: .34 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl);
  const t = toy(id, h, (w, hh, d) => {
    if (!R) { try { R = new T.WebGLRenderer({ canvas: $(id), antialias: true, alpha: true }); } catch { $(id).insertAdjacentHTML('afterend', '<p>This toy needs WebGL, which is switched off in your browser.</p>'); return; } R.shadowMap.enabled = true; R.shadowMap.type = T.VSMShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; const pm = new T.PMREMGenerator(R); tl.load('room.jpg', x => { x.mapping = T.EquirectangularReflectionMapping; x.colorSpace = T.SRGBColorSpace; s.environment = pm.fromEquirectangular(x).texture; s.environmentIntensity = 1.15; }); }
    R.setPixelRatio(d); R.setSize(w, hh, false); cam.aspect = w / hh; const v = view(w, hh), ht = Math.tan(T.MathUtils.degToRad(15)); cam.fov = T.MathUtils.radToDeg(2 * Math.atan(ht / cam.aspect)); look.copy(v.look); base.copy(v.look).add(v.dir.clone().setLength(v.width / 2 / ht)); cam.updateProjectionMatrix();
  }, (dt, now) => { if (!R) return; ptr.x += (ptr.tx - ptr.x) * .06; ptr.y += (ptr.ty - ptr.y) * .06; step(dt, now, t); cam.position.copy(base).add(V(ptr.x * 2.4, ptr.y * 1.1, 0)); cam.lookAt(look); R.render(s, cam); });
  if (!calm) $(id).addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || t.held) return; const b = $(id).getBoundingClientRect(); ptr.tx = (e.clientX - b.left) / b.width * 2 - 1; ptr.ty = -(e.clientY - b.top) / b.height * 2 + 1; });
  return Object.assign(t, { s, cam });
}
const put = (el, v, t, dy = 0) => { const p = v.clone().project(t.cam); el.style.left = (p.x + 1) * 50 + '%'; el.style.top = `calc(${(1 - p.y) * 50}% + ${dy}px)`; };

// ---------- 1. light clock ----------
{ let d = 0, run = !calm, lap = -1, span = 9, x0 = -3, hearing = false, ac, kh = 0, kz = 0; const H = 2.6, low = .95, v = () => $('cs').value / 100;
  const up = q => { q %= 2; return low + H * (q < 1 ? q : 2 - q); };
  const mk = (mat, cart) => { const g = new T.Group(); add(g, slab(1.7, .24, 1.2), M.wood, 0, low - .34); const top = add(g, slab(1.7, .24, 1.2), M.wood, 0, low + H + .34); for (const x of [-.68, .68]) rod(g, V(x, low - .3, -.38), V(x, low + H + .3, -.38), .075, mat);
    if (cart) { add(g, slab(3, .26, 1.3), mat, -.55, .47); g.userData.wh = []; for (const x of [-1.6, .5]) for (const z of [-.72, .72]) { const w = new T.Group(); w.position.set(x, .32, z); g.add(w); add(w, new T.CylinderGeometry(.32, .32, .17, 36), M.wood).rotation.x = Math.PI / 2; add(w, new T.CylinderGeometry(.1, .1, .22, 20), mat).rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) add(w, ballG, mat, Math.cos(i * TAU / 4) * .2, Math.sin(i * TAU / 4) * .2, .09 * Math.sign(z)).scale.setScalar(.045); g.userData.wh.push(w); } }
    else add(g, slab(3, .56, 1.5), mat, -.55, .28); const p = doll(mat, cart); p.position.set(-1.5, cart ? .6 : .56, .1); g.add(p); g.userData.doll = p; g.userData.top = top; return g; };
  const a = mk(M.blue, false), b = mk(M.red, true), la = new T.Mesh(ballG, M.light), lb = new T.Mesh(ballG, M.light); la.scale.setScalar(.2); lb.scale.setScalar(.2);
  la.castShadow = lb.castShadow = true;
  const N = 160, dots = new T.InstancedMesh(new T.SphereGeometry(.042, 10, 8), M.dots, N), mm = new T.Matrix4(); dots.frustumCulled = false;
  const tick = f => { if (!hearing || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f * .6, n + .09); g.gain.setValueAtTime(.22, n); g.gain.exponentialRampToValueAtTime(.001, n + .14); o.connect(g).connect(ac.destination); o.start(); o.stop(n + .15); };
  const st = stage('clock', w => clamp(w * .4, 235, 380), w => { const wide = w > 640, W = wide ? 17.4 : 11.6; x0 = wide ? -3.1 : .5; span = wide ? 10 : 3.7; a.position.x = wide ? -6.3 : -3; return { width: W, look: V(0, wide ? 2.25 : 2.2), dir: V(1.2, 3.4, 16) }; }, (dt, now) => {
    if (run) d += dt * 1.05; const s = v(), k = Math.sqrt(1 - s * s), far = s * d * H, l = Math.floor(far / span), x = x0 + far - l * span;
    la.position.set(a.position.x, up(d), 0); b.position.x = x; lb.position.set(x, up(k * d), 0); b.userData.wh.forEach(w => w.rotation.z = -far / .32);
    const h = Math.floor(d + 1e-6), z = Math.floor(k * d + 1e-6); if (h > kh) tick(520); if (z > kz) tick(860); const bump = (g, f, on) => { const t = on ? Math.exp(-f * 9) : 0; g.userData.top.scale.setScalar(1 + .1 * t); g.userData.doll.scale.y = 1 - .12 * t; };
    if (h !== kh || z !== kz) { kh = h; kz = z; $('ch').textContent = h; $('cz').textContent = z; } bump(a, d % 1, h > 0); bump(b, (k * d) % 1 / k, z > 0);
    const from = s > .01 ? l * span / (s * H) : Math.max(0, d - 2), gap = .055; let i = 0; for (let q = Math.ceil(from / gap) * gap; q < d - .05 && i < N; q += gap) { const X = s > .01 ? x0 + s * q * H - l * span : x; mm.makeTranslation(X, up(k * q), -.05); dots.setMatrixAt(i++, mm); } dots.count = i; dots.instanceMatrix.needsUpdate = true; });
  st.s.add(a, b, la, lb, dots); if (calm) d = 5;
  const lab = () => $('co').textContent = `Zoe's speed: ${$('cs').value}% of the speed of light`; lab(); $('cs').addEventListener('input', () => { d = calm ? 5 : 0; kh = kz = 0; $('ch').textContent = $('cz').textContent = 0; lab(); });
  const pb = () => $('cp').textContent = run ? 'pause' : 'play'; pb(); $('cp').onclick = () => { run = !run; pb(); };
  $('ca').onclick = () => { hearing = !hearing; ac ??= new (window.AudioContext || webkitAudioContext)(); ac.resume(); $('ca').setAttribute('aria-pressed', hearing); $('ca').textContent = hearing ? 'turn the sound off' : 'turn the sound on'; }; }

// ---------- 2. a real photo, warped by speed (aberration + Doppler) ----------
{ let R, yaw = 0, pitch = 0, tyaw = 0, zoom = 0, b = 0; const cam = new T.Camera(), s = new T.Scene(), files = ['posx', 'negx', 'posy', 'negy', 'posz', 'negz'].map(f => `bridge_${f}.jpg`);
  const mat = new T.ShaderMaterial({ depthTest: false, uniforms: { sky: { value: null }, b: { value: 0 }, asp: { value: 2 }, rot: { value: new T.Vector2() }, sh: { value: new T.Vector2() } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `
    uniform samplerCube sky;uniform float b,asp;uniform vec2 rot,sh;varying vec2 p;
    void main(){vec3 n=normalize(vec3((p.x+sh.x)*asp*.72,(p.y+sh.y)*.72,-1.));
      float c=cos(rot.y),s=sin(rot.y);n=vec3(n.x,c*n.y-s*n.z,s*n.y+c*n.z);c=cos(rot.x);s=sin(rot.x);n=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z);
      float m=-n.z,q=(m-b)/(1.-b*m);                 // where the light really came from
      vec2 side=n.xy/max(length(n.xy),1e-5)*sqrt(max(0.,1.-q*q));
      vec3 col=textureCube(sky,vec3(-side.x,side.y,-q)).rgb;
      float D=sqrt(1.-b*b)/(1.-b*m),e=log2(D);       // Doppler: >1 bluer and brighter, <1 redder and dimmer
      vec3 blue=vec3(.62,.86,1.45),red=vec3(1.5,.62,.34);col=pow(col,vec3(2.2));
      col*=mix(vec3(1.),e>0.?blue:red,min(1.,abs(e)*.75));col*=pow(D,e>0.?.75:1.5);col=col/(1.+max(0.,b)*.22*col);
      gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);}` });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), mat); q.frustumCulled = false; s.add(q);
  const lab = () => { const g = 1 / Math.sqrt(1 - b * b); $('bo').textContent = `Your speed: ${Math.round(b * 100)}% of the speed of light. ` + (g < 1.05 ? '' : `One minute for you is ${g.toFixed(1)} on the bridge.`); };
  const t = toy('bridge', w => clamp(w * .54, 250, 500), (w, h, d) => { if (!R) { try { R = new T.WebGLRenderer({ canvas: $('bridge') }); } catch { return; } R.outputColorSpace = T.LinearSRGBColorSpace; const x = new T.CubeTextureLoader().load(files, () => t.dirty = true); x.colorSpace = T.NoColorSpace; x.generateMipmaps = true; x.minFilter = T.LinearMipmapLinearFilter; mat.uniforms.sky.value = x; } R.setPixelRatio(d); R.setSize(w, h, false); mat.uniforms.asp.value = w / h; }, (dt, now) => { if (!R) return;
    if (zoom) { zoom += dt / 5; const e = x => x * x * (3 - 2 * x); $('bs').value = Math.round(96 * (zoom < 1.45 ? e(clamp((zoom - 1) * 2.4, 0, 1)) : 1 - e(clamp((zoom - 1.7) * 3, 0, 1)))); if (zoom > 2.05) zoom = 0; }
    const g = $('bs').value / 100; if (Math.abs(b - g) > .0004) { b += (g - b) * Math.min(1, dt * 9); lab(); } else b = g; yaw += (tyaw - yaw) * Math.min(1, dt * 7);
    const j = calm ? 0 : Math.max(0, b - .3) * .006; mat.uniforms.b.value = b; mat.uniforms.rot.value.set(yaw, pitch); mat.uniforms.sh.value.set(Math.sin(now * 41) * j, Math.sin(now * 53) * j); R.render(s, cam); });
  lab(); $('bs').addEventListener('input', () => zoom = 0); $('bz').onclick = () => { tyaw = 0; pitch = 0; $('bb').textContent = 'look behind'; if (calm) { $('bs').value = 90; return; } zoom = 1; };
  $('bb').onclick = () => { const back = Math.abs(tyaw) > 1.5; tyaw = back ? 0 : Math.PI; $('bb').textContent = back ? 'look behind' : 'look ahead'; };
  let o = null; const c = $('bridge'); c.onpointerdown = e => { o = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (!o) return; tyaw += (e.clientX - o[0]) / t.w * 2.2 * -1; pitch = clamp(pitch + (e.clientY - o[1]) / t.h * 1.1, -1, 1); o = [e.clientX, e.clientY]; }; c.onpointerup = c.onpointercancel = () => o = null; }

// ---------- 3. bend the road ----------
{ const z0 = 1.35, P = (t, d) => V(t - 5, z0 + d), g = new T.Group(); add(g, slab(12.4, .42, 2.6, .2), M.wood, 0, .21); for (const x of [-5, 5]) { rod(g, V(x, .3), V(x, z0), .14, M.wood); add(g, ballG, M.wood, x, z0).scale.setScalar(.27); }
  rod(g, P(0, 0), P(10, 0), .055, M.wire); const w1 = rod(g, P(0, 0), P(5, 4), .055, M.wire), w2 = rod(g, P(5, 4), P(10, 0), .055, M.wire), knob = add(g, ballG, M.white); const hs = Array.from({ length: 10 }, (_, i) => { const m = add(g, ballG, M.blue); m.position.copy(P(i + .5, 0)); m.scale.setScalar(.31); return m; }), zs = Array.from({ length: 10 }, () => { const m = add(g, ballG, M.red); m.userData.s = 0; m.scale.setScalar(.001); return m; });
  const ho = doll(M.blue, false), ro = rocket(); g.add(ho, ro); ho.scale.setScalar(.95);
  const hatch = (() => { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.scale(2, 2); for (let i = -40; i < 80; i++) { const x = i * 8.5 + Math.random() * 4; g.strokeStyle = `rgba(70,64,58,${.25 + Math.random() * .35})`; g.lineWidth = .8 + Math.random() * 1.1; g.beginPath(); g.moveTo(x, 520); g.quadraticCurveTo(x + 130 + Math.random() * 6, 250, x + 250, -8); g.stroke(); } const t = new T.CanvasTexture(c); t.repeat.set(.1, .1); t.offset.set(.5, -.13); return t; })(); const no = new T.Shape([[0, 0], [5, 5], [10, 0], [10, 5.35], [0, 5.35]].map(q => new T.Vector2(q[0] - 5, q[1] + z0))), wall = new T.Mesh(new T.ShapeGeometry(no), new T.MeshBasicMaterial({ map: hatch, transparent: true, opacity: .5, depthWrite: false, toneMapped: false })); wall.position.z = -.6; g.add(wall);
  let ph = calm ? .3 : 0, D = 4, W = 5, hot = 0, held = false, touched = false;
  const st = stage('road', w => clamp(w * .56, 230, 520), () => ({ width: 13.4, look: V(0, 3.18), dir: V(.8, 2.6, 18) }), (dt, now) => {
    const TD = +$('rd').value, TW = +$('rw').value; D += (TD - D) * Math.min(1, dt * 16); W += (TW - W) * Math.min(1, dt * 16); const a = Math.sqrt(Math.max(1e-4, W * W - D * D)), b = Math.sqrt(Math.max(1e-4, (10 - W) ** 2 - D * D)), Z = a + b, tip = P(W, D);
    lay(w1, P(0, 0), tip, .055); lay(w2, tip, P(10, 0), .055); knob.position.copy(tip); knob.scale.setScalar(.38 + .03 * Math.sin(now * 4) * (touched ? 0 : 1) + hot * .08); hot += ((held ? 1 : 0) - hot) * .2;
    const at = s => s < a ? P(W * s / a, D * s / a) : P(W + (10 - W) * (s - a) / b, D * (1 - (s - a) / b));
    zs.forEach((m, i) => { const f = clamp(Z - i + 1e-6, 0, 1), goal = f > .05 ? .31 * Math.cbrt(f) : .001; if (f > .05) m.position.copy(at(i + f / 2)); m.userData.v = (m.userData.v || 0) * .78 + (goal - m.userData.s) * .22; m.userData.s += m.userData.v; m.scale.setScalar(Math.max(.001, m.userData.s)); });
    if (!calm) ph = (ph + dt / 9) % 1; const u = clamp(ph * 1.15 - .05, 0, 1) * 10, up = u < W; ho.position.copy(P(u, 0)).add(V(0, .24, .55)); ho.rotation.z = Math.sin(now * 7) * .06; const q = up ? P(u, D * u / W) : P(u, D * (10 - u) / (10 - W)); ro.position.copy(q).add(V(0, 0, .75)); ro.rotation.z = (up ? Math.atan2(D, W) : -Math.atan2(D, 10 - W)) - Math.PI / 2; ro.userData.flame.scale.y = .8 + .35 * Math.sin(now * 40);
    const show = clamp(Math.min(ph, 1 - ph) * 25, .001, 1); ho.scale.setScalar(.95 * show); ro.scale.setScalar(show);
    $('rz').textContent = Z > 9.995 ? '10' : Z.toFixed(1); put($('rt'), tip, st, D > 4.2 ? 42 : -42); put($('rn'), P(1.75, 4.55), st); put($('ra'), V(4.9, .02, 2.3), st, 8); });
  st.s.add(g);
  const lab = () => { const d = +$('rd').value, w = +$('rw').value; $('rdo').textContent = `She goes ${d.toFixed(1)} light-years away`; $('rwo').textContent = `and turns back in year ${w.toFixed(1)}`; }; lab();
  const fit = () => { const w = +$('rw').value, m = Math.min(w, 10 - w) * .99; if (+$('rd').value > m) $('rd').value = Math.floor(m * 20 + 1e-6) / 20; };
  $('rw').addEventListener('input', () => { fit(); lab(); }); $('rd').addEventListener('input', () => { const d = +$('rd').value / .99, w = +$('rw').value; if (Math.min(w, 10 - w) < d) $('rw').value = w < 5 ? Math.min(5, Math.ceil(d * 10) / 10) : Math.max(5, Math.floor((10 - d) * 10) / 10); lab(); });
  const c = $('road'), ray = new T.Raycaster(), pl = new T.Plane(new T.Vector3(0, 0, 1), 0), hit = V(0, 0), where = e => { const r = c.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), st.cam); return ray.ray.intersectPlane(pl, hit); };
  const mv = e => { const h = where(e); if (!h) return; $('rw').value = h.x + 5; $('rd').value = Math.max(0, h.y - z0); fit(); lab(); };
  c.addEventListener('pointerdown', e => { const h = where(e); if (!h || h.distanceTo(knob.position) > 1.6) return; held = st.held = touched = true; $('rt').hidden = true; c.setPointerCapture(e.pointerId); mv(e); }); c.addEventListener('pointermove', e => { if (held) mv(e); else { const h = where(e); c.style.cursor = h && h.distanceTo(knob.position) < 1.2 ? 'grab' : ''; } }); const off = () => held = st.held = false; c.addEventListener('pointerup', off); c.addEventListener('pointercancel', off);
  c.addEventListener('touchstart', e => { if (held) e.preventDefault(); }, { passive: false }); c.style.touchAction = 'pan-y'; c.addEventListener('touchmove', e => { if (held) e.preventDefault(); }, { passive: false }); }

// ---------- 2D helpers ----------
const flat = (id, h, step) => { const g = $(id).getContext('2d'); return toy(id, h, (w, hh, d) => { $(id).width = w * d; $(id).height = hh * d; g.setTransform(d, 0, 0, d, 0, 0); }, (dt, n, t) => step(g, t.w, t.h, dt, n, t)); };
// ---------- 4. birthday cards. 0.8c, 10 years for Holly, 6 for Zoe ----------
{ let who = 'h', run = false, now = 0, last = 0, hop = 0; const zx = t => t < 5 ? .8 * t : .8 * (10 - t);
  const L = { h: Array.from({ length: 10 }, (_, i) => { const t = i + 1, a = (8 + t) / 1.8; return t < 1.001 ? { t, x: 0, a: 5, ax: 4 } : { t, x: 0, a, ax: zx(a) }; }), z: Array.from({ length: 6 }, (_, i) => { const t = (i + 1) / .6, x = zx(t); return { t, x, a: t + x, ax: 0 }; }) };
  const got = t => L[who].filter(c => c.a <= t + 1e-6).length;
  const IM = {}; for (const [k, f] of Object.entries({ h: 'h25.webp', z: 'z25.webp', e: 'cut_earth.png', s: 'cut_star.png', c: 'envelope.png' })) { IM[k] = new Image(); IM[k].src = f; }
  // a pencil line: two light passes that wander a little, always the same way
  const pencil = (g, a, b, col, w, seed = 1, from = 0) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 1) return; const nx = -dy / L, ny = dx / L; for (let p = 0; p < 2; p++) { g.beginPath(); for (let s = 0; s <= L + 3.9; s += 4) { const q = Math.min(s, L), o = (Math.sin((q + from) * .031 + seed + p * 2) + Math.sin((q + from) * .083 + seed * 3 + p)) * .55 + (p - .5) * w * .5; g.lineTo(a[0] + dx * q / L + nx * o, a[1] + dy * q / L + ny * o); } g.strokeStyle = col; g.globalAlpha = p ? .55 : .85; g.lineWidth = w * (p ? .6 : 1); g.lineCap = 'round'; g.stroke(); } g.globalAlpha = 1; };
  const t = flat('mail', w => Math.round((w - 60) / 10 * 4 + (w < 560 ? 130 : 170)), (g, w, h, dt, n) => {
    if (run) { now = Math.min(10, now + dt * .8); $('ms').value = now; if (now >= 10) stop(); }
    const sm = w < 560, u = (w - (sm ? 60 : 110)) / 10, X = sm ? 30 : 55, Yb = h - (sm ? 52 : 66), P = (a, b) => [X + a * u, Yb - b * u], k = got(now); g.clearRect(0, 0, w, h);
    const put = (im, q, z, ax = .5, ay = .5, rot = 0) => { if (!im.complete || !im.width) return; g.save(); g.translate(...q); g.rotate(rot); g.drawImage(im, -z * ax, -z * im.height / im.width * ay, z, z * im.height / im.width); g.restore(); };
    pencil(g, P(0, 0), P(10, 0), '#9b958b', 1.2, 1); pencil(g, P(0, 0), P(5, 4), '#9b958b', 1.2, 2); pencil(g, P(5, 4), P(10, 0), '#9b958b', 1.2, 3);
    pencil(g, P(0, 0), P(now, 0), '#234a8c', 3.4, 1); if (now < 5) pencil(g, P(0, 0), P(now, zx(now)), '#a92c1e', 3.4, 2); else { pencil(g, P(0, 0), P(5, 4), '#a92c1e', 3.4, 2); pencil(g, P(5, 4), P(now, zx(now)), '#a92c1e', 3.4, 3); }
    const cz = sm ? 46 : 84; put(IM.e, [P(0, 0)[0], Yb], cz, .5, .5, -.1); put(IM.s, [P(5, 4)[0], P(5, 4)[1] - cz * .3], cz * .95, .5, .5, .12);
    g.font = `${sm ? 19 : 23}px Hand,cursive`; g.fillStyle = INK; g.textAlign = 'center'; for (let i = 1; i <= 10; i += 1) { const q = P(i, 0); pencil(g, [q[0], q[1] - 4], [q[0] + .6, q[1] + 5], INK, 1.2, i); if (!sm || i % 5 === 0) g.fillText(i === 10 ? 'year 10' : i, Math.min(q[0], w - 26), h - 8); }
    const ez = clamp(u * .46, 20, 42); L[who].forEach((c, i) => { if (now < c.t - 1e-6) return; const f = c.a > c.t ? Math.min(1, (now - c.t) / (c.a - c.t)) : 1, q = P(c.t + (c.a - c.t) * f, c.x + (c.ax - c.x) * f); pencil(g, P(c.t, c.x), q, '#7d776d', .9, i + 5); if (f < 1) put(IM.c, q, ez, .5, .5, Math.sin(i * 2.3) * .14 + (calm ? 0 : Math.sin(n * 3 + i) * .05)); else { g.beginPath(); g.arc(...q, 2.6, 0, TAU); g.fillStyle = INK; g.fill(); } });
    if (k > last) hop = 1; last = k; hop *= .92; const dz = sm ? 54 : 88, j = Math.sin(hop * Math.PI) * 9; put(IM.h, [P(now, 0)[0], Yb + dz * .16 - (who === 'z' ? j : 0)], dz, .5, .86); put(IM.z, [P(now, 0)[0], P(now, zx(now))[1] + dz * .3 - (who === 'h' ? j : 0)], dz, .5, .86);
    $('mo').textContent = `Holly's calendar: year ${now.toFixed(1)}`; const s = who === 'h' ? `Zoe has opened ${k} card${k === 1 ? '' : 's'} in ${(now * .6).toFixed(1)} years. ` + (now < .01 ? 'Press play to start.' : now < 5 ? 'She is running away from the mail, so it has to chase her.' : now < 9.99 ? 'Now she is flying into the mail, and it comes quickly.' : 'All 10 cards, in only 6 years.') : `Holly has opened ${k} card${k === 1 ? '' : 's'} in ${now.toFixed(1)} years. ` + (now < .01 ? 'Press play to start.' : now < 5 ? 'The mail is slow.' : now < 9 ? "Zoe has already turned around, but Holly can't know that yet." : now < 9.99 ? 'The news has arrived: 3 cards in one year.' : 'Only 6 cards, and it took 10 years.'); if ($('mt').textContent !== s) $('mt').textContent = s; });
  const stop = () => { run = false; $('mp').textContent = 'play'; }, go = () => { if (now >= 9.99) { now = 0; last = 0; } run = true; $('mp').textContent = 'pause'; }; $('mp').onclick = () => run ? stop() : go();
  $('ms').addEventListener('input', () => { stop(); now = +$('ms').value; }); const pick = k => { who = k; $('mh').setAttribute('aria-pressed', k === 'h'); $('mz').setAttribute('aria-pressed', k === 'z'); now = last = 0; go(); }; $('mh').onclick = () => pick('h'); $('mz').onclick = () => pick('z'); }

// ---------- 5. flying clocks round a satellite picture of the Earth ----------
{ let u = calm ? 1 : 0; const E = new T.Group(), er = 2; let ready = false;
  const plane = mat => { const g = new T.Group(), b = add(g, new T.CapsuleGeometry(.13, .5, 8, 20), M.white); b.rotation.z = Math.PI / 2; const w = add(g, slab(.26, .05, 1.1, .1), mat, .02, 0, 0); w.rotation.y = -.0; add(g, slab(.16, .05, .44, .06), mat, -.34, .05); const f = add(g, slab(.2, .05, .26, .06), mat, -.35, .16); f.rotation.x = Math.PI / 2; const c = add(g, new T.CylinderGeometry(.21, .21, .07, 32), M.wood, .02, .3); c.rotation.x = Math.PI / 2; add(g, new T.CylinderGeometry(.17, .17, .08, 32), M.white, .02, .3, .005).rotation.x = Math.PI / 2; const hand = new T.Group(); hand.position.set(.02, .3, .06); g.add(hand); add(hand, new T.BoxGeometry(.03, .14, .02), M.ink, 0, .06); g.userData.hand = hand; return g; };
  const SC = .68; const pe = plane(M.red), pw = plane(M.yellow), home = new T.Group(); add(home, new T.CylinderGeometry(.02, .02, .4, 10), M.white, 0, .2); add(home, ballG, M.blue, 0, .42).scale.setScalar(.1);
  const lon = -77 * Math.PI / 180, dirAt = (a, lat, r) => V(Math.cos(lat) * Math.sin(a) * r, Math.sin(lat) * r, Math.cos(lat) * Math.cos(a) * r);
  const seat = (o, a, lat, r, way) => { const p = dirAt(a, lat, r), up = p.clone().normalize(), f = V(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(way), side = f.clone().cross(up); o.position.copy(p); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f, up, side)); o.scale.setScalar(o === home ? 1 : SC); };
  const st = stage('globe', w => clamp(w * .56, 300, 500), w => ({ width: w > 640 ? 10.6 : 6.3, look: V(0, 0), dir: V(0, 4.6, 16) }), (dt, now) => {
    if (!ready) { ready = true; new T.TextureLoader().load('earth.jpg', x => { x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8; const m = new T.Mesh(new T.SphereGeometry(er, 96, 64), new T.MeshStandardMaterial({ map: x, roughness: 1, envMapIntensity: .6, emissive: '#fff', emissiveMap: x, emissiveIntensity: .95 })); m.receiveShadow = true; m.rotation.y = -Math.PI / 2; E.add(m); }); }
    if (!calm) { if (u < 1) u = Math.min(1, u + dt / 11); } const ea = u * 2 * TAU + (u >= 1 ? tail += (calm ? 0 : dt * .25) : tail = 0) - .5; E.rotation.y = ea - lon;
    const L = .62; seat(home, ea, L, er, 1); seat(pe, ea + u * TAU, L * .55, er + .3, 1); seat(pw, ea - u * TAU, L * 1.12, er + .34, -1); if (pw.userData.hand) { pe.userData.hand.rotation.z = -now * 2.2; pw.userData.hand.rotation.z = -now * 2.8; }
    $('ne').textContent = u ? '−' + Math.round(59 * u) : 0; $('nw').textContent = u ? '+' + Math.round(273 * u) : 0;
    for (const [e, o] of [['ge', pe], ['gw', pw], ['gh', home]]) { const v = o.position.clone(); put($(e), v, st, e === 'gh' ? -34 : 44); $(e).style.opacity = v.z > -.2 || Math.hypot(v.x, v.y) > er ? 1 : 0; } });
  let tail = 0; st.s.children.filter(o => o.isMesh).forEach(o => o.visible = false); st.s.add(E, pe, pw, home); $('gb').onclick = () => { if (!calm) { u = 0; tail = 0; } }; }

// ---------- 6. muons, drawn as a long exposure over a real photo. Decay is exponential, set so 27 or 412 of 568 reach the bottom ----------
{ const N = 568, IMG = new Image(); IMG.src = 'mountain.jpg'; let p = calm ? 1 : 0, go = false, seed = 11, shot = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const shower = left => { const o = [...Array(N).keys()]; for (let i = N - 1; i; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } const k = Math.log(N / left); return o.map(r => ({ x: rnd() * 1.1 - .05, lean: (rnd() - .5) * .09, lag: rnd() * .3, w: .45 + rnd() ** 3 * 1.1, a: .07 + rnd() ** 3 * .42, warm: rnd(), die: -Math.log((r + .5) / N) / k })); };
  const pane = (id, out, S) => { let trail, tg, was = -1, mine = -1; const t = toy(id, w => w * 1.18, (w, h, d) => { const c = $(id); c.width = w * d; c.height = h * d; trail = document.createElement('canvas'); trail.width = w * d; trail.height = h * d; tg = trail.getContext('2d'); was = -1; t.d = d; }, () => {
      const g = $(id).getContext('2d'), { w, h, d } = t, z = clamp(w / 420, .4, 1), ground = h * 1.02; if (!IMG.width) return; if (mine !== shot) { mine = shot; was = -1; } if (was === p && !go) return;
      if (was < 0 || p < was) { tg.setTransform(d, 0, 0, d, 0, 0); tg.clearRect(0, 0, w, h); was = 0; }
      const e = m => clamp(p * 1.3 - m.lag, 0, 1), e0 = m => clamp(was * 1.3 - m.lag, 0, 1), at = (m, f) => [(m.x + m.lean * f) * w, f * ground]; tg.globalCompositeOperation = 'lighter'; tg.lineCap = 'butt'; let left = 0; const heads = [];
      for (const m of S) { const f = e(m), f0 = e0(m); if (f < m.die) left++; const a = Math.min(f0, m.die), b = Math.min(f, m.die, 1); if (b > a) { const [x0, y0] = at(m, a), [x1, y1] = at(m, b); tg.strokeStyle = m.warm > .8 ? `rgba(255,222,180,${m.a * z})` : `rgba(205,226,255,${m.a * z})`; tg.lineWidth = m.w * (.4 + .6 * z); tg.beginPath(); tg.moveTo(x0, y0); tg.lineTo(x1, y1); tg.stroke(); if (b < 1 && b < m.die) heads.push([x1, y1, m]); }
        if (f >= m.die && f0 < m.die && m.die < 1) { const [x, y] = at(m, m.die), q = m.warm * 9; tg.strokeStyle = `rgba(255,196,140,${.5 * z})`; tg.lineWidth = .7; tg.beginPath(); tg.moveTo(x, y); tg.lineTo(x + Math.cos(q) * 7 * z, y + (4 + Math.abs(Math.sin(q)) * 7) * z); tg.stroke(); tg.fillStyle = 'rgba(255,220,185,.75)'; tg.beginPath(); tg.arc(x, y, 1.1 * z, 0, TAU); tg.fill(); } }
      was = p; g.setTransform(d, 0, 0, d, 0, 0); const s = Math.max(w / IMG.width, h / IMG.height); g.globalCompositeOperation = 'source-over'; g.drawImage(IMG, (w - IMG.width * s) / 2, (h - IMG.height * s) / 2, IMG.width * s, IMG.height * s); g.globalCompositeOperation = 'lighter'; g.drawImage(trail, 0, 0, w, h);
      for (const [x, y, m] of heads) { const r = 2 + m.w * 2.2, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.3, 'rgba(215,230,255,.5)'); q.addColorStop(1, 'rgba(160,190,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } g.globalCompositeOperation = 'source-over'; $(out).textContent = left; }); return t; };
  toys.push({ get seen() { return go; }, w: 1, step(dt) { if (!a.seen && !b.seen) return; p = Math.min(1, p + dt / 5.5); if (p >= 1) { go = false; a.last = b.last = true; } } });
  const a = pane('m1', 'u1', shower(27)), b = pane('m2', 'u2', shower(412)); const drop = () => { shot++; if (calm) { p = 1; return; } p = 0; go = true; }; a.first = drop; $('ub').onclick = drop; IMG.onload = () => shot++; }

// ---------- 7. your turn: peg dolls photographed at six ages ----------
{ const f = n => n >= 20 ? Math.round(n) : n.toFixed(1), age6 = a => a < 6 ? 3 : a < 18 ? 12 : a < 40 ? 25 : a < 60 ? 50 : a < 80 ? 70 : 85; for (const w of 'hz') for (const a of [3, 12, 25, 50, 70, 85]) new Image().src = `${w}${a}.webp`;
  const run = () => { const v = 1 - 10 ** (-$('yv').value * .05), d = +$('yd').value, age = clamp(Math.round(+$('ya').value) || 1, 1, 100), e = 2 * d / v, m = e * Math.sqrt(1 - v * v), me = age + m, tw = age + e, pc = v * 100, gone = 110;
    $('yl').textContent = d; $('yo').textContent = `Your speed: ${pc < 99 ? pc.toFixed(0) : pc < 99.9 ? pc.toFixed(1) : pc.toFixed(3)}% of the speed of light`;
    const set = (im, w, a, name) => { const src = `${w}${age6(a)}.webp`; if (!im.src.endsWith(src)) im.src = src; im.style.filter = a > gone ? 'grayscale(1) opacity(.35)' : ''; im.alt = `${name}, as a peg doll aged about ${Math.floor(Math.min(a, 100))}`; }; set($('fy'), 'z', me, 'You'); set($('ft'), 'h', tw, 'Your twin');
    $('ty').textContent = me > gone ? "You didn't make it." : `You come home at ${Math.floor(me)}.`; $('tt').textContent = tw > gone ? 'Your twin is long gone.' : `Your twin is ${Math.floor(tw)}.`; $('uy').textContent = me > gone ? `${f(m)} years is too long. Go faster.` : `${f(m)} years went by for you`; $('ut').textContent = `${f(e)} years went by on Earth`; };
  for (const i of ['ya', 'yd', 'yv']) $(i).addEventListener('input', run); run(); }
