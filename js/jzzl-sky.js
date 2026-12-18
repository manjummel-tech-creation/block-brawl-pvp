// ===== jzzl-sky: a more detailed sky that gets dark at times =====
// A slow day/night cycle (about 5 minutes for a full day, with a little clock at the top, and every match starts at a random time of day, usually daytime):
//   day -> sunset (orange glow low on the horizon, purple above) -> night (deep blue, ~1200 twinkling stars, a cratered moon with a glow,
//   dark grey-blue clouds, dimmer cooler light, the odd shooting star) -> sunrise.
// Daytime also gets more detail: a glowing sun with a halo that travels across the sky, and a high wispy cirrus layer above the blocky clouds.
// Night never goes pitch black (light never drops under ~42%), so fights stay playable. Only maps with a sky are touched (not caves / nether).
// The map's own sky colours are the "day" colours, so snow / canyon keep their look. Setting: CFG.skyCycle (default on).
if (CFG.skyCycle === undefined) CFG.skyCycle = true; DEF.skyCycle = true;
const SKC = { len: 300000, night: 0, clock: null, ph0: 0.12, t0: performance.now(), lights: [], base: new Map(), bg0: null, fog0: null, lastPh: -1, active: false, shoot: null, shootAt: 0 };
const skcC = h => new THREE.Color(h);
const SKC_COL = { dTop: skcC(0x5f93ff), dMid: skcC(0x9ec4ff), dLow: skcC(0xc4dcff), nTop: skcC(0x050a2c), nMid: skcC(0x0e1a45), nLow: skcC(0x1b2650), glow: skcC(0xff7a36), tw: skcC(0x5a3f90) };
const skcRadial = (size, stops) => { const c = cv(size), g = c.getContext('2d'), r = size / 2, gr = g.createRadialGradient(r, r, 0, r, r, r); for (const [o, col] of stops) gr.addColorStop(o, col); g.fillStyle = gr; g.fillRect(0, 0, size, size); const t = new THREE.CanvasTexture(c); return t; };
// ---- sun halo, moon + halo ----
const skcBasic = (map, size, blend, order) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, depthWrite: false, blending: blend || THREE.NormalBlending })); m.renderOrder = order; scene.add(m); return m; };
const sunHalo = skcBasic(skcRadial(128, [[0, 'rgba(255,240,190,0.9)'], [0.18, 'rgba(255,220,140,0.5)'], [0.5, 'rgba(255,190,100,0.12)'], [1, 'rgba(255,180,90,0)']]), 150, THREE.AdditiveBlending, -8);
const sunDisc = skcBasic(null, 34, THREE.NormalBlending, -7); sunDisc.material.color.setHex(0xfffbe0);
const moonTex = (() => {
  const c = cv(64), g = c.getContext('2d'); g.fillStyle = '#e4e9f2'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill();
  srand(91); g.fillStyle = 'rgba(150,160,185,0.55)';
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = rnd() * 20, r = 2 + rnd() * 5; g.beginPath(); g.arc(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, r, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(24, 24, 9, 0, 7); g.fill();
  return new THREE.CanvasTexture(c);
})();
const moonM = skcBasic(moonTex, 30, THREE.NormalBlending, -7);
const moonHalo = skcBasic(skcRadial(128, [[0, 'rgba(190,210,255,0.55)'], [0.3, 'rgba(150,175,255,0.2)'], [1, 'rgba(120,150,255,0)']]), 130, THREE.AdditiveBlending, -8);
// ---- stars ----
const skcStars = (() => {
  const N = 1200, P = [], C = []; srand(4242);
  for (let i = 0; i < N; i++) {
    const u = rnd(), v = rnd(), th = u * 6.2832, y = 0.03 + v * 0.97, r = Math.sqrt(1 - y * y), b = 0.55 + rnd() * 0.45, tint = rnd();
    P.push(Math.cos(th) * r * 300, y * 300, Math.sin(th) * r * 300);
    C.push(b * (tint < 0.2 ? 1 : 0.85), b * (tint < 0.2 ? 0.85 : 0.92), b * (tint > 0.75 ? 0.75 : 1));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  m.renderOrder = -9; m.frustumCulled = false; scene.add(m); return m;
})();
// ---- shooting star (rare, at night) ----
const skcShoot = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, fog: false, depthWrite: false })); l.renderOrder = -8; l.frustumCulled = false; scene.add(l); return l; })();
// ---- high wispy cirrus layer ----
const cirrusTex = (() => {
  const c = cv(256), g = c.getContext('2d'); srand(313); g.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { const x = rnd() * 256, y = rnd() * 256, w = 30 + rnd() * 90; g.fillStyle = 'rgba(255,255,255,' + (0.1 + rnd() * 0.22) + ')'; g.fillRect(x, y, w, 1 + ((rnd() * 2) | 0)); g.fillRect(x + w * 0.2, y + 2, w * 0.6, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
})();
const cirrus = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshBasicMaterial({ map: cirrusTex, transparent: true, opacity: 0.55, depthWrite: false, fog: false, side: THREE.DoubleSide }));
cirrus.rotation.x = -Math.PI / 2; cirrus.renderOrder = -7; scene.add(cirrus);
// ---- dome vertex data ----
const skcP = skyGeo.attributes.position, skcN = skcP.count, skcDir = new Float32Array(skcN * 3);
for (let i = 0; i < skcN; i++) { const x = skcP.getX(i), y = skcP.getY(i), z = skcP.getZ(i), l = Math.hypot(x, y, z) || 1; skcDir[i * 3] = x / l; skcDir[i * 3 + 1] = y / l; skcDir[i * 3 + 2] = z / l; }
const skcTmp = new THREE.Color();
function skcCaptureLights() {
  SKC.lights = []; scene.traverse(o => { if (o.isHemisphereLight || o.isDirectionalLight) SKC.lights.push(o); });
  SKC.base.clear(); for (const l of SKC.lights) SKC.base.set(l, { i: l.intensity, c: l.color.clone(), g: l.groundColor ? l.groundColor.clone() : null });
  SKC.bg0 = scene.background.clone(); SKC.fog0 = scene.fog.color.clone();
}
skcCaptureLights();
const skcSmooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function skcRestore() {
  if (!SKC.active) return; SKC.active = false;
  for (const l of SKC.lights) { const b = SKC.base.get(l); if (b) { l.intensity = b.i; l.color.copy(b.c); if (b.g) l.groundColor.copy(b.g); } }
  if (SKC.bg0) scene.background.copy(SKC.bg0); if (SKC.fog0) scene.fog.color.copy(SKC.fog0);
  skcStars.material.opacity = 0; moonM.visible = moonHalo.visible = sunHalo.visible = sunDisc.visible = cirrus.visible = skcShoot.visible = false;
  skcRecolor(0, 1, 0, 1, 0);
}
function skcRecolor(elev, L, tw, hx, hz) {
  const col = skyGeo.attributes.color, hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
  const { dTop, dMid, dLow, nTop, nMid, nLow, glow, tw: twc } = SKC_COL;
  const top = skcTmp.clone().copy(nTop).lerp(dTop, L), mid = new THREE.Color().copy(nMid).lerp(dMid, L), low = new THREE.Color().copy(nLow).lerp(dLow, L);
  top.lerp(twc, tw * 0.35); mid.lerp(twc, tw * 0.15);
  const c = new THREE.Color();
  for (let i = 0; i < skcN; i++) {
    const h = skcDir[i * 3 + 1];
    if (h > 0.15) c.copy(mid).lerp(top, Math.min(1, (h - 0.15) / 0.6)); else c.copy(low).lerp(mid, clamp((h + 0.1) / 0.25, 0, 1));
    if (tw > 0.01) {
      const hr = Math.hypot(skcDir[i * 3], skcDir[i * 3 + 2]) || 1, dot = (skcDir[i * 3] * hx + skcDir[i * 3 + 2] * hz) / hr;
      const w = tw * (0.25 + 0.75 * Math.pow(Math.max(0, dot), 3)) * (1 - clamp((h - 0.02) / 0.55, 0, 1));
      c.lerp(glow, clamp(w, 0, 0.92));
    }
    col.setXYZ(i, c.r, c.g, c.b);
  }
  col.needsUpdate = true;
}
const _updateCameraSK = updateCamera;
updateCamera = function (alpha, dt) {
  _updateCameraSK(alpha, dt);
  if (!CFG.skyCycle || !skyDome.visible) { skcRestore(); SKC.night = 0; if (SKC.clock) SKC.clock.style.display = 'none'; return; }
  if (!SKC.active) { SKC.active = true; SKC.lastPh = -1; }
  const now = performance.now(), ph = (SKC.ph0 + (now - SKC.t0) / SKC.len) % 1, a = ph * 6.2832;
  const elev = Math.sin(a), L = skcSmooth(-0.16, 0.26, elev), tw = Math.exp(-Math.pow(elev / 0.2, 2)), night = 1 - L;
  SKC.night = night;
  if (!SKC.clock) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);padding:3px 10px;border-radius:12px;background:rgba(0,0,0,.4);color:#fff;font:600 13px system-ui,sans-serif;pointer-events:none;z-index:5'; document.body.appendChild(d); SKC.clock = d; }
  { const hr = (6 + ph * 24) % 24, hh = Math.floor(hr), mm = Math.floor((hr - hh) * 60); SKC.clock.textContent = (elev > 0.05 ? '\u2600 ' : elev < -0.05 ? '\u263E ' : '\u25D2 ') + (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm; SKC.clock.style.display = state === 'play' ? 'block' : 'none'; }
  let sx = Math.cos(a), sy = elev, sz = 0.3; const sl = Math.hypot(sx, sy, sz); sx /= sl; sy /= sl; sz /= sl;
  if (Math.abs(ph - SKC.lastPh) > 0.0005 || SKC.lastPh < 0) { SKC.lastPh = ph; skcRecolor(elev, L, tw, sx, sz); }
  const cp = camera.position, R = 250;
  sun.visible = false;                                                                            // (the old fixed sun is replaced by the travelling one)
  const sunUp = sy > -0.12;
  sunDisc.visible = sunHalo.visible = sunUp;
  if (sunUp) { for (const o of [sunDisc, sunHalo]) { o.position.set(cp.x + sx * R, cp.y + sy * R, cp.z + sz * R); o.lookAt(cp); } sunHalo.material.opacity = clamp(0.35 + tw * 0.65, 0, 1); sunDisc.material.color.setHex(0xfffbe0).lerp(SKC_COL.glow, tw * 0.6); }
  const moonUp = -sy > -0.12;
  moonM.visible = moonHalo.visible = moonUp;
  if (moonUp) { for (const o of [moonM, moonHalo]) { o.position.set(cp.x - sx * R, cp.y - sy * R, cp.z - sz * R); o.lookAt(cp); } moonM.material.opacity = moonHalo.material.opacity = clamp(night * 1.4, 0, 1); moonM.material.transparent = true; }
  // stars
  skcStars.position.copy(cp); skcStars.rotation.z = a * 0.6; skcStars.rotation.y = 0.5;
  skcStars.material.opacity = clamp((night - 0.25) / 0.6, 0, 1) * (0.82 + 0.18 * Math.sin(now / 420));
  // shooting star: rare, night only
  if (night > 0.7 && !SKC.shoot && now > SKC.shootAt) { SKC.shootAt = now + 25000 + Math.random() * 50000; if (Math.random() < 0.7) { const th = Math.random() * 6.28, y = 0.35 + Math.random() * 0.4, r = Math.sqrt(1 - y * y); SKC.shoot = { t: 0, x: Math.cos(th) * r, y, z: Math.sin(th) * r, dx: (Math.random() - 0.5), dz: (Math.random() - 0.5) }; } }
  if (SKC.shoot) {
    const S = SKC.shoot; S.t += dt; const f = S.t / 0.7;
    if (f >= 1) { SKC.shoot = null; skcShoot.visible = false; }
    else {
      const p = skcShoot.geometry.attributes.position, k = 280, hx = S.x * k + S.dx * f * 90, hy = S.y * k - f * 50, hz = S.z * k + S.dz * f * 90;
      p.setXYZ(0, hx, hy, hz); p.setXYZ(1, hx - S.dx * 28, hy + 16, hz - S.dz * 28); p.needsUpdate = true;
      skcShoot.position.copy(cp); skcShoot.visible = true; skcShoot.material.opacity = Math.sin(f * 3.14) * 0.9;
    }
  } else skcShoot.visible = false;
  // clouds
  const ct = new THREE.Color(0xffffff).lerp(new THREE.Color(0x2a3252), night * 0.85).lerp(new THREE.Color(0xffb890), tw * 0.55);
  cloudLayer.material.color.copy(ct); cloudLayer2.material.color.copy(ct);
  cirrus.visible = true; cirrus.material.color.copy(ct); cirrus.material.opacity = 0.5 * (0.35 + 0.65 * L) + 0.1 * tw;
  cirrus.position.set(cp.x, Math.max(WY + 22, 62) + 30, cp.z); cirrusTex.offset.set((now / 1000 * 0.0025 + cp.x / 900) % 1, (now / 1000 * 0.0012 + cp.z / 900) % 1);
  // sky-coloured fog + background, light colour and strength
  const dk = new THREE.Color().copy(SKC_COL.nLow).lerp(SKC_COL.dLow, L);
  scene.fog.color.copy(SKC.fog0).multiplyScalar(0.28 + 0.72 * L).lerp(dk.clone().multiplyScalar(0.6 + 0.4 * L), night * 0.55).lerp(SKC_COL.glow, tw * 0.3);
  scene.background.copy(SKC.bg0).multiplyScalar(0.22 + 0.78 * L).lerp(SKC_COL.nMid, night * 0.4);
  const k = 0.42 + 0.58 * L;
  for (const l of SKC.lights) {
    const b = SKC.base.get(l); if (!b) continue;
    l.intensity = b.i * k;
    if (l.isHemisphereLight) { l.color.copy(b.c).lerp(skcTmp.set(0x7f93d6), night * 0.7); if (b.g) l.groundColor.copy(b.g).multiplyScalar(0.5 + 0.5 * L); }
    else l.color.copy(b.c).lerp(skcTmp.set(0x9fb2ff), night * 0.75).lerp(SKC_COL.glow, tw * 0.5);
  }
};
const _startGameSK = startGame;
startGame = function (...args) {
  const r = _startGameSK(...args);
  const x = Math.random(); SKC.t0 = performance.now(); SKC.ph0 = x < 0.6 ? 0.05 + Math.random() * 0.3 : x < 0.75 ? 0.4 + Math.random() * 0.15 : 0.55 + Math.random() * 0.35;   // mostly day, sometimes dusk / night
  SKC.active = false; skcCaptureLights(); SKC.lastPh = -1;
  return r;
};
G.startGame = startGame;
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'groundFight' || x[0] === 'botPunish')) || MENU[2];
  let i = sec.rows.findIndex(x => x[0] === 'groundFight'); if (i < 0) i = sec.rows.findIndex(x => x[0] === 'botPunish');
  sec.rows.splice(i + 1, 0, ['skyCycle', 'Day / night cycle (sunset, stars, moon, darker nights)', 'tg']);
})();
buildMenu();
