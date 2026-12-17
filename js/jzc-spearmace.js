// ================= SPEAR-MACE SWAP =================
// Lunge with the dash/spear key (R), then swap to your mace and hit while the lunge is still carrying you:
// the lunge counts like a ~5.5 block fall, so the hit is a mace SMASH even on flat ground.
// HARD timing: swap to the mace DURING the lunge (or 0.1 s after), then hit within 0.15 s of swapping. Run straight into someone mid-lunge while already
// holding the mace and that impact smashes too. One spear-smash per lunge.
const LUNGE_UP = 0.3, LUNGE_DOWN = 0.25;
const SPEAR_SWAP_TICKS = 2, SPEAR_FALL = 5.5, SPEAR_HIT_AFTER_SWAP = 3;   // HARD: 0.1 s after the lunge ends, and hit within 0.15 s of swapping
const _startDashSpear = startDash;
startDash = function (p) {
  const cd0 = p.dashCD;
  _startDashSpear(p);
  if (p.dashCD !== cd0) {                                   // a lunge really started
    p._spearUntil = tick + 9 + SPEAR_SWAP_TICKS; p._spearUsed = false; p._spearStartT = tick;
    // aim it with your look: left/right follows exactly where you face (the lunge already does), up/down only tilts it a little
    const s = Math.sin(clamp(p.pitch, -90, 90) * DEG);      // + looking down, - looking up
    if (s < 0) p.vy = Math.max(p.vy, (p.onGround ? 0.12 : 0.05) + -s * LUNGE_UP);           // looking up: a small hop upward (max ~1 block)
    else if (!p.onGround) p.vy = Math.min(p.vy, -s * LUNGE_DOWN);                           // looking down in the air: dip a little
    const k = 1 - Math.abs(s) * 0.15; p.vx *= k; p.vz *= k;                                 // steep angles trade a bit of forward speed
  }
};
function spearFall(a) {   // a spear-smash always counts like a ~5.5 block fall (the lunge slows down too fast on the ground to go by speed)
  if (!a || !a.isPlayer) return 0;                                                    // bots can never spear-mace
  if (a._spearUsed || !(a._spearUntil >= tick) || !a.held || a.held.k !== 'mace') return 0;
  if (!(a._maceSwapT >= a._spearStartT && tick - a._maceSwapT <= SPEAR_HIT_AFTER_SWAP)) return 0;   // swap mid-lunge, then hit right away
  return SPEAR_FALL;
}
const _attackSpear = attack;
attack = function (a, t, reach) {
  const f = spearFall(a);
  if (!f || f <= (a.fallDistance || 0)) return _attackSpear(a, t, reach);
  const g0 = a.onGround, fd0 = a.fallDistance, vy0 = a.vy;
  a.onGround = false; a.fallDistance = f;                 // the lunge's momentum stands in for the fall
  let r;
  try { r = _attackSpear(a, t, reach); }
  finally {
    if (a.fallDistance === f) a.fallDistance = fd0;       // no smash happened: put things back
    a.onGround = g0 && a.onGround === false ? g0 : a.onGround;
    if (g0) a.vy = Math.max(vy0, Math.min(a.vy, 0.1));
  }
  if (r) {
    a._spearUsed = true;
    if (a === player) { spearPopT = performance.now(); spearPopV = f; }
    burst(t.x, t.y + 1, t.z, 18, ['#ffffff', '#9fc0ff', '#ffd23a'], 3, 0.5, 0.08, 4);
  }
  return r;
};
let spearPopT = -1e9, spearPopV = 0;
const _drawHUDSpear = drawHUD;
drawHUD = function (a) {
  _drawHUDSpear(a);
  if (state !== 'play' || !player || player.dead) return;
  if (performance.now() - spearPopT < 900) txt('SPEAR-MACE SMASH!', W / 2, H / 2 + 110, 22, '#ffd23a', 'center');
  else if (player._spearUntil >= tick && !player._spearUsed && (!player.held || player.held.k !== 'mace') && player.inv.some(i => i && i.k === 'mace'))
    txt('swap to the MACE and hit!', W / 2, H / 2 + 110, 16, '#9fc0ff', 'center');
};

