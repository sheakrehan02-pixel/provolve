import * as T from 'three';
import { N, grid } from './places.js';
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
    if (!R) { try { R = new T.WebGLRenderer({ canvas: $(id), antialias: true, alpha: true }); } catch { $(id).insertAdjacentHTML('afterend', '<p>This toy needs WebGL, which is switched off in your browser.</p>'); return; } R.shadowMap.enabled = true; R.localClippingEnabled = true; R.shadowMap.type = T.VSMShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; const pm = new T.PMREMGenerator(R); tl.load('room.jpg', x => { x.mapping = T.EquirectangularReflectionMapping; x.colorSpace = T.SRGBColorSpace; s.environment = pm.fromEquirectangular(x).texture; s.environmentIntensity = 1.15; }); }
    R.setPixelRatio(d); R.setSize(w, hh, false); cam.aspect = w / hh; const v = view(w, hh), ht = Math.tan(T.MathUtils.degToRad(15)); cam.fov = T.MathUtils.radToDeg(2 * Math.atan(ht / cam.aspect)); look.copy(v.look); base.copy(v.look).add(v.dir.clone().setLength(v.width / 2 / ht)); cam.updateProjectionMatrix();
  }, (dt, now) => { if (!R) return; ptr.x += (ptr.tx - ptr.x) * .06; ptr.y += (ptr.ty - ptr.y) * .06; step(dt, now, t); cam.position.copy(base).add(V(ptr.x * 2.4, ptr.y * 1.1, 0)); cam.lookAt(look); R.render(s, cam); });
  if (!calm) $(id).addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || t.held) return; const b = $(id).getBoundingClientRect(); ptr.tx = (e.clientX - b.left) / b.width * 2 - 1; ptr.ty = -(e.clientY - b.top) / b.height * 2 + 1; });
  return Object.assign(t, { s, cam });
}
const put = (el, v, t, dy = 0) => { const p = v.clone().project(t.cam); el.style.left = (p.x + 1) * 50 + '%'; el.style.top = `calc(${(1 - p.y) * 50}% + ${dy}px)`; };

