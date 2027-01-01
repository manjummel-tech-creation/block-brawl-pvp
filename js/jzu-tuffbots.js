// ================= TUFF BOT SKINS · SHIELD OR TOTEM IN THE OFFHAND · SHIELD THAT FACES YOU · NO WEB BOUNCE =================
// 1) Cobwebs stick again (the "bounce off webs" setting is off by default).
// 2) Bots wear tuff skins instead of a plain Steve/Alex: Shadow (all black), King (crown + royal cape), Reaper, Demon Lord, Samurai, Knight,
//    Pharaoh, Cyber Ninja, Vampire, Assassin. Each bot in a match gets a different one. Settings -> "Bot skins & capes".
// 3) A bot's offhand holds a SHIELD or a TOTEM (never both), and everyone can see which: the shield on its arm, or the totem in its hand.
//    Bots pick one when they spawn, and swap during a fight: low HP -> totem, healthy and under pressure -> shield (with a short delay;
//    a swap shows a little flash and swings the arm). A bot whose last totem popped puts up its shield instead.
//    A bot that DIES holding its shield loses it: its next life it has to use a totem instead.
// 4) A bot with its shield up turns to face you and holds it out in front of its body, so you can see it pointed at you.
CFG.webBounce = false; DEF.webBounce = false;

// ---------- 2) tuff skins ----------
const TUFF = [
  { n: 'Shadow', tone: '#2a2a30', hair: 'beanie', hatCol: '#0b0b0e', mask: true, maskCol: '#0b0b0e', eye: '#ff2a2a', shirt: '#0b0b0e', outfit: 'jacket', accent: '#3a0a0a', pants: '#0b0b0e', shoes: '#0b0b0e', cape: '#0b0b0e', capeDesign: 2 },
  { n: 'King', tone: '#e6b893', hair: 'short', hairCol: '#d8d8d8', beard: true, eye: '#2a5aff', acc: 'crown', shirt: '#6a1a9a', outfit: 'jacket', accent: '#ffd23a', pants: '#4a1272', shoes: '#ffd23a', cape: '#b0202a', capeDesign: 0 },
  { n: 'Reaper', tone: '#e8e8e8', hair: 'beanie', hatCol: '#101014', eye: '#ff2a2a', shirt: '#0d0d12', outfit: 'tee', accent: '#e8e8e8', emblem: 'diamond', pants: '#0d0d12', shoes: '#0d0d12', cape: '#16161c', capeDesign: 1 },
  { n: 'Demon Lord', tone: '#a01e1e', hair: 'mohawk', hairCol: '#1a1008', eye: '#ffd23a', acc: 'horns', shirt: '#1a0a0a', outfit: 'jacket', accent: '#ff3a1a', pants: '#240808', shoes: '#1a0a0a', cape: '#3a0a0a', capeDesign: 3 },
  { n: 'Samurai', tone: '#e6b893', hair: 'cap', hatCol: '#b0202a', hairCol: '#1a1008', eye: '#2a1a0a', shirt: '#1a1a22', outfit: 'jacket', accent: '#b0202a', pants: '#101018', shoes: '#101018', cape: '#b0202a', capeDesign: 2 },
  { n: 'Knight', tone: '#c69c7b', hair: 'short', hairCol: '#3b2414', eye: '#2a5aff', shirt: '#8a8a95', outfit: 'jacket', accent: '#ffffff', pants: '#4a4a52', shoes: '#3a3a3a', cape: '#2040b0', capeDesign: 0 },
  { n: 'Pharaoh', tone: '#a8764f', hair: 'bald', eye: '#1a1a1a', shades: false, acc: 'nemes', shirt: '#f0e0b0', outfit: 'stripes', accent: '#2a4ab0', pants: '#f0e0b0', shoes: '#d08a10', cape: '#108080', capeDesign: 1 },
  { n: 'Cyber Ninja', tone: '#8a5a3c', hair: 'mohawk', hairCol: '#4ad8ff', shades: true, acc: 'spikes', shirt: '#101820', outfit: 'tracksuit', accent: '#4ad8ff', pants: '#101820', shoes: '#4ad8ff', cape: '#101820', capeDesign: 2 },
  { n: 'Vampire', tone: '#e8e0e8', hair: 'short', hairCol: '#0a0a0a', eye: '#ff2a2a', shirt: '#14141a', outfit: 'jacket', accent: '#b0202a', pants: '#14141a', shoes: '#0a0a0a', cape: '#7a0a1a', capeDesign: 1 },
  { n: 'Assassin', tone: '#c69c7b', hair: 'beanie', hatCol: '#1c3a22', mask: true, maskCol: '#1a1a1a', eye: '#8aff6a', shirt: '#15281a', outfit: 'hoodie', accent: '#8aff6a', pants: '#10180f', shoes: '#0f1a0f', cape: '#1c3a22', capeDesign: 0 },
];
let TUFF_OFF = 0;
const _startGameTuff = startGame;
startGame = function (...a) { TUFF_OFF = (Math.random() * TUFF.length) | 0; return _startGameTuff(...a); };
G.startGame = startGame;
botLook = function (e) {
  const T = TUFF[((e.id | 0) + TUFF_OFF) % TUFF.length], r = lkRand(e.name || e.id);
  const L = Object.assign({ seed: e.name || e.id, hairCol: '#0a0a0a', hatCol: '#101014', eye: '#2a1a0a', hair: 'short', shades: false, mask: false, maskCol: '#1a1a1a', beard: false, emblem: 'star', acc: null }, T);
  L.shirt = (typeof CFG !== 'undefined' && CFG.mode === 'teams' && e.color !== undefined) ? '#' + new THREE.Color(e.color).getHexString() : T.shirt;   // team colours stay readable in team fights
  L.look = T.n; e._tuff = T.n;
  void r; return L;
};
const _makeModelTuff = makeModel;
makeModel = function (e) {
  _makeModelTuff(e);
  const L = e._look; if (e.isPlayer || !CFG.botSkins || !e.parts || !L || !L.acc) return;
  const head = e.parts.head, M = c => { const m = new THREE.MeshLambertMaterial({ color: c }); e.mats.push(m); return m; };
  const add = (w, h, d, mat, x, y, z, rz) => { const m = bx(w, h, d, mat); m.position.set(x * PX, y * PX, z * PX); if (rz) m.rotation.z = rz; head.add(m); return m; };
  try {
    if (L.acc === 'crown') {
      const g = M(0xf0c020); add(9.4, 2, 9.4, g, 0, 9.6, 0);
      for (const [x, z] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6], [0, 0]]) add(1.6, 2.8, 1.6, g, x, 11.8, z);
      add(1.4, 1.4, 0.5, M(0xd01030), 0, 9.6, 4.8);
    } else if (L.acc === 'horns') {
      const g = M(0x1a1a1a); for (const s of [-1, 1]) { add(1.8, 3.4, 1.8, g, s * 3.4, 10, 0, -s * 0.3); add(1.1, 2.2, 1.1, g, s * 4.5, 12.4, 0, -s * 0.55); }
    } else if (L.acc === 'nemes') {
      const gold = M(0xe0b020), blue = M(0x2a4ab0);
      add(9.6, 2, 9.6, gold, 0, 9.2, 0); add(9.8, 1, 9.8, blue, 0, 8.2, 0);
      for (const s of [-1, 1]) { add(2.2, 9, 5, blue, s * 5.2, 3.5, 0); add(2.3, 1, 5.1, gold, s * 5.2, 5.5, 0); add(2.3, 1, 5.1, gold, s * 5.2, 2, 0); }
    } else if (L.acc === 'spikes') {
      const g = M(0x4ad8ff); for (const x of [-2.5, 0, 2.5]) add(1, 3 + (x === 0 ? 1.5 : 0), 1, g, x, 10 + (x === 0 ? 0.7 : 0), 0);
    }
  } catch (err) { /* never let a look break a bot */ }
};

