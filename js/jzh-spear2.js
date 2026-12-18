// ================= NETHERITE SPEAR (60 lunges) · SMOOTH LUNGE · BOTS BLOCK MACES MORE =================
// 1) The spear is netherite and wears out: every lunge costs 1 durability, 60 lunges, then it breaks and you can't lunge (R or right-click) any more.
// 2) The lunge is a smooth fixed glide: the same speed curve every time (ease in, cruise, ease out) along the direction you were facing,
//    it SETS your speed instead of adding to it, no hop on flat ground, and a soft FOV swell instead of a pop. So spamming it
//    (attribute-swap lunge chains) doesn't jerk the camera or the arm, and you can swap to the mace and smash from a clean glide.
// 3) Bots with a shield block mace attacks much more often: dives, spear-mace lunges and close mace swings.
const SPEAR_MAX = 250;
const LUNGE_CURVE = [0.5, 0.75, 0.9, 0.9, 0.8, 0.65, 0.5, 0.35, 0.2];
let spearMsgT = -1e9, spearMsg = '';
function findSpear(p) {
  for (const arr of [p.inv, p.bag]) if (arr) for (let i = 0; i < arr.length; i++) if (arr[i] && arr[i].k === 'spear') return { arr, i, it: arr[i] };
  return null;
}
const spearDur = it => (it.dur === undefined ? (it.dur = SPEAR_MAX) : it.dur);
const _startDashSpear2 = startDash;
startDash = function (p) {
  const sp = p.isPlayer && !p.dead ? findSpear(p) : null;
  if (p.isPlayer && !sp) { if (!p.dead && tick >= (p.dashCD || 0)) { spearMsg = "No spear - you can't lunge"; spearMsgT = performance.now(); } return; }
  const cd0 = p.dashCD, g0 = p.onGround, vy0 = p.vy;
  _startDashSpear2(p);
  if (p.dashCD === cd0) return;                                       // no lunge happened
  const y = p.yaw * DEG; p._lunDx = -Math.sin(y); p._lunDz = Math.cos(y); p._lunI = 0;
  if (g0 && p.pitch > -2) p.vy = 0;                                    // flat/down on the ground: glide, don't hop
  if (!g0 && vy0 > 0) p.vy = Math.max(p.vy, vy0);                      // lunging while rising (wind charge): keep going up, never dip
  dashFlashT = -1e9;                                                  // no FOV pop (a soft swell is added below)
  p._lunFov = performance.now();
  if (sp) {
    const d = spearDur(sp.it) - 1; sp.it.dur = d;
    if (d <= 0) { sp.arr[sp.i] = null; spearMsg = 'Your netherite spear broke!'; spearMsgT = performance.now(); sfx('weak', p.x, p.y, p.z, 0.8); burst(p.x, p.y + 1, p.z, 14, ['#4a3f4d', '#6b5b6e', '#9d8aa6'], 2.4, 0.5, 0.07, 3); setHeldVisual(p); }
    else if (d === 10) { spearMsg = 'Spear almost broken (10 lunges left)'; spearMsgT = performance.now(); }
  }
};
const _playerControlLunge = playerControl;
playerControl = function (p) {
  _playerControlLunge(p);
  if (p._lunI !== undefined && p._lunI < LUNGE_CURVE.length && !p.dead && !p._spearUsed) {
    const v = LUNGE_CURVE[p._lunI++];
    p.vx = p._lunDx * v; p.vz = p._lunDz * v;
  } else if (p._lunI !== undefined && p._lunI < 99) p._lunI = 99;
};
const _updateCameraLunge = updateCamera;
updateCamera = function (alpha, dt) {
  _updateCameraLunge(alpha, dt);
  if (!player || !player._lunFov) return;
  const e = performance.now() - player._lunFov;
  if (e < 450 && !thirdPerson) { camera.fov = fovNow * (1 + 0.045 * Math.sin(e / 450 * Math.PI)); camera.updateProjectionMatrix(); }
};
const _itemNameSpear2 = itemName;
itemName = function (it) { const n = _itemNameSpear2(it); return it && it.k === 'spear' ? n.replace(/^Spear/, `Netherite Spear ${spearDur(it)}/${SPEAR_MAX}`) : n; };
ICON.spear = pxArt(px => {
  for (let i = 0; i < 10; i++) { px(1 + i, 14 - i, '#3b2f3a'); px(2 + i, 14 - i, '#2a2128'); }   // dark shaft
  px(9, 6, '#6b5b6e'); px(10, 6, '#6b5b6e'); px(10, 5, '#6b5b6e'); px(9, 5, '#4a3f4d');            // binding
  const L = '#8c7b94', M = '#5f5064', D = '#3d3340';                                                 // netherite head
  for (let i = 0; i < 6; i++) px(10 + i, 4 - i, '#b9a6c4');
  for (let i = 0; i < 5; i++) { px(10 + i, 3 - i, L); px(11 + i, 4 - i, M); }
  for (let i = 0; i < 4; i++) { px(9 + i, 3 - i, M); px(11 + i, 5 - i, D); }
  px(10, 1, L); px(13, 4, D); px(12, 6, D);
});
const _drawHUDSpear2 = drawHUD;
drawHUD = function (a) {
  _drawHUDSpear2(a);
  const p = player; if (state !== 'play' || !p || p.dead) return;
  const now = performance.now();
  if (now - spearMsgT < 1500) txt(spearMsg, W / 2, H / 2 + 178, 16, '#ff9a5a', 'center');
  else if (p.held && p.held.k === 'spear') { const d = spearDur(p.held); txt(`Spear ${d}/${SPEAR_MAX}`, W / 2, H / 2 + 178, 13, d <= 10 ? '#ff9a5a' : '#c9b8d6', 'center'); }
};
const _startGameSpear2 = startGame;
startGame = function () {
  _startGameSpear2();
  for (const m of mobs) { m._lunI = undefined; const s = m.isPlayer ? findSpear(m) : null; if (s) s.it.dur = SPEAR_MAX; }
};
G.startGame = startGame;

// ---------- bots with a shield block mace attacks ----------
const _botTickMaceBlock2 = botTick;
botTick = function (b) {
  _botTickMaceBlock2(b);
  if (!b.shield || b.dead || !b.ai || b.isPlayer || !game || game.countdown > 0 || b.inWeb || b.stunT > tick || b.using === 'eat' || tick < (b.shieldCD || 0)) return;
  if (b._mBlockA && b._shHold > 0) return;
  if (tick < (b._mb2Next || 0)) return;
  const sk = b.skill || 0.5;
  for (const a of mobs) {
    if (a === b || a.dead || a.team === b.team || !a.held || a.held.k !== 'mace') continue;
    if (typeof UNSEEN !== 'undefined' && UNSEEN.has(a)) continue;
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    const dive = !a.onGround && a.vy < -0.05 && d < 6 && a.y - b.y > 1;
    const lunge = a._spearUntil >= tick && d < 7;
    const close = a.onGround && d < 3.4 && (a.swingT > 0 || lookingAt(a, b, 35));
    if (!dive && !lunge && !close) continue;
    b._mb2Next = tick + (close ? 25 : 45);
    if (Math.random() < (dive ? 0.5 : 0.65) + 0.35 * sk) {
      b._mBlockA = a; b._shHold = 16; b._shT = 5; b.shieldUp = true; b.shieldT = 5;
      lookAt(b, a.x, a.y + 1, a.z, 90);
    }
    break;
  }
};