// ---------- 2D helpers ----------
const flat = (id, h, step) => { const g = $(id).getContext('2d'); return toy(id, h, (w, hh, d) => { $(id).width = w * d; $(id).height = hh * d; g.setTransform(d, 0, 0, d, 0, 0); }, (dt, n, t) => step(g, t.w, t.h, dt, n, t)); };
// ---------- the Earth, as a wooden toy you can slice ----------
const R0 = 2.9, YC = 4.15, MIN = 42.2, TOP = 17700, MI = 3959, say = n => Math.round(n).toLocaleString('en-US');
const round = (n, k) => say(Math.round(n / k) * k), ease = x => x * x * (3 - 2 * x), mix = (a, b, t) => a + (b - a) * t;
const at = (la, lo) => { la *= Math.PI / 180; lo *= Math.PI / 180; return V(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)); };
const earthPic = pic('earth.jpg'), grain = pic('paint_white.jpg');
const groovePic = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, '#120a06'); l.addColorStop(.35, '#2b1a11'); l.addColorStop(.85, '#4a3121'); l.addColorStop(1, '#7a563a'); g.fillStyle = l; g.fillRect(0, 0, 4, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
function earth(st, stand = true) {
  const g = new T.Group(); g.position.y = YC; st.s.add(g);
  const plane = new T.Plane(new T.Vector3(0, 0, -1), 9), ball = add(g, new T.SphereGeometry(R0, 120, 80), new T.MeshStandardMaterial({ map: earthPic, bumpMap: grain, bumpScale: .5, roughness: .52, clippingPlanes: [plane], clipShadows: true }));
  const U = { uC: { value: 0 }, uDim: { value: 2 } }, fm = new T.MeshStandardMaterial({ map: grain, bumpMap: grain, bumpScale: .9, roughness: .62 });
  fm.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;uniform float uC,uDim;').replace('#include <map_fragment>', `
      float an=atan(vP.y,vP.x),rr=sqrt(uC*uC+dot(vP,vP)*(1.-uC*uC)),w=.0045*sin(an*5.+1.)+.003*sin(an*9.+2.)+.0012*sin(an*17.);
      vec3 gr=texture2D(map,vP*.8+.5).rgb,gb=texture2D(map,vP.yx*2.3+.2).rgb;float l=dot(gr,vec3(.33))*.6+dot(gb,vec3(.33))*.4;
      vec3 crust=vec3(.085,.042,.022),man=mix(vec3(.42,.055,.030),vec3(.27,.034,.022),smoothstep(.55,1.,rr)),oc=mix(vec3(.90,.42,.055),vec3(.78,.27,.035),smoothstep(.2,.55,rr)),ic=vec3(.93,.78,.36);
      vec3 c=mix(man,crust,smoothstep(.974,.980,rr+w*.5));c=mix(oc,c,smoothstep(.541,.551,rr+w));c=mix(ic,c,smoothstep(.185,.195,rr+w));
      c*=1.-.35*exp(-pow((rr+w-.546)/.006,2.))-.3*exp(-pow((rr+w-.19)/.006,2.));
      float lum=dot(c,vec3(.3,.5,.2)),o=smoothstep(uDim-.004,uDim+.004,rr);c=mix(c,vec3(.36,.34,.31)*(.75+lum*.5),o*.86);
      c*=1.-.8*exp(-pow((rr-uDim)/.006,2.));
      diffuseColor.rgb*=0.;diffuseColor.rgb+=c*(.35+.95*l);`); };
  const face = add(g, new T.CircleGeometry(1, 160), fm); face.castShadow = false;
  if (stand) { add(st.s, slab(3.1, .3, 1.9, .3), M.wood, 0, .15, -.5); rod(st.s, V(0, .2, -1.1), V(0, YC - 1.6, -1.1), .13, M.wood); }
  const o = { g, ball, face, U, c: 1.02, cut(c) { o.c = c; plane.constant = c * R0; const r = Math.sqrt(Math.max(0, 1 - c * c)) * R0; face.visible = c < .999; face.scale.set(r, r, 1); face.position.z = c * R0; U.uC.value = c; } }; o.cut(1.02); return o; }
// a groove cut into the flat face, from a to b
function groove(g, w = .3) { const m = add(g, new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ map: groovePic, roughness: .9, transparent: true })); m.castShadow = false; return { m, set(a, b) { const d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, .5); m.position.z = .012; m.scale.set(d.length(), w, 1); m.rotation.z = Math.atan2(d.y, d.x); } }; }
const zoe = (k = .34) => { const o = new T.Group(), p = doll(M.red, true); p.scale.setScalar(k); p.position.y = -.75 * k; o.add(p); o.userData.p = p; return o; };
const holly = (k = .34) => { const o = new T.Group(), p = doll(M.blue, false); p.scale.setScalar(k); p.position.y = -.75 * k; o.add(p); return o; };
const grab = (t, test, move, end) => { const c = t.c, ray = new T.Raycaster(), pl = new T.Plane(new T.Vector3(0, 0, 1), 0), hit = V(0, 0), w = e => { const r = c.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), t.cam); return ray.ray.intersectPlane(pl, hit); }; let on = false;
  c.addEventListener('pointerdown', e => { const h = w(e); if (!h || !test(h)) return; on = t.held = true; c.setPointerCapture(e.pointerId); move(h); });
  c.addEventListener('pointermove', e => { const h = w(e); if (!h) return; if (on) move(h); else if (e.pointerType === 'mouse') c.style.cursor = test(h, true) ? 'grab' : ''; });
  for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => { if (on) { on = t.held = false; end && end(); } });
  for (const k of ['touchstart', 'touchmove']) c.addEventListener(k, e => { if (on) e.preventDefault(); }, { passive: false }); };
const tall = w => w < 640 ? w * 1.17 : clamp(w * .62, 420, 575), front = (w, wide = 14, slim = 7.5, y = 4.2) => ({ width: w < 640 ? slim : wide, look: V(w < 640 ? .12 : 0, w < 640 ? 4.02 : y), dir: V(9.4, 4.4, 17) });

// ---------- where am I? a small picture whose colours are place numbers ----------
let where = () => '', sea = () => false;
new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = grid; }).then(im => { const c = document.createElement('canvas'); c.width = 720; c.height = 360; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, 720, 360).data;
  const id = p => { const la = Math.asin(clamp(p.y, -1, 1)) * 180 / Math.PI, lo = Math.atan2(-p.z, p.x) * 180 / Math.PI, x = Math.floor((lo + 180) * 2) % 720, y = clamp(Math.floor((90 - la) * 2), 0, 359), k = (y * 720 + x) * 4; return d[k] + 256 * d[k + 1]; };
  where = p => { const i = id(p); return i >= N.sea ? 'the ' + N.n[i] : N.n[i]; }; sea = p => id(p) >= N.sea; jumpText(); });

const copy = async (b, label, text) => { try { await navigator.clipboard.writeText(text); b.textContent = 'copied, now paste it'; } catch { prompt('Copy this:', text); } setTimeout(() => b.textContent = label, 2200); };
// ---------- 1. jump ----------
let jumpText = () => {};
{ const FR = at(33.15, -96.82); let mode = 'aim', t0 = 0, u = 0, legs = 0, want = false, c0 = 0, spot = at(33.15, -96.82), home = 'Frisco, Texas', idle = true, vx = 0, down = null, turn = 0; const st = stage('jump', w => Math.min(tall(w), 500), w => front(w), step), E = earth(st), gr = groove(E.g, .4), z = zoe(.42); gr.m.rotation.z = Math.PI / 2; E.g.add(z);
  gr.set(V(0, R0), V(0, -R0)); const pin = new T.Group(); rod(pin, V(0, 0), V(0, .42), .035, M.wire); add(pin, ballG, M.red, 0, .5).scale.setScalar(.15); E.ball.add(pin); const setPin = () => { pin.position.copy(spot).multiplyScalar(R0); pin.quaternion.setFromUnitVectors(Y, spot); };
  const dots = new T.InstancedMesh(new T.SphereGeometry(.035, 10, 8), new T.MeshBasicMaterial({ color: '#f6d58a' }), 43), mm = new T.Matrix4(); E.g.add(dots); dots.frustumCulled = false;
  const q0 = new T.Quaternion(), q1 = new T.Quaternion(), look = () => { E.ball.quaternion.setFromUnitVectors(spot, V(-.18, .42, .89).normalize()); const n = V(0, 1, 0).applyQuaternion(E.ball.quaternion); }; 
  // start with north up and the spot facing us
  const face = p => { const lo = Math.atan2(-p.z, p.x), la = Math.asin(p.y); E.ball.quaternion.setFromEuler(new T.Euler(clamp(la, -.9, .9) * .8, -lo - Math.PI / 2, 0, 'XYZ')); }; { const m = /^#hole=(-?[\d.]+),(-?[\d.]+)$/.exec(location.hash); if (m && Math.abs(m[1]) <= 90) { spot = at(+m[1], +m[2]); home = spot.angleTo(FR) < .02 ? home : ''; } } face(spot); setPin();
  const far = () => spot.clone().negate(), out = () => { const f = far(); return where(f); };
  jumpText = force => { if (mode !== 'aim' && !force) return; $('jt').innerHTML = `You are ${!home && sea(spot) ? 'floating' : 'standing'} in <b>${home || where(spot) || 'Texas'}</b>.`; };
  const go = () => { if (mode === 'aim') { mode = 'open'; t0 = 0; q0.copy(E.ball.quaternion); q1.setFromUnitVectors(spot.clone().applyQuaternion(q0), Y).multiply(q0); $('jh').hidden = true; } u = 0; legs = 0; want = false; $('jo').textContent = 'climb out on the other side'; $('js').hidden = true; $('jb').hidden = true; $('jp').hidden = $('jo').hidden = false; };
  $('jb').onclick = go; const shut = () => { mode = 'close'; t0 = 0; c0 = Math.min(1, E.c); q0.copy(E.ball.quaternion); face(spot); q1.copy(E.ball.quaternion); E.ball.quaternion.copy(q0); setPin(); idle = false; vx = 0; $('jp').hidden = $('jo').hidden = true; $('jw').textContent = ''; };
  $('jp').onclick = () => { shut(); jumpText(true); }; $('jo').onclick = () => { want = true; $('jo').textContent = 'get ready to grab on…'; };
  const climb = () => { spot = far(); home = spot.angleTo(FR) < .02 ? 'Frisco, Texas' : ''; shut(); jumpText(true); $('js').hidden = false; };
  $('js').onclick = async () => { const o = far(), k = 180 / Math.PI, la = (Math.asin(clamp(o.y, -1, 1)) * k).toFixed(2), lo = (Math.atan2(-o.z, o.x) * k).toFixed(2), from = o.angleTo(FR) < .02 ? 'Frisco, Texas' : where(o); copy($('js'), 'send this hole to a friend', `I jumped in a hole in ${from} and came out in ${home || where(spot)}. Where do you come out? ${location.href.split('#')[0]}#hole=${la},${lo}`); };
  function step(dt, now) { const say1 = (m, v, d) => $('jt').innerHTML = `<span class="tri"><span><b>${Math.floor(m)}</b>minutes</span><span><b>${round(v, 100)}</b>miles an hour</span><span><b>${round(d, 10)}</b>miles down</span></span>`;
    if (mode === 'aim') { if (!down) { vx *= .94; E.ball.rotateOnWorldAxis(Y, vx + (idle && !calm ? dt * .06 : 0)); } z.visible = dots.visible = gr.m.visible = false; pin.visible = true; pin.scale.setScalar(1 + .07 * Math.sin(now * 4)); return; }
    if (mode === 'open') { t0 += calm ? 9 : dt; E.ball.quaternion.slerpQuaternions(q0, q1, ease(clamp(t0 / 1, 0, 1))); E.cut(mix(1.001, 0, ease(clamp((t0 - .7) / 1.5, 0, 1)))); const a = clamp((t0 - .9) / .4, 0, 1); pin.visible = t0 < .9; z.visible = !pin.visible; z.position.set(0, R0 + .33 + Math.sin(clamp((t0 - 2.1) / .5, 0, 1) * Math.PI) * .28, .2); z.scale.setScalar(Math.max(.01, a)); z.rotation.z = 0; gr.m.visible = E.c < .2; gr.m.material.opacity = clamp(1 - E.c * 6, 0, 1); dots.visible = false; if (t0 > 2.6) { mode = 'fall'; u = 0; } return; }
    if (mode === 'close') { t0 += calm ? 9 : dt; z.visible = dots.visible = false; E.cut(mix(c0, 1.02, ease(clamp(t0 / 1, 0, 1)))); E.ball.quaternion.slerpQuaternions(q0, q1, ease(clamp((t0 - .6) / 1.2, 0, 1))); gr.m.visible = E.c < .15; if (t0 > 1.8) { mode = 'aim'; $('jb').hidden = false; $('jh').hidden = false; $('jw').textContent = $('jm').textContent = ''; E.cut(1.02); pin.visible = true; jumpText(); } return; }
    // falling: one leg is 42 minutes, shown in 7 seconds, then a rest at the far edge
    u += dt / 7 * (calm ? 3 : 1); const rest = .7, k = Math.min(1, u), dir = legs % 2 ? -1 : 1, y = Math.cos(Math.PI * k) * dir, end = u > 1, p = end ? clamp((u - 1) / rest, 0, 1) : 0;
    const lift = .33, py = y * R0 + dir * -1 * 0; z.visible = true; z.scale.setScalar(1); const edge = ease(clamp((Math.abs(y) - .9) / .1, 0, 1)); z.position.set(0, py + Math.sign(y) * lift * edge + (end ? -dir * Math.sin(clamp(p * 3, 0, 1) * Math.PI) * .25 : 0), .2);
    const base = legs % 2 ? Math.PI : 0; z.rotation.z = base + (end ? ease(clamp(p * 3, 0, 1)) * Math.PI : 0);
    dots.visible = true; for (let i = 0; i < 43; i++) { const on = i / 42.2 < k; mm.makeScale(on ? 1 : 0, on ? 1 : 0, on ? 1 : 0); mm.setPosition(0, Math.cos(Math.PI * Math.min(1, i / 42.2)) * dir * R0, .06); dots.setMatrixAt(i, mm); } dots.instanceMatrix.needsUpdate = true;
    say1(k * MIN, Math.sin(Math.PI * k) * TOP, (1 - Math.abs(y)) * MI);
    const f = legs % 2 ? spot : far(), nm = legs % 2 ? (home || where(spot)) : where(f); $('jw').textContent = end ? (legs % 2 ? 'home again: ' : 'you come out in ') + nm + (!(legs % 2) ? sea(f) ? '. Hold your breath!' : '. You stayed dry!' : '') : k > .47 && k < .53 ? 'the middle! top speed' : k > .75 ? 'slowing down…' : k < .3 ? 'speeding up…' : '';
    if (want && end && !(legs % 2) && p > .35) { climb(); return; } if (u > 1 + rest) { u = 0; legs++; } }
  const c = $('jump'), ray = new T.Raycaster(), hit = e => { const r = c.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), st.cam); return ray.intersectObject(E.ball, false)[0]; };
  c.addEventListener('pointerdown', e => { if (mode !== 'aim' || !hit(e)) return; down = { x: e.clientX, y: e.clientY, m: 0 }; st.held = true; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (!down) { if (e.pointerType === 'mouse') c.style.cursor = mode === 'aim' && hit(e) ? 'pointer' : ''; return; } const dx = e.clientX - down.x, dy = e.clientY - down.y; down.m = Math.max(down.m, Math.hypot(dx, dy)); if (down.m < 7) return; idle = false; vx = dx * .007; E.ball.rotateOnWorldAxis(Y, vx); if (e.pointerType === 'mouse') E.ball.rotateOnWorldAxis(V(1, 0, 0), dy * .006); down.x = e.clientX; down.y = e.clientY; });
  c.addEventListener('pointerup', e => { if (!down) return; const tap = down.m < 7; down = null; st.held = false; if (!tap) return; const h = hit(e); if (!h) return; spot = E.ball.worldToLocal(h.point.clone()).normalize(); home = ''; $('js').hidden = true; idle = false; vx = 0; setPin(); jumpText(); }); c.addEventListener('pointercancel', () => { down = null; st.held = false; });
  c.tabIndex = 0; c.addEventListener('keydown', e => { const d = { ArrowLeft: [0, -5], ArrowRight: [0, 5], ArrowUp: [5, 0], ArrowDown: [-5, 0] }[e.key]; if (!d || mode !== 'aim') return; e.preventDefault(); const k = 180 / Math.PI, la = Math.asin(clamp(spot.y, -1, 1)) * k, lo = Math.atan2(-spot.z, spot.x) * k; spot = at(clamp(la + d[0], -89, 89), lo + d[1]); home = ''; $('js').hidden = true; idle = false; vx = 0; face(spot); setPin(); jumpText(); });
  jumpText(); }