// ---------- 3) shield OR totem in the offhand ----------
const shieldOK = m => !!CFG.botShields && !((m._shLostLives || 0) > 0);
function setBotOff(m, mode, instant) {
  const cur = offArr(m)[0] && offArr(m)[0].k;
  if (cur === 'totem' && mode !== 'totem') { m.totemSpare = (m.totemSpare || 0) + 1; offArr(m)[0] = null; }
  if (mode === 'totem') { if (cur !== 'totem' && (m.totemSpare || 0) > 0) { m.totemSpare--; offArr(m)[0] = { k: 'totem' }; } m.shield = false; lowerShield(m); }
  else if (mode === 'shield') { offArr(m)[0] = { k: 'shield' }; m.shield = true; }
  else { offArr(m)[0] = null; m.shield = false; lowerShield(m); }
  m.offMode = mode; syncOffhand(m); drawTag(m);
  if (!instant) { m._offFx = tick; sfx('place', m.x, m.y, m.z, 0.35); burst(m.x, m.y + 1.2, m.z, 8, mode === 'totem' ? ['#f2c624', '#ffffff'] : ['#cfcfcf', '#8a6436'], 2, 0.4, 0.06, 4); }
}
function botOffInit(m) {
  if (!isBotT(m)) return;
  const haveT = (m.totemsMax || 0) > 0, haveS = shieldOK(m);
  const mode = haveS && haveT ? (Math.random() < 0.5 ? 'shield' : 'totem') : haveS ? 'shield' : haveT ? 'totem' : 'none';
  if ((m._shLostLives || 0) > 0) m._shLostLives--;                        // the lost shield only costs one life
  m._offCD = tick + 60; m._offAt = 0;
  setBotOff(m, mode, true);
}
const _startGameOff = startGame;
startGame = function (...a) { const r = _startGameOff(...a); if (game && !game.client) for (const m of mobs) { m._shLostLives = 0; botOffInit(m); } return r; };
G.startGame = startGame;
const _respawnOff = respawn;
respawn = function (m, ...a) { const r = _respawnOff(m, ...a); botOffInit(m); return r; };
const _dieOff2 = die;
die = function (t, src) {
  const hadShield = isBotT(t) && t.offMode === 'shield' && t.shield;
  const r = _dieOff2(t, src);
  if (hadShield && t.dead) { t._shLostLives = 1; if (typeof feed === 'function') feed(`${t.name}'s shield was lost`, '#c8a060'); }
  return r;
};
const _botTickOff = botTick;
botTick = function (b) {
  _botTickOff(b);
  if (!isBotT(b) || b.dead || !game || game.countdown > 0 || game.client || game.prep) return;
  const t = b.ai.t, sk = b.skill || 0.5, hp = b.health + b.absorption, cur = offArr(b)[0] && offArr(b)[0].k;
  if (!cur && b.offMode !== 'none' && !(b.totemSpare > 0 && b.retotemAt)) {            // the totem just popped and there's no spare: put the shield up instead
    if (shieldOK(b)) { if (!b._offAt) b._offAt = tick + 8 + Math.round((1 - sk) * 20); else if (tick >= b._offAt) { b._offAt = 0; setBotOff(b, 'shield'); } }
  }
  if (tick < (b._offCD || 0) || !t || t.dead || b.using === 'eat' || b.inWeb) return;
  const d = Math.hypot(t.x - b.x, t.z - b.z), haveSpare = (b.totemSpare || 0) > 0;
  let want = null;
  if (b.offMode === 'shield' && hp < 8 && haveSpare) want = 'totem';                               // about to die: the totem is the better hand
  else if (b.offMode === 'totem' && hp >= 13 && shieldOK(b) && d < 7 && (offArr(b)[0] && true) && Math.random() < 0.04 + 0.05 * sk) want = 'shield';
  else if (b.offMode === 'totem' && hp >= 9 && shieldOK(b) && d < 8 && t.held && t.held.k === 'mace' && Math.random() < 0.1 + 0.1 * sk) want = 'shield';   // facing a mace: shield up
  if (want) { if (!b._offAt) { b._offAt = tick + 6 + Math.round((1 - sk) * 14); b._offWant = want; } else if (tick >= b._offAt) { b._offAt = 0; b._offCD = tick + 140; setBotOff(b, b._offWant); } }
  else if (b._offAt && cur) b._offAt = 0;
  // ---------- 4) the shield faces you ----------
  if (b.shieldUp && b.shield && t && !t.dead) lookAt(b, t.x, t.y + 1.1, t.z, 70);
};

