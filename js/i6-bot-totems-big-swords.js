

// ================= BOT TOTEMS IN HAND · BIG CHUNKY SWORDS =================
// Bots: a totem only saves them if it is in their hand or offhand, like you. They start with one in the offhand and
// carry spares; after a pop they need a moment to put the next one in (faster for better bots). Die in that gap = dead.
// Swords, axes and maces are drawn bigger (normal MC thickness), in your hand and in everyone else's.

// ---------- bot totems ----------
const _syncOffhandBot = syncOffhand;
syncOffhand = function (p) {
  if (p && !p.isPlayer && p.itemTotems) {                       // bots: count only hand + offhand; their shield works as before
    const o = offArr(p)[0], h = p.inv[p.sel];
    p.totems = (h && h.k === 'totem' ? 1 : 0) + (o && o.k === 'totem' ? 1 : 0);
    return;
  }
  return _syncOffhandBot(p);
};
function botTotemSetup(m) {
  const n = m.totemsMax || 0;
  m.itemTotems = true; m.offArr = [n > 0 ? { k: 'totem' } : null]; m.totemSpare = Math.max(0, n - 1); m.retotemAt = 0;
  syncOffhand(m); drawTag(m);
}
const isBotT = m => m && !m.isPlayer && !m.remote && m.ai;
const _startGameBotT = startGame;
startGame = function () { _startGameBotT(); if (game) for (const m of mobs) if (isBotT(m)) botTotemSetup(m); };
G.startGame = startGame;
const _respawnBotT = respawn;
respawn = function (m) { _respawnBotT(m); if (isBotT(m)) botTotemSetup(m); };
const _dieBotT = die;
die = function (t, src) {
  const popped0 = isBotT(t) && t.itemTotems ? (t.totems || 0) : 0;
  _dieBotT(t, src);
  if (popped0 && !t.dead && (t.totems || 0) < popped0 && t.totemSpare > 0) {
    const sk = t.skill || 0.5;                                   // 0.4 - 2 s to re-totem, counted from when the pop immunity ends
    t.retotemAt = Math.max(tick, t.totemImmuneUntil || 0) + Math.round(8 + (1 - sk) * 30 + Math.random() * 10);
  }
};
const _gameTickBotT = gameTick;
gameTick = function () {
  const t0 = tick; _gameTickBotT(); if (tick === t0 || !game) return;
  for (const m of mobs) {
    if (!isBotT(m) || !m.itemTotems || m.dead) continue;
    if (!offArr(m)[0] && m.totemSpare > 0 && tick >= (m.retotemAt || 0)) {
      offArr(m)[0] = { k: 'totem' }; m.totemSpare--; m.retotemAt = 0;
      if (Math.hypot(m.x - player.x, m.z - player.z) < 24) sfx('place', m.x, m.y, m.z, 0.3);
    }
    syncOffhand(m);
  }
};
// name tag shows the totem in hand + spares, e.g. "x1+2"
const _drawTagBotT = drawTag;
drawTag = function (e) {
  _drawTagBotT(e);
  if (!isBotT(e) || !e.itemTotems || !e.parts || !e.totemSpare || e.totems) return;
  const g = e.parts.tagC.getContext('2d');                       // no totem in hand right now: show the spares greyed out
  g.imageSmoothingEnabled = false; g.globalAlpha = 0.45; g.drawImage(totemIcon, 196, 34, 24, 24); g.globalAlpha = 1;
  g.font = '24px VT323, monospace'; g.textAlign = 'left'; g.fillStyle = '#9a9a9a'; g.fillText('+' + e.totemSpare, 220, 55);
  e.parts.tag.material.map.needsUpdate = true;
};