// ---------- 2. how hard does it pull down there? ----------
{ let r = 1, tr = 1, hint = !calm; const st = stage('pull', tall, w => front(w), (dt, now) => { if (hint) tr = .72 + .28 * Math.cos(now * 1.1); r += (tr - r) * Math.min(1, dt * 12); const a = Math.abs(r); z.position.set(0, r * R0 + (a > .97 ? .3 * Math.sign(r) * (a - .97) / .03 : 0), .22); z.rotation.z = r < 0 ? Math.PI : 0; E.U.uDim.value = a > .985 ? 2 : a;
    const len = a * 1.7, d = -Math.sign(r); shaft.visible = head.visible = len > .1; if (shaft.visible) { const y0 = r * R0; lay(shaft, V(.62, y0), V(.62, y0 + d * len), .05); shaft.position.z = .25; head.position.set(.62, y0 + d * (len + .12), .25); head.rotation.z = d > 0 ? 0 : Math.PI; }
    const lb = Math.round(a * 100); $('pt').innerHTML = `If you weigh 100 pounds at home, a scale down here says <b>${lb}</b>.`; if (st.held || hint) $('ps').value = Math.round((1 - r) * 50); });
  const E = earth(st); E.cut(0); E.ball.rotation.set(.4, 1.9, 0); const gr = groove(E.g, .4); gr.set(V(0, R0), V(0, -R0)); const z = zoe(.42), shaft = add(E.g, rodG, M.yellow), head = add(E.g, new T.ConeGeometry(.15, .3, 24), M.yellow); E.g.add(z);
  $('ps').addEventListener('input', () => { hint = false; tr = 1 - $('ps').value / 50; });
  grab(st, (h, hover) => Math.abs(h.x) < 1 && Math.abs(h.y - YC - r * R0) < 1.1, h => { hint = false; $('pn').hidden = true; tr = clamp((h.y - YC) / R0, -1, 1); }); }

