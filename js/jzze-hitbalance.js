// ===== jzze-hitbalance: normal hits hurt more, crits a bit less =====
// Normal (non-crit) melee hits do x1.5 damage; crits do x1.45 on top of their usual x1.3 (so crits are still better, just not insane),
// and the crit streak bonus grows half as fast (+12% per streak instead of +25%, up to +75%). Same for you and the bots.
// Mace smashes are untouched. Settings: CFG.hitNormalMul (1.5) / CFG.hitCritMul (1.45) / CFG.hitStreakMul (0.5); toggle CFG.hitBalance.
if (CFG.hitBalance === undefined) CFG.hitBalance = true; DEF.hitBalance = true;
const HB = { n: 1.5, c: 1.45, s: 0.5 };
const _attackHB = attack;
attack = function (a, t, reach) {
  const mace = !!(a.held && a.held.k === 'mace');
  a._hbMul = 1;
  if (CFG.hitBalance && !mace) {
    const crit = CFG.crits && !a.onGround && !a.inWater && !a.inWeb && !a.gliding && a.vy < 0;
    a._hbMul = crit ? HB.c : HB.n;
  }
  const r = _attackHB(a, t, reach);
  a._hbMul = 1;
  return r;
};
const _dealDamageHB = dealDamage;
dealDamage = function (t, amt, src) {
  if (src && src.kind === 'melee' && src.att && src.att._hbMul && src.att._hbMul !== 1 && !src.noProt) {
    amt *= src.att._hbMul;
    const sm = src.att._streakMul;                                              // halve the streak bonus (f8 multiplies it in after this)
    if (sm > 1 && src.att._hbMul === HB.c) amt *= (1 + (sm - 1) * HB.s) / sm;
  }
  return _dealDamageHB(t, amt, src);
};