// ---------- the SPEAR item ----------
// Every human fighter gets a spear. Right-click the spear to lunge (same as the R key), then swap to the mace and hit.
// Left-click with the spear is a normal jab.
ICON.spear = pxArt(px => {
  for (let i = 0; i < 9; i++) { px(2 + i, 13 - i, '#7a5a30'); px(3 + i, 13 - i, '#5e4422'); }   // wooden shaft
  px(11, 4, '#c8ccd4'); px(12, 3, '#e8ecf2'); px(13, 2, '#ffffff'); px(12, 4, '#9aa0aa'); px(11, 3, '#e8ecf2'); px(13, 3, '#c8ccd4'); px(12, 2, '#c8ccd4');   // iron head
  px(10, 6, '#3a3a3a'); px(11, 5, '#3a3a3a');   // binding
});
const _itemIconSpear = itemIcon; itemIcon = function (it) { if (it && it.k === 'spear') return ICON.spear; return _itemIconSpear(it); };
const _itemNameSpear = itemName; itemName = function (it) { if (it && it.k === 'spear') return 'Spear (right-click: lunge forward · then swap to the MACE and hit for a smash)'; return _itemNameSpear(it); };
const _weaponStatsSpear = weaponStats;
weaponStats = function (e) { if (e && e.held && e.held.k === 'spear') return { dmg: 5, speed: 1.2, sharp: 0 }; return _weaponStatsSpear(e); };
const _playerControlSpear = playerControl;
playerControl = function (p) {
  if (p.held && p.held.k === 'spear' && (usePress || held('use')) && !p.dead) { usePress = false; startDash(p); }
  return _playerControlSpear(p);
};
function giveSpear(m) {
  if (!m || !m.inv) return;
  const has = k => m.inv.some(i => i && i.k === k) || (m.bag && m.bag.some(i => i && i.k === k));
  if (has('spear')) return;                                   // everyone gets a spear (the lunge works with any kit; the smash needs a mace)
  if (!m.bag) m.bag = new Array(27).fill(null);
  let i = m.inv.findIndex(s => !s);
  if (i < 0) {                       // hotbar full: move the smallest block stack (or the last item) into the backpack
    const blocks = m.inv.map((s, k) => [s, k]).filter(([s]) => s && s.k === 'block');
    i = blocks.length ? blocks.sort((a, b) => (a[0].n || 0) - (b[0].n || 0))[0][1] : m.inv.length - 1;
    const j = m.bag.findIndex(s => !s); if (j >= 0) m.bag[j] = m.inv[i];
  }
  m.inv[i] = { k: 'spear' };
  m.kitProto = JSON.parse(JSON.stringify({ inv: m.inv, arrows: m.arrows }));
  if (m === player && typeof loadLayout === 'function') { const L = loadLayout(); if (L && L.includes('spear')) applyLayout(m); }
  setHeldVisual(m);
}
const _startGameSpear = startGame;
startGame = function () {
  _startGameSpear();
  if (!game || game.client) return;
  for (const m of mobs) if (m.isPlayer) giveSpear(m);
};
G.startGame = startGame;

// remember the tick you switched to the mace (the swap has to happen during the lunge, and the hit right after it)
const _playerControlSpearSwap = playerControl;
playerControl = function (p) {
  const seen = () => { const isMace = !!(p.held && p.held.k === 'mace'); if (isMace && !p._wasMace) p._maceSwapT = tick; p._wasMace = isMace; };
  seen();                                    // swapped since last tick (before this tick's click is handled)
  const r = _playerControlSpearSwap(p);
  seen();                                    // swapped during this tick
  return r;
};

// ---------- lunging makes you hungry ----------
// Each lunge (spear right-click or the dash key) burns 1.5 exhaustion: about 3 lunges per half drumstick (saturation goes first, like MC).
// Like sprinting, you can't lunge with 3 drumsticks (6 food) or less.
const LUNGE_EXHAUST = 1.5;
let lungeHungryT = -1e9;
const _startDashHunger = startDash;
startDash = function (p) {
  const hungerOK = typeof hungerOn === 'function' && hungerOn(p);
  if (hungerOK && p.food !== undefined && p.food <= 6) { if (p === player && tick >= (p.dashCD || 0)) lungeHungryT = performance.now(); return; }
  const cd0 = p.dashCD;
  _startDashHunger(p);
  if (hungerOK && p.dashCD !== cd0 && typeof exhaust === 'function') exhaust(p, LUNGE_EXHAUST);
};
const _drawHUDLungeHunger = drawHUD;
drawHUD = function (a) {
  _drawHUDLungeHunger(a);
  if (state === 'play' && performance.now() - lungeHungryT < 900) txt('Too hungry to lunge!', W / 2, H / 2 + 130, 16, '#ff9a5a', 'center');
};