// ---------- 3. three tunnels, one race ----------
{ let u = -1, pick = '', done = false; const st = stage('race', tall, w => front(w), step), E = earth(st); E.cut(0); E.ball.rotation.set(.3, 4.4, 0);
  const T3 = [['red', M.red, 158, -12], ['yellow', M.yellow, 128, 38], ['blue', M.blue, 104, 70]].map(([n, m, a, b], i) => { const g = groove(E.g, .2), z = .16; const ka = add(E.g, ballG, M.white), kb = add(E.g, ballG, M.white), ball = add(E.g, ballG, m); ball.scale.setScalar(.21); for (const k of [ka, kb]) k.scale.setScalar(.13); return { n, g, a, b, ka, kb, ball, z }; });
  const P = (d, k = 1) => V(Math.cos(d * Math.PI / 180) * R0 * k, Math.sin(d * Math.PI / 180) * R0 * k);
  const lay3 = () => T3.forEach(o => { o.g.set(P(o.a), P(o.b)); o.ka.position.copy(P(o.a, 1.05)).setZ(.1); o.kb.position.copy(P(o.b, 1.05)).setZ(.1); }); lay3();
  function step(dt) { if (u >= 0 && u < 1) { u = Math.min(1, u + dt / 5.5); if (u === 1) { done = true; $('rt').innerHTML = `All three: <b>42</b> minutes.` + (pick ? ` You picked ${pick}. It was a tie.` : ''); $('rg').textContent = 'race again'; $('rl').textContent = 'All three balls arrive together after 42 minutes.'; } else $('rt').innerHTML = `<b>${Math.floor(u * MIN)}</b> min`; }
    const k = (1 - Math.cos(Math.PI * Math.max(0, u))) / 2; T3.forEach(o => { const a = P(o.a), b = P(o.b), p = a.lerp(b, k), dx = P(o.b).sub(P(o.a)); o.ball.position.set(p.x, p.y, o.z); o.ball.rotation.z = -k * dx.length() / .21; }); }
  const start = () => { u = 0; done = false; $('rn').hidden = true; }; $('rg').onclick = start; document.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { pick = b.dataset.pick; document.querySelectorAll('[data-pick]').forEach(x => x.setAttribute('aria-pressed', x === b)); start(); });
  let cur = null; grab(st, h => { let best = .55, f = null; T3.forEach(o => { for (const e of ['a', 'b']) { const p = P(o[e], 1.05), d = Math.hypot(h.x - p.x, h.y - YC - p.y); if (d < best) { best = d; f = [o, e]; } } }); if (f) cur = f; return !!f; }, h => { if (!cur) return; const [o, e] = cur, d = Math.atan2(h.y - YC, h.x) * 180 / Math.PI; const other = P(o[e === 'a' ? 'b' : 'a']); if (P(d).distanceTo(other) < .7) return; o[e] = d; u = -1; $('rn').hidden = true; $('rt').textContent = 'Now let them go.'; lay3(); }); }

