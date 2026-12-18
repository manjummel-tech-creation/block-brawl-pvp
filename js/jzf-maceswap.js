// ================= MACE ATTRIBUTE SWAP =================
// The mace has a real cooldown now (4.5 s between mace hits). Attribute swap skips it: land a hit with another weapon
// (sword/axe/...), then swap to the mace within ~1.5 s and hit - that mace hit ignores the cooldown. One swap per
// other-weapon hit. Without the swap, a mace hit inside the cooldown does nothing. A spear-mace smash also skips it.
if (CFG.maceSwap === undefined) CFG.maceSwap = true; DEF.maceSwap = true;
const MACE_CD = 90, MACE_AS_WINDOW = 40;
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
    if (left > 0) {                                           // Minecraft-style attack indicator: mace icon + a bar that fills as the cooldown ends
      const f = 1 - left / MACE_CD, bw = 54, x = W / 2 - bw / 2 + 10, y = H / 2 + 20, flash = now - maceBlockT < 400;
      const ic = ICON.mace;
      if (ic) { hctx.imageSmoothingEnabled = false; hctx.globalAlpha = 0.9; hctx.drawImage(ic, W / 2 - bw / 2 - 12, y - 6, 16, 16); hctx.globalAlpha = 1; }
      hctx.fillStyle = 'rgba(0,0,0,.65)'; hctx.fillRect(x - 1, y - 1, bw + 2, 8);
      hctx.fillStyle = flash ? '#ff6a5a' : (f > 0.85 ? '#9fffd0' : '#ffb347'); hctx.fillRect(x, y, bw * f, 6);
      txt((left / 20).toFixed(1) + 's', W / 2, y + 22, 11, flash ? '#ff6a5a' : '#ffd9a0', 'center');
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

// ---------- wind charges launch higher ----------
const WIND_BOOST = 1.45, WIND_VY_CAP = 2.1;
const _windBurstHigh = windBurst;
windBurst = function (x, y, z, owner) {
  const pre = new Map(); for (const m of mobs) pre.set(m, m.vy);
  _windBurstHigh(x, y, z, owner);
  for (const m of mobs) {
    const v0 = pre.get(m); if (v0 === undefined || m.dead) continue;
    const gain = m.vy - v0;
    if (gain > 0.02) m.vy = Math.min(WIND_VY_CAP, v0 + gain * WIND_BOOST);
  }
};

// ---------- attribute swap: any swing or item use counts as the first half ----------
// You don't even have to swing the other item: holding anything, then switching to the mace and hitting within 2 s is enough (also swinging/using counts).
const _swingAS = swing;
swing = function (e) { if (e && e.held && e.held.k !== 'mace') { e._asHitT = tick; e._asUsed = false; } return _swingAS(e); };
const _playerControlAS = playerControl;
playerControl = function (p) {
  if (p.held && p.held.k !== 'mace' && !p.dead && (usePress || held('use'))) { p._asHitT = tick; p._asUsed = false; }
  const r = _playerControlAS(p);
  // EASY attribute swap: holding anything else, then switching to the mace, is the swap - your next mace hit (within 2 s) skips the cooldown
  const isMace = !!(p.held && p.held.k === 'mace');
  if (p._asWasMace === undefined) p._asWasMace = isMace;
  else if (isMace && !p._asWasMace && !p.dead) { p._asHitT = tick; p._asUsed = false; }
  p._asWasMace = isMace;
  return r;
};
