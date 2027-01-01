// ================= BOT SKINS · CAPES · AURAS =================
// Every bot gets its own look, the same every game (picked from its name):
//  - skin tone, hair style (short / long / buzz / mohawk / bald / cap / beanie), eyes, maybe shades / a beard / a mask
//  - an outfit in its own colour: hoodie, striped tee, camo, plaid, jacket or tracksuit, with a front design
//  - pants and shoes, and a cape (visible over armour, flows back when it runs, hidden while gliding)
//  - an AURA: a soft glow + rising sparks. The colour shows how good the bot is:
//      white = beginner, green = decent, blue = good, purple = very good, red/gold = elite. It flares on a combo.
// Your own character is not changed. Settings -> "Bot skins & capes" / "Bot auras".
if (CFG.botSkins === undefined) CFG.botSkins = true; DEF.botSkins = true;
if (CFG.botAura === undefined) CFG.botAura = true; DEF.botAura = true;

function lkRand(seed) { let s = 2166136261; for (const ch of String(seed)) { s ^= ch.charCodeAt(0); s = Math.imul(s, 16777619); } return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
const lkPick = (r, a) => a[(r() * a.length) | 0];
function lkShade(hex, k) { const c = new THREE.Color(hex); if (k > 1) c.lerp(new THREE.Color(0xffffff), k - 1); else c.multiplyScalar(k); return '#' + c.getHexString(); }
const LK_TONES = ['#f2cfb0', '#e6b893', '#c69c7b', '#a8764f', '#8a5a3c', '#5e3a26'];
const LK_HAIR = ['#1a1008', '#3b2414', '#6b4423', '#a8743c', '#e0c070', '#d8d8d8', '#b02a1a', '#2a2a6a', '#e070b0'];
const LK_EYES = ['#3a2a1a', '#2a5aff', '#2a9a4a', '#6a4a2a', '#8a8a8a', '#b02adf'];
const LK_PANTS = ['#2b3a8f', '#1c1c22', '#6b5a3a', '#4a4a52', '#3a4a2a', '#2a2a40'];
const LK_SHOES = ['#3a3a3a', '#eeeeee', '#7a4a2a', '#1a1a1a', '#b02a2a'];
const LK_CAPE = ['#b0202a', '#2040b0', '#20803a', '#6a20a0', '#101018', '#d08a10', '#e0e0e0', '#108080'];

function lkCanvas(w, h, fn) { const c = cv(w, h); const g = c.getContext('2d'); fn(g, (x, y, col, ww, hh) => { g.fillStyle = col; g.fillRect(x, y, ww || 1, hh || 1); }); return canvasTex(c); }
function lkHead(L) {
  const base = (px) => { px(0, 0, L.tone, 8, 8); };
  const hairTop = (px) => { if (L.hair === 'bald') return; if (L.hair === 'mohawk') { px(3, 0, L.hairCol, 2, 8); return; } px(0, 0, L.hairCol, 8, 8); };
  const capCol = L.hatCol;
  const front = lkCanvas(8, 8, (g, px) => {
    base(px);
    if (L.hair === 'cap') { px(0, 0, capCol, 8, 2); px(0, 2, lkShade(capCol, 0.7), 8, 1); }
    else if (L.hair === 'beanie') { px(0, 0, capCol, 8, 2); px(0, 2, lkShade(capCol, 1.3), 8, 1); }
    else if (L.hair === 'long' || L.hair === 'short') { px(0, 0, L.hairCol, 8, 2); px(0, 2, L.hairCol, 1, L.hair === 'long' ? 4 : 1); px(7, 2, L.hairCol, 1, L.hair === 'long' ? 4 : 1); }
    else if (L.hair === 'buzz') px(0, 0, L.hairCol, 8, 1);
    else if (L.hair === 'mohawk') px(3, 0, L.hairCol, 2, 1);
    if (L.shades) { px(1, 3, '#111111', 6, 2); px(1, 3, '#3a3a5a', 1, 1); px(5, 3, '#3a3a5a', 1, 1); }
    else { px(1, 4, '#ffffff', 2, 1); px(5, 4, '#ffffff', 2, 1); px(2, 4, L.eye); px(5, 4, L.eye); px(1, 3, lkShade(L.hairCol, 0.9), 2, 1); px(5, 3, lkShade(L.hairCol, 0.9), 2, 1); }
    px(3, 5, lkShade(L.tone, 0.85), 2, 1);
    if (L.mask) { px(0, 5, L.maskCol, 8, 3); px(0, 5, lkShade(L.maskCol, 1.25), 8, 1); }
    else if (L.beard) { px(1, 6, L.hairCol, 6, 2); px(2, 5, L.hairCol, 1, 1); px(5, 5, L.hairCol, 1, 1); px(3, 6, '#5a2a1a', 2, 1); }
    else px(2, 6, '#6a3a2a', 4, 1);
  });
  const side = lkCanvas(8, 8, (g, px) => {
    base(px);
    if (L.hair === 'cap' || L.hair === 'beanie') px(0, 0, capCol, 8, 3);
    else if (L.hair === 'long') { px(0, 0, L.hairCol, 8, 3); px(0, 3, L.hairCol, 5, 5); }
    else if (L.hair === 'short') { px(0, 0, L.hairCol, 8, 3); px(0, 3, L.hairCol, 3, 1); }
    else if (L.hair === 'buzz') px(0, 0, L.hairCol, 8, 2);
    if (L.mask) px(0, 5, L.maskCol, 5, 3);
    if (L.beard && !L.mask) px(0, 5, L.hairCol, 3, 3);
  });
  const back = lkCanvas(8, 8, (g, px) => {
    base(px);
    if (L.hair === 'cap' || L.hair === 'beanie') px(0, 0, capCol, 8, 3);
    else if (L.hair === 'long') px(0, 0, L.hairCol, 8, 8);
    else if (L.hair === 'short') px(0, 0, L.hairCol, 8, 5);
    else if (L.hair === 'buzz') px(0, 0, L.hairCol, 8, 3);
    else if (L.hair === 'mohawk') px(3, 0, L.hairCol, 2, 6);
    if (L.mask) px(0, 6, L.maskCol, 8, 1);
  });
  const top = lkCanvas(8, 8, (g, px) => { base(px); if (L.hair === 'cap' || L.hair === 'beanie') { px(0, 0, capCol, 8, 8); if (L.hair === 'cap') px(0, 6, lkShade(capCol, 0.7), 8, 2); } else hairTop(px); });
  const bottom = lkCanvas(8, 8, (g, px) => base(px));
  return [side, side, top, bottom, front, back].map(t => new THREE.MeshLambertMaterial({ map: t }));
}
function lkCloth(L) {          // the pattern for the shirt / sleeves (all faces)
  const c = L.shirt, dk = lkShade(c, 0.72), lt = lkShade(c, 1.25), r = lkRand(L.seed + 'cl');
  return lkCanvas(8, 12, (g, px) => {
    px(0, 0, c, 8, 12);
    if (L.outfit === 'stripes') for (let y = 1; y < 12; y += 3) px(0, y, L.accent, 8, 1);
    else if (L.outfit === 'camo') for (let i = 0; i < 14; i++) px((r() * 7) | 0, (r() * 11) | 0, r() < 0.5 ? dk : L.accent, 2, 2);
    else if (L.outfit === 'plaid') { for (let x = 1; x < 8; x += 3) px(x, 0, dk, 1, 12); for (let y = 1; y < 12; y += 3) px(0, y, dk, 8, 1); }
    else if (L.outfit === 'hoodie') { px(0, 10, dk, 8, 2); }
    else if (L.outfit === 'tracksuit') { px(0, 0, L.accent, 1, 12); px(7, 0, L.accent, 1, 12); }
    else if (L.outfit === 'jacket') { px(0, 11, dk, 8, 1); px(0, 0, lt, 8, 1); }
  });
}
function lkFront(L) {          // the front of the torso gets a design
  const c = L.shirt, dk = lkShade(c, 0.72), lt = lkShade(c, 1.3), r = lkRand(L.seed + 'cl');
  return lkCanvas(8, 12, (g, px) => {
    px(0, 0, c, 8, 12);
    if (L.outfit === 'stripes') for (let y = 1; y < 12; y += 3) px(0, y, L.accent, 8, 1);
    if (L.outfit === 'camo') for (let i = 0; i < 14; i++) px((r() * 7) | 0, (r() * 11) | 0, r() < 0.5 ? dk : L.accent, 2, 2);
    if (L.outfit === 'plaid') { for (let x = 1; x < 8; x += 3) px(x, 0, dk, 1, 12); for (let y = 1; y < 12; y += 3) px(0, y, dk, 8, 1); }
    if (L.outfit === 'hoodie') { px(0, 10, dk, 8, 2); px(2, 6, dk, 4, 3); px(2, 0, '#e8e8e8', 1, 4); px(5, 0, '#e8e8e8', 1, 4); px(1, 0, dk, 6, 1); }
    else if (L.outfit === 'jacket') { px(3, 0, L.accent, 2, 12); px(4, 0, '#c8c8c8', 1, 12); px(1, 6, dk, 1, 2); px(6, 6, dk, 1, 2); }
    else if (L.outfit === 'tracksuit') { px(0, 0, L.accent, 1, 12); px(7, 0, L.accent, 1, 12); px(4, 0, '#d0d0d0', 1, 12); px(1, 2, lt, 2, 2); }
    else {                                                    // a little emblem: star, bolt, diamond or ring
      const em = L.emblem;
      if (em === 'star') { px(3, 2, L.accent, 2, 1); px(2, 3, L.accent, 4, 1); px(3, 4, L.accent, 2, 1); px(2, 5, L.accent, 1, 1); px(5, 5, L.accent, 1, 1); }
      else if (em === 'bolt') { px(4, 1, L.accent, 2, 1); px(3, 2, L.accent, 2, 1); px(2, 3, L.accent, 4, 1); px(3, 4, L.accent, 2, 1); px(2, 5, L.accent, 2, 1); }
      else if (em === 'diamond') { px(3, 2, L.accent, 2, 1); px(2, 3, L.accent, 4, 2); px(3, 5, L.accent, 2, 1); }
      else { px(2, 2, L.accent, 4, 1); px(2, 5, L.accent, 4, 1); px(2, 3, L.accent, 1, 2); px(5, 3, L.accent, 1, 2); }
    }
  });
}
function lkCapeTex(L) {
  const c = L.cape, dk = lkShade(c, 0.65), lt = lkShade(c, 1.35);
  return lkCanvas(10, 16, (g, px) => {
    px(0, 0, c, 10, 16); px(0, 0, dk, 10, 1); px(0, 15, dk, 10, 1); px(0, 0, dk, 1, 16); px(9, 0, dk, 1, 16);
    if (L.capeDesign === 0) { px(3, 5, lt, 4, 4); px(4, 4, lt, 2, 6); px(2, 6, lt, 6, 2); }                     // cross / plus
    else if (L.capeDesign === 1) { for (let y = 3; y < 14; y += 3) px(1, y, lt, 8, 1); }                       // bands
    else if (L.capeDesign === 2) { for (let i = 0; i < 6; i++) px(2 + i, 3 + i, lt, 1, 1), px(7 - i, 3 + i, lt, 1, 1); }  // X
    else { px(1, 10, '#ff8a2a', 8, 5); px(2, 8, '#ffd23a', 2, 2); px(5, 7, '#ffd23a', 2, 3); px(1, 12, '#ff4a1a', 8, 3); }  // flames
  });
}
function botLook(e) {
  const r = lkRand(e.name || e.id);
  const L = { seed: e.name || e.id };
  L.tone = lkPick(r, LK_TONES); L.hairCol = lkPick(r, LK_HAIR); L.eye = lkPick(r, LK_EYES);
  L.hair = lkPick(r, ['short', 'short', 'long', 'buzz', 'mohawk', 'bald', 'cap', 'beanie']);
  L.hatCol = lkPick(r, LK_CAPE); L.shades = r() < 0.2; L.mask = !L.shades && r() < 0.12; L.maskCol = lkPick(r, ['#1a1a1a', '#b02a1a', '#2a4ab0', '#2a2a2a']);
  L.beard = !L.mask && r() < 0.2;
  L.shirt = '#' + new THREE.Color(e.color || 0x3a8a3a).getHexString();        // keep the bot's own colour (team colours stay readable)
  L.accent = lkPick(r, ['#ffffff', '#ffd23a', '#1a1a1a', '#ff4a4a', '#4ad8ff', '#8aff6a']);
  L.outfit = lkPick(r, ['hoodie', 'stripes', 'camo', 'plaid', 'jacket', 'tracksuit', 'tee', 'tee']);
  L.emblem = lkPick(r, ['star', 'bolt', 'diamond', 'ring']);
  L.pants = lkPick(r, LK_PANTS); L.shoes = lkPick(r, LK_SHOES);
  L.cape = lkPick(r, LK_CAPE); L.capeDesign = (r() * 4) | 0;
  return L;
}
const _makeModelLooks = makeModel;
makeModel = function (e) {
  _makeModelLooks(e);
  if (e.isPlayer || !CFG.botSkins || !e.parts) return;
  const L = e._look = botLook(e), pr = e.parts, [skin, shirt, pants, shoe] = e.mats;
  try {
    if (skin) { skin.color.set(L.tone); skin.needsUpdate = true; }
    if (pants) { pants.color.set(L.pants); }
    if (shoe) { shoe.color.set(L.shoes); }
    const hm = pr.head.children.find(c => c.isMesh && Array.isArray(c.material));
    if (hm) { hm.material = lkHead(L); e.mats.push(...hm.material); }
    if (shirt) { shirt.map = lkCloth(L); shirt.color.set(0xffffff); shirt.needsUpdate = true; }
    const torso = pr.body.children.find(c => c.isMesh && c.material === shirt && c.geometry.parameters && Math.abs(c.geometry.parameters.height - 12 * PX) < 1e-4);
    if (torso) { const fm = new THREE.MeshLambertMaterial({ map: lkFront(L) }); e.mats.push(fm); torso.material = [shirt, shirt, shirt, shirt, fm, shirt]; }
    // cape
    const cm = new THREE.MeshLambertMaterial({ map: lkCapeTex(L), side: THREE.DoubleSide }); e.mats.push(cm);
    const pivot = new THREE.Group(); pivot.position.set(0, 24 * PX, -2.8 * PX);
    const cape = new THREE.Mesh(new THREE.PlaneGeometry(10 * PX, 16 * PX), cm); cape.position.y = -8 * PX; cape.rotation.y = Math.PI;
    pivot.add(cape); pr.body.add(pivot); pr.cape = pivot;
  } catch (err) { /* never let a look break a bot */ }
};

// ---------- auras ----------
const AURA_GLOW_TEX = (() => { const c = cv(64); const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })();
const AURA_TIERS_BOT = [[0, '#dff4ff', '#ffffff', 1], [0.45, '#5dff8a', '#c8ffd8', 1], [0.65, '#4aa8ff', '#c8e4ff', 1], [0.8, '#b04aff', '#e8c8ff', 2], [0.92, '#ff3a1a', '#ffd23a', 2]];
function botAuraTier(m) { const sk = m.skill === undefined ? lkRand(m.name || m.id)() : m.skill; let t = AURA_TIERS_BOT[0]; for (const x of AURA_TIERS_BOT) if (sk >= x[0]) t = x; return t; }
function ensureAura(m) {
  if (m._aura || !m.parts) return m._aura;
  const T = botAuraTier(m);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: AURA_GLOW_TEX, color: T[1], transparent: true, depthWrite: false, opacity: 0.4 }));
  s.position.y = 0.95; s.scale.set(1.9, 2.5, 1); s.renderOrder = 3; m.parts.root.add(s);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.62, 28), new THREE.MeshBasicMaterial({ color: T[1], transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; ring.renderOrder = 3; m.parts.root.add(ring);
  m._aura = { s, ring, T };
  return m._aura;
}
const _updateModelsLooks = updateModels;
updateModels = function (alpha) {
  _updateModelsLooks(alpha);
  const now = performance.now();
  for (const m of mobs) {
    if (m.isPlayer || !m.parts) continue;
    const pr = m.parts;
    if (pr.cape) {                                                    // cape flows back with speed
      const sp = Math.hypot(m.vx, m.vz);
      pr.cape.visible = !m.gliding && !m.dead;
      const want = 0.08 + Math.min(0.9, sp * 3.2) + (m.vy < -0.2 ? 0.3 : 0) + Math.sin(now / 260 + m.id) * 0.04;
      pr.cape.rotation.x = lerp(pr.cape.rotation.x, want, 0.15);
    }
    if (!CFG.botAura) { if (m._aura) m._aura.s.visible = m._aura.ring.visible = false; continue; }
    const A = ensureAura(m); if (!A) continue;
    const hidden = m.dead || (typeof UNSEEN !== 'undefined' && UNSEEN.has(m)) || m.invisible;
    A.s.visible = A.ring.visible = !hidden;
    if (!hidden) {
      const flare = (m.combo || 0) >= 3 ? 1.5 : 1, pulse = Math.sin(now / 300 + m.id);
      A.s.material.opacity = Math.min(0.85, (0.38 + 0.1 * pulse) * flare); const k = flare > 1 ? 1.25 : 1; A.s.scale.set(1.9 * k, 2.5 * k, 1);
      A.ring.material.opacity = Math.min(0.95, (0.6 + 0.2 * pulse) * flare); A.ring.rotation.z = now / 900; const rk = (1 + 0.06 * pulse) * k; A.ring.scale.set(rk, rk, rk);
      A.ring.visible = !hidden && m.onGround;
    }
  }
};
const _gameTickAura = gameTick;
gameTick = function (...a) {
  const t0 = tick, r = _gameTickAura(...a);
  if (!CFG.botAura || tick === t0 || !game || !player || tick % 3) return r;
  for (const m of mobs) {
    if (m.isPlayer || m.dead || !m.parts || !m.parts.root.visible || (typeof UNSEEN !== 'undefined' && UNSEEN.has(m))) continue;
    if (Math.hypot(m.x - player.x, m.z - player.z) > 40) continue;
    const T = botAuraTier(m), n = T[3] + 1 + ((m.combo || 0) >= 3 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, rr = 0.35 + Math.random() * 0.15;
      spawnP(m.x + Math.cos(a) * rr, m.y + Math.random() * 1.6, m.z + Math.sin(a) * rr, 0, 0.8 + Math.random() * 0.6, 0, Math.random() < 0.6 ? T[1] : T[2], 0.6, 0.075, -1);
    }
  }
  return r;
};
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'botPots')) || MENU[2];
  const i = sec.rows.findIndex(x => x[0] === 'botPots');
  sec.rows.splice(i + 1, 0, ['botBrain', 'Smarter bot fighting (spacing, whiff punish, lunge dodges)', 'tg'], ['botSkins', 'Bot skins & capes (next match)', 'tg'], ['botAura', 'Bot auras (glow colour = how good the bot is)', 'tg']);
})();
buildMenu();