// ---------- 4. thrown sideways ----------
{ let ph = 0, v = 0, one = false; const st = stage('throw', tall, w => front(w, 14.6, 8), (dt, now) => { v += ($('ts').value / 100 - v) * Math.min(1, dt * 8); if (!calm) ph += dt / 6.5 * Math.PI; else if (one) { ph = Math.min(Math.PI, ph + dt / 6.5 * Math.PI); if (ph === Math.PI) one = false; } const pos = q => V(Math.sin(q) * v * (R0 + .3 * v), Math.cos(q) * (R0 + .3 * v)); const p = pos(ph), q = ph % TAU, edge = Math.max(0, Math.abs(Math.cos(ph)) - .93) / .07;
    z.position.copy(p); z.position.z = .3; z.position.y += (1 - v) * .32 * edge * Math.sign(p.y); const want = -Math.atan2(p.x, p.y); z.rotation.z = v > .25 ? want : (Math.cos(ph) < 0 && edge > 0 ? Math.PI : z.rotation.z % TAU * (edge > 0 ? 0 : 1));
    b.position.set(0, Math.cos(ph) * R0 + .32 * edge * Math.sign(Math.cos(ph)), .2); b.visible = v > .12; for (let i = 0; i < 90; i++) { const a = pos(i / 90 * TAU); mm.makeTranslation(a.x, a.y, .05); dots.setMatrixAt(i, mm); } dots.instanceMatrix.needsUpdate = true; if (b.visible) { lay(link, V(0, Math.cos(ph) * R0), V(p.x, Math.cos(ph) * R0), .012); link.position.z = .1; } link.visible = b.visible && Math.abs(p.x) > .3; });
  const E = earth(st); E.cut(0); E.ball.rotation.set(.2, .4, 0); const gr = groove(E.g, .4); gr.set(V(0, R0), V(0, -R0)); const z = zoe(.42), b = holly(.38), dots = new T.InstancedMesh(new T.SphereGeometry(.04, 10, 8), new T.MeshBasicMaterial({ color: '#f6d58a' }), 90), mm = new T.Matrix4(), link = add(E.g, rodG, M.wire); dots.frustumCulled = false; E.g.add(z, b, dots);
  const lab = () => { const k = $('ts').value / 100; $('tt').innerHTML = k < .01 ? 'She just drops. Other side in <b>42</b> minutes.' : k > .985 ? '<b>17,700</b> mph. She never touches the ground again. Other side in <b>42</b> minutes.' : `<b>${round(k * TOP, 100)}</b> mph sideways. Other side in <b>42</b> minutes.`; }; lab(); $('ts').addEventListener('input', () => { lab(); if (calm) { ph = 0; one = true; } }); }

