// ================= MACE ATTRIBUTE SWAP =================
// The mace has a real cooldown now (4.5 s between mace hits). Attribute swap skips it: land a hit with another weapon
// (sword/axe/...), then swap to the mace within ~1.5 s and hit - that mace hit ignores the cooldown. One swap per
// other-weapon hit. Without the swap, a mace hit inside the cooldown does nothing. A spear-mace smash also skips it.
if (CFG.maceSwap === undefined) CFG.maceSwap = true; DEF.maceSwap = true;
const MACE_CD = 90, MACE_AS_WINDOW = 30;
let macePopT = -1e9, maceBlockT = -1e9;
const _attackMaceSwap = attack;
attack = function (a, t, reach) {
  if (!CFG.maceSwap || !a || !a.held) return _attackMaceSwap(a, t, reach);
  const k = a.held.k;
  if (k !== 'mace') {
    const r = _attackMaceSwap(a, t, reach);
    if (r) { a._asHitT = tick; a._asUsed = false; }
    return r;
  }
  let swapUsed = false;
  const cdLeft = (a._maceHitT || -999) + MACE_CD - tick;
  if (cdLeft > 0) {
    const swapped = !a._asUsed && tick - (a._asHitT || -999) <= MACE_AS_WINDOW;
    const spear = a._spearUntil >= tick && !a._spearUsed;
    if (!swapped && !spear) {
      if (a === player) maceBlockT = performance.now();
      return false;                                           // still on cooldown
    }
    if (swapped) swapUsed = true;
  }
  const prev = a._maceHitT;
  a._maceHitT = tick;
  const r = _attackMaceSwap(a, t, reach);
  if (!r) { a._maceHitT = prev; return r; }                    // a miss / blocked swing doesn't start the cooldown or spend the swap
  if (swapUsed) { a._asUsed = true; if (a === player) { macePopT = performance.now(); sfx('ding', a.x, a.y, a.z, 0.5); } }
  return r;
};
const _drawHUDMaceSwap = drawHUD;
drawHUD = function (a) {
  _drawHUDMaceSwap(a);
  const p = player; if (state !== 'play' || !p || p.dead || !CFG.maceSwap) return;
  const now = performance.now();
  if (now - macePopT < 700) txt('ATTRIBUTE SWAP!', W / 2, H / 2 + 156, 22, '#ffb347', 'center');
  else if (p.held && p.held.k === 'mace') {
    const left = (p._maceHitT || -999) + MACE_CD - tick;
    if (left > 0) {
      const f = 1 - left / MACE_CD, bw = 60, x = W / 2 - bw / 2, y = H / 2 + 24;
      hctx.fillStyle = 'rgba(0,0,0,.5)'; hctx.fillRect(x, y, bw, 5);
      hctx.fillStyle = now - maceBlockT < 400 ? '#ff6a5a' : '#ffb347'; hctx.fillRect(x, y, bw * f, 5);
    }
  }
};
const _startGameMaceSwap = startGame;
startGame = function () { _startGameMaceSwap(); for (const m of mobs) { m._maceHitT = -999; m._asHitT = -999; m._asUsed = false; } };
G.startGame = startGame;
(function () {
  for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'lungeGlitch'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['maceSwap', 'Mace cooldown + attribute swap (hit, swap to mace, hit = no cooldown)', 'tg']); break; } }
})();
buildMenu();

// ---------- spear-mace smash: smoother ----------
// The smash used to chop your speed to 60%, pop you up ~0.1 and shake the camera randomly each frame, which read as jitter mid-lunge.
// Now a spear-smash keeps ~85% of your lunge speed, doesn't hop you, and the camera slam is much softer (and has almost no random shake).
const _attackSpearSmooth = attack;
attack = function (a, t, reach) {
  if (!a || a._spearUsed || !(a._spearUntil >= tick)) return _attackSpearSmooth(a, t, reach);
  const vx0 = a.vx, vy0 = a.vy, vz0 = a.vz, g0 = a.onGround;
  const r = _attackSpearSmooth(a, t, reach);
  if (r && a._spearUsed) {
    a.vx = vx0 * 0.85; a.vz = vz0 * 0.85;
    if (g0) { a.vy = Math.min(vy0, 0); a.onGround = true; }
    if (a === player && typeof smashCam !== 'undefined') smashCam.k *= 0.3;
  }
  return r;
};

// ---------- spear-mace: possible for a human ----------
// Tested: the old timing needed the click within 0.15 s (3 ticks) of the swap and the swap inside the lunge + 0.1 s, which no one hits
// (key press to click is ~0.25 s). Now: swap any time up to 0.35 s after the lunge ends, and hit within 0.6 s of the swap.
const SPEAR_HIT_WIN = 12, SPEAR_SWAP_EXTRA = 5;
const _startDashSpearWin = startDash;
startDash = function (p) {
  const cd0 = p.dashCD, u0 = p._spearUntil;
  _startDashSpearWin(p);
  if (p.dashCD !== cd0 && p._spearUntil !== u0) p._spearUntil += SPEAR_SWAP_EXTRA;
};
spearFall = function (a) {
  if (!a || a._spearUsed || !(a._spearUntil >= tick) || !a.held || a.held.k !== 'mace') return 0;
  if (a.isPlayer && !(a._maceSwapT >= a._spearStartT && tick - a._maceSwapT <= SPEAR_HIT_WIN)) return 0;
  return SPEAR_FALL;
};

// ---------- spear: bigger tip, and the spear-mace smash reaches further ----------
const SPEAR_SMASH_REACH = 1.4;                 // extra blocks of reach on a spear-mace swap hit (3.0 -> 4.4)
const _pickEntitySpear = pickEntity;
pickEntity = function (e, reach, dir) {
  if (e && e.isPlayer && reach >= 2.9 && reach <= 3.1 && spearFall(e) > 0) reach += SPEAR_SMASH_REACH;
  return _pickEntitySpear(e, reach, dir);
};
ICON.spear = pxArt(px => {
  for (let i = 0; i < 10; i++) { px(1 + i, 14 - i, '#7a5a30'); px(2 + i, 14 - i, '#5e4422'); }   // wooden shaft
  px(9, 6, '#3a3a3a'); px(10, 6, '#3a3a3a'); px(10, 5, '#3a3a3a'); px(9, 5, '#3a3a3a');         // binding
  const L = '#e8ecf2', M = '#c8ccd4', D = '#9aa0aa';                                              // big leaf-shaped iron head
  for (let i = 0; i < 6; i++) { px(10 + i, 4 - i, '#ffffff'); }                                   // bright spine to the tip
  for (let i = 0; i < 5; i++) { px(10 + i, 3 - i, L); px(11 + i, 4 - i, M); }                     // upper / lower blade edges
  for (let i = 0; i < 4; i++) { px(9 + i, 3 - i, M); px(11 + i, 5 - i, D); }                      // outer fringe
  px(10, 1, L); px(13, 4, D); px(12, 6, D);
});
