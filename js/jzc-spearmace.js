// ================= SPEAR-MACE SWAP =================
// Lunge with the dash/spear key (R), then swap to your mace and hit while the lunge is still carrying you:
// your lunge speed counts like a fall, so the hit is a mace SMASH (up to ~7 blocks' worth) even on flat ground.
// The swap window is the lunge itself plus 0.4 s after it. Run straight into someone mid-lunge while already
// holding the mace and that impact smashes too. One spear-smash per lunge.
const SPEAR_SWAP_TICKS = 8, SPEAR_FALL_PER_SPEED = 6.5, SPEAR_FALL_MAX = 7;
const _startDashSpear = startDash;
startDash = function (p) {
  const cd0 = p.dashCD;
  _startDashSpear(p);
  if (p.dashCD !== cd0) { p._spearUntil = tick + 9 + SPEAR_SWAP_TICKS; p._spearUsed = false; }   // a lunge really started
};
function spearFall(a) {
  if (!a || a._spearUsed || !(a._spearUntil >= tick) || !a.held || a.held.k !== 'mace') return 0;
  const sp = Math.hypot(a.vx, a.vz);
  if (sp < 0.3) return 0;
  return Math.min(SPEAR_FALL_MAX, sp * SPEAR_FALL_PER_SPEED);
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