// ---------- 5. zoom in on the deepest hole ----------
{ const tex = {}; for (const [k, f] of Object.entries({ m: 'paint_red.jpg', c: 'wood.jpg', o: 'paint_yellow.jpg' })) { tex[k] = new Image(); tex[k].src = f; } let z = 0, auto = 0;
  const t = flat('deep', w => clamp(w * .62, 330, 520), (g, w, h, dt) => { if (auto) { auto = Math.min(1, auto + dt / 6); $('ds').value = ease(auto) * 100; if (auto === 1) auto = 0; } z += ($('ds').value / 100 - z) * Math.min(1, dt * 9);
    const H = 8700 * Math.pow(17 / 8700, z), s = h * .80 / H, y0 = h * mix(.09, .42, ease(z)), cx = w / 2, R = MI * s, cy = y0 + R; g.clearRect(0, 0, w, h);
    const disc = (r, fill, im, al) => { g.save(); g.beginPath(); if (R > 60000) g.rect(0, cy - r * R, w, h * 3); else g.arc(cx, cy, r * R, 0, TAU); g.fillStyle = fill; g.fill(); if (im && im.complete && im.width) { g.clip(); g.globalAlpha = al; g.globalCompositeOperation = 'multiply'; const k = Math.max(w, h); g.drawImage(im, 0, 0, k, k); } g.restore(); };
    const crust = 1 - 22 / MI; disc(1, '#b58a5e', tex.c, .9); disc(crust, '#c65a41', tex.m, .3); disc(.546, '#ecab4d', tex.o, .25); disc(.19, '#f4dc97', null, 0);
    g.lineCap = 'round'; const line = (a, b, col, wd) => { g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }, fs = w < 560 ? 19 : 24, txt = (s1, x, y, al = 'left', col = INK, a = 1) => { g.globalAlpha = a; g.font = `${fs}px Hand,cursive`; g.textAlign = al; g.fillStyle = col; g.fillText(s1, x, y); g.globalAlpha = 1; };
    g.strokeStyle = '#4c6b3a'; g.lineWidth = 3; g.beginPath(); if (R > 60000) { g.moveTo(0, y0); g.lineTo(w, y0); } else g.arc(cx, cy, R, 0, TAU); g.stroke();
    const d = m => y0 + m * s, on = clamp((z - .72) / .16, 0, 1), sm = w < 560; line([cx, y0], [cx, d(7.6)], '#fff6e0', Math.max(1.4, 3 * on + 1)); line([cx, y0], [cx, d(7.6)], '#1b0f08', Math.max(.8, 3 * on));
    if (z < .5) { const a = 1 - z * 2; g.globalAlpha = a; line([cx + 62, y0 - 14], [cx + 7, y0 - 3], INK, 1.6); g.globalAlpha = 1; txt('it is right here', cx + 68, y0 - 10, 'left', INK, a); }
    if (on > 0) { txt('the deepest hole', cx + 14, d(7.6) + 4, 'left', '#fff6e0', on); txt('7.6 miles', cx + 14, d(7.6) + 4 + fs, 'left', '#fff6e0', on); const mx = w * (sm ? .17 : .22); g.globalAlpha = on; line([mx, y0], [mx, d(2.5)], '#1b0f08', 5); g.globalAlpha = 1; txt('deepest mine', mx, d(2.5) + fs, 'center', '#fff6e0', on);
      const ex = w * (sm ? .80 : .80); g.globalAlpha = on; const pt = (x, y) => [ex + x * s, d(-y)], poly = (c, ...q) => { g.fillStyle = c; g.beginPath(); q.forEach(p => g.lineTo(...pt(...p))); g.fill(); };
      poly('#7d776f', [-7, 0], [-5.6, 1.1], [-4.6, 1.5], [-3.6, 2.9], [-2.9, 3.0], [-1.7, 4.4], [-1.2, 4.5], [0, 5.5], [.7, 4.7], [1.3, 4.6], [2.5, 3.1], [3.4, 2.9], [4.6, 1.4], [5.6, 1.0], [7, 0]); poly('#5d5852', [0, 5.5], [.7, 4.7], [1.3, 4.6], [2.5, 3.1], [3.4, 2.9], [4.6, 1.4], [5.6, 1.0], [7, 0], [1.6, 0], [.7, 1.6], [1.0, 2.6], [.1, 3.7], [.4, 4.5]);
      poly('#f4f3ef', [0, 5.5], [-1.2, 4.5], [-1.7, 4.4], [-2.5, 3.5], [-1.7, 3.7], [-1.2, 3.2], [-.6, 3.8], [.1, 3.7], [.4, 4.5]); poly('#cfd3d6', [0, 5.5], [.7, 4.7], [1.3, 4.6], [2.0, 3.7], [1.3, 3.9], [.8, 3.4], [.1, 3.7], [.4, 4.5]); g.globalAlpha = 1; txt('Mount Everest', ex, d(-5.5) - 8, 'center', INK, on); }
    const cr = clamp((z - .45) / .15, 0, 1) * (1 - clamp((z - .86) / .08, 0, 1)); if (cr > 0) txt('bottom of the crust', w * .06, d(22) - 8, 'left', '#fff6e0', cr);
    const zz = H / .8 < 100 ? say(H / .8) : round(H / .8, 10); $('dt').innerHTML = z < .06 ? 'The whole Earth. The deepest hole anyone ever dug is on here, at its real size.' : z > .97 ? `Now the picture is only <b>${zz}</b> miles tall. There it is.` : `This picture is <b>${zz}</b> miles tall.`; });
  $('dz').onclick = () => { if (calm) { $('ds').value = 100; return; } auto = $('ds').value > 90 ? .0001 : Math.max(.0001, $('ds').value / 100); }; $('ds').addEventListener('input', () => auto = 0); }