// ---------- visuals: totem in the hand, shield held out toward you ----------
let totemOffTex = null;
const _updateModelsTuff = updateModels;
updateModels = function (alpha) {
  _updateModelsTuff(alpha);
  if (!totemOffTex && typeof totemIcon !== 'undefined') totemOffTex = canvasTex(totemIcon);
  for (const m of mobs) {
    const pr = m.parts; if (!pr || m.dead) continue;
    const o = m.offArr && m.offArr[0], isTot = !!(o && o.k === 'totem');
    if (isTot && !pr.totemOff && totemOffTex) {
      const mat = new THREE.MeshLambertMaterial({ map: totemOffTex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(9 * PX, 9 * PX), mat); pl.position.set(0, -9 * PX, 3.2 * PX); pl.rotation.y = Math.PI / 2;
      pr.armL.add(pl); pr.totemOff = pl; m.mats.push(mat);
    }
    if (pr.totemOff) pr.totemOff.visible = isTot;
    if (isTot && !m.shieldUp) pr.armL.rotation.x -= 0.6;                                      // holds the totem out a little so it can be seen
    if (m._offFx && tick - m._offFx < 7) pr.armL.rotation.x = -1.3;                            // the swap: arm comes up
    if (m.shieldUp && pr.shieldPivot) {                                                        // shield held out in front, pointed at what it faces
      pr.armL.rotation.x = -1.45 + (m.pitch || 0) * DEG * 0.5; pr.armL.rotation.z = -0.95;
      pr.shieldPivot.rotation.x = -pr.armL.rotation.x; pr.shieldPivot.rotation.y = 0.75;
    } else if (pr.shieldPivot) pr.shieldPivot.rotation.y = 0;
  }
};
(function () {
  for (const sec of MENU) {
    const i = sec.rows.findIndex(x => x[0] === 'botSelfWeb');
    if (i >= 0) { sec.rows[i] = ['botSelfWeb', 'Bots web themselves in to stop taking damage', 'tg']; break; }
  }
})();