// ---------- big, chunky swords ----------
const BIG_WEAPON = { sword: 1, axe: 1, mace: 1 };
THICK.sword = 1; THICK.axe = 1; THICK.mace = 1;                    // flat, 1 pixel thick like real MC items
const _updateModelsBig = updateModels;
updateModels = function (alpha) {
  _updateModelsBig(alpha);
  for (const m of mobs) {
    const pr = m.parts, it = m.held; if (!pr || !pr.held3 || !pr.held3.visible || !it || !BIG_WEAPON[it.k]) continue;
    const s = (it.k === 'mace' ? 0.95 : 0.78) * 1.05;              // a touch bigger than before, not long
    pr.held3.scale.setScalar(s); pr.held3.position.set(0.4 * s, 0.4 * s, 0);
  }
};
// ---------- wider sword blade (like MC's: a broad blade that tapers to a point, wide crossguard) ----------
swordIcon = function (t) {
  const c = TIERS[t].col;
  return pxArt(px => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const s = x + y, a = x - y;                               // s: across the blade, a: along it (guard -> tip)
      if (a < -4 || a > 11) continue;                           // a bit shorter than a full-icon blade
      const half = a === 11 ? 1.0 : 2.0;                        // 3 px of blade + dark edges, small MC-style cap at the tip
      const d = s - 15; if (Math.abs(d) > half + 0.01) continue;
      const edge = Math.abs(d) > half - 1 || a === 11 || (a === 10 && d !== 0);
      px(x, y, edge ? c[0] : d < 0 ? c[1] : c[2]);
    }
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const s = x + y, a = x - y;
      if ((a === -5 || a === -6) && s >= 9 && s <= 22) px(x, y, a === -6 || s === 9 || s === 22 ? '#2c1e0e' : '#5a3c1a');   // crossguard
      else if (a <= -7 && a >= -13 && (s === 15 || s === 16)) px(x, y, s === 15 ? '#6b4a22' : '#3e2a12');                     // grip
      else if (a <= -14 && s >= 14 && s <= 17) px(x, y, '#2c1e0e');                                                         // pommel
    }
  });
};
for (const k in iconCache) if (k.startsWith('sword')) delete iconCache[k];
const _S4 = new THREE.Matrix4(), _T4 = new THREE.Matrix4();
const _updateCameraBig = updateCamera;
updateCamera = function (alpha, dt) {
  _updateCameraBig(alpha, dt);
  const it = player && player.held;
  if (typeof mcItem === 'undefined' || !mcItem.visible || !it || !BIG_WEAPON[it.k]) return;
  // first person: ~40% bigger (normal MC thickness), grown from the handle so it stays in your hand
  mcHand.matrix.multiply(_T4.makeTranslation(-0.42, -0.42, 0)).multiply(_S4.makeScale(1.4, 1.4, 1)).multiply(_T4.makeTranslation(0.42, 0.42, 0));
  mcHand.matrix.premultiply(_T4.makeTranslation(0, -0.14, 0));   // sits low in the corner like MC: the blade runs off the right edge, no tip poking in
  mcHand.matrixWorldNeedsUpdate = true;
};

// ---------- MC-style first-person shield: big in the bottom-left corner (blends into the raised pose when you block) ----------
const _updateCameraShieldMC = updateCamera;
updateCamera = function (alpha, dt) {
  _updateCameraShieldMC(alpha, dt);
  if (typeof vmShield === 'undefined' || !vmShield.visible) return;
  const k = 1 - vmShieldK;                                       // 1 = lowered, 0 = raised to block
  vmShield.scale.setScalar(1.55 + 0.85 * k);
  vmShield.position.x += 0.06 * k; vmShield.position.y -= 0.2 * k; vmShield.rotation.y -= 0.15 * k;
};

// ---------- the sword stays put while you block ----------
// Blocking (shield up, or right-click sword-block) used to hand the sword to the old small renderer for a moment, so it
// jumped around. Now the big MC-style sword keeps its last pose in the corner the whole time you block.
const _lastHand = new THREE.Matrix4(); let _haveHand = false;
const _updateCameraBlockSword = updateCamera;
updateCamera = function (alpha, dt) {
  _updateCameraBlockSword(alpha, dt);
  const p = player, it = p && p.held;
  if (!p || !it || !BIG_WEAPON[it.k] || typeof mcItem === 'undefined') { _haveHand = false; return; }
  if (mcItem.visible && !p.using) { _lastHand.copy(mcHand.matrix); _haveHand = true; return; }
  if (_haveHand && p.using === 'block' && vm.visible && !thirdPerson && !p.dead) {
    mcHand.matrix.copy(_lastHand); mcHand.matrixWorldNeedsUpdate = true;
    mcItem.geometry = extrudeIcon(itemIcon(it)); mcItem.matrix.identity(); mcItem.visible = true;
    vmItem.visible = false; vmItem3D.visible = false; vmArm.visible = false;
  }
};