// ---------- 6. a train to anywhere ----------
{ const C = { 'Frisco, Texas': [33.15, -96.82], 'DFW Airport': [32.9, -97.04], 'New York': [40.71, -74.01], 'Los Angeles': [34.05, -118.24], Chicago: [41.88, -87.63], Miami: [25.76, -80.19], Seattle: [47.61, -122.33], Honolulu: [21.31, -157.86], Anchorage: [61.22, -149.9], Toronto: [43.65, -79.38], 'Mexico City': [19.43, -99.13], 'São Paulo': [-23.55, -46.63], 'Buenos Aires': [-34.6, -58.38], Lima: [-12.05, -77.04], London: [51.51, -.13], Paris: [48.86, 2.35], Madrid: [40.42, -3.7], Rome: [41.9, 12.5], Berlin: [52.52, 13.4], Reykjavik: [64.15, -21.94], Istanbul: [41.01, 28.98], Cairo: [30.04, 31.24], Lagos: [6.52, 3.38], Nairobi: [-1.29, 36.82], 'Cape Town': [-33.92, 18.42], Dubai: [25.2, 55.27], Karachi: [24.86, 67], Mumbai: [19.08, 72.88], Delhi: [28.61, 77.21], Dhaka: [23.81, 90.41], Bangkok: [13.76, 100.5], Singapore: [1.35, 103.82], Beijing: [39.9, 116.4], Seoul: [37.57, 126.98], Tokyo: [35.68, 139.69], Manila: [14.6, 120.98], Sydney: [-33.87, 151.21], Auckland: [-36.85, 174.76], 'the South Pole': [-90, 0] };
  const A = $('ca'), B = $('cb'), slug = s => s.toLowerCase().normalize('NFD').replace(/[^a-z]+/g, ''); for (const n in C) for (const s of [A, B]) s.add(new Option(n, n)); A.value = 'Frisco, Texas'; B.value = 'Tokyo';
  let raw = location.hash.slice(1); try { raw = decodeURIComponent(raw); } catch {}
  const hash = raw.split('-to-').map(slug), find = h => h && (Object.keys(C).find(n => slug(n) === h) || Object.keys(C).find(n => slug(n).includes(h))); if (hash.length === 2 && find(hash[0]) && find(hash[1])) { A.value = find(hash[0]); B.value = find(hash[1]); setTimeout(() => $('trip').closest('figure').scrollIntoView({ block: 'center' }), 500); }
  let last = [A.value, B.value];
  let ph = 0, k = 1, one = false; const q0 = new T.Quaternion(), q1 = new T.Quaternion(), a3 = V(0, 0), b3 = V(0, 0);
  const st = stage('trip', tall, w => front(w), (dt, now) => { k = calm ? 1 : Math.min(1, k + dt / 1.5); E.ball.quaternion.slerpQuaternions(q0, q1, ease(clamp(k * 1.6, 0, 1))); E.cut(mix(.96, 0, ease(clamp(k * 1.7 - .6, 0, 1)))); const on = E.c < .06; gr.m.visible = tr.visible = pa.visible = pb.visible = on;
      if (on && !calm) ph += dt / 6 * Math.PI; else if (on && one) { ph = Math.min(Math.PI, ph + dt / 6 * Math.PI); if (ph === Math.PI) one = false; } const f = (1 - Math.cos(ph)) / 2, p = a3.clone().lerp(b3, f); tr.position.set(p.x, p.y, .2); $('na').hidden = $('nb').hidden = !on; if (on) { put($('na'), st0(a3), st, 0); put($('nb'), st0(b3), st, 0); } });
  const st0 = p => V(p.x, p.y + YC).add(p.clone().setLength(.95));
  const E = earth(st), gr = groove(E.g, .3), pa = add(E.g, ballG, M.white), pb = add(E.g, ballG, M.white); pa.scale.setScalar(.12); pb.scale.setScalar(.12);
  const tr = new T.Group(); E.g.add(tr); { const box = (x, w, h, m) => { const s = add(tr, slab(w, h, .3, .05), m, x, .02 + h / 2 - .1); return s; }; box(-.31, .52, .24, M.blue); box(.27, .5, .2, M.red); const cab = add(tr, slab(.2, .36, .28, .04), M.red, .12, .1); const ch = add(tr, new T.CylinderGeometry(.05, .045, .18, 20), M.yellow, .42, .2); for (const x of [-.46, -.17, .12, .42]) { const w = add(tr, new T.CylinderGeometry(.075, .075, .06, 24), M.yellow, x, -.1, .16); w.rotation.x = Math.PI / 2; } const hd = add(tr, ballG, M.skin, -.31, .24); hd.scale.setScalar(.11); add(tr, ballG, M.hair, -.31, .29, -.03).scale.setScalar(.105); }
  const set = (first) => { if (A.value === B.value) { if (A.value !== last[0]) B.value = last[0]; else A.value = last[1]; if (A.value === B.value) B.value = A.value === 'Tokyo' ? 'London' : 'Tokyo'; } last = [A.value, B.value]; one = calm; const a = at(...C[A.value]), b = at(...C[B.value]), th = Math.acos(clamp(a.dot(b), -1, 1)), h = th / 2; let up = a.clone().add(b); if (up.length() < .02) up = V(0, 1, 0).cross(a); up.normalize(); const rt = b.clone().sub(a).normalize(); up.addScaledVector(rt, -up.dot(rt)).normalize(); const z = rt.clone().cross(up); q0.copy(E.ball.quaternion); q1.setFromRotationMatrix(new T.Matrix4().makeBasis(rt, up, z)).invert(); k = first ? .3 : 0; ph = 0;
    a3.set(-Math.sin(h) * R0, Math.cos(h) * R0, 0); b3.set(Math.sin(h) * R0, Math.cos(h) * R0, 0); gr.set(a3, b3); pa.position.copy(a3).setZ(.08); pb.position.copy(b3).setZ(.08); tr.scale.setScalar(clamp(Math.sin(h) * 2.2, .16, .92)); const near = Math.sin(h) < .2; $('na').textContent = near ? `${A.value} and ${B.value}` : A.value; $('nb').textContent = near ? '' : B.value;
    const chord = 2 * MI * Math.sin(h), dip = MI * (1 - Math.cos(h)), v = TOP * Math.sin(h), r = n => n < 100 ? (n < 10 ? n.toFixed(n < 1 ? 2 : 1) : say(n)) : round(n, 10);
    $('ct').innerHTML = `${A.value} to ${B.value}: <b>42</b> minutes.`; $('cd').textContent = `The tunnel is ${r(chord)} miles long and dips ${dip < 1 ? round(dip * 5280, 10) + ' feet' : r(dip) + ' miles'} down. Top speed: ${r(v)} mph.` + (chord < 60 ? ' You\'d be quicker in a car, and on this globe the tunnel is too short to see.' : ''); };
  A.onchange = B.onchange = () => set(); $('cr').onclick = () => { const n = Object.keys(C); do { A.value = n[Math.random() * n.length | 0]; B.value = n[Math.random() * n.length | 0]; } while (A.value === B.value); set(); };
  $('cc').onclick = () => copy($('cc'), 'copy my trip', `${A.value} to ${B.value} in 42 minutes, no engine: ${location.href.split('#')[0]}#${slug(A.value)}-to-${slug(B.value)}`);
  set(true); }
