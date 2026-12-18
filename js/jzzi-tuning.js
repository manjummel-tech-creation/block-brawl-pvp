// ===== jzzi-tuning: lower mace bounce · mace hits a bit harder · slower, lower pearls =====
// 1) After a mace smash in Bounce Mace mode you bounce back up 35% lower (was ~11-16 blocks, now ~5-8). No fall damage from the bounce, as before.
// 2) Mace smashes do +20% damage (for you and bots).
// 3) Pearls leave your hand at 70% of the speed they had and fall faster (gravity 0.02 instead of ~0.013), so the arc is much lower and
//    shorter (peak ~6 blocks for a 45 degree throw instead of ~19, range ~24 blocks): you no longer fly up into the sky.
// Settings: CFG.maceBounceLow / CFG.maceMore / CFG.pearlLow (all default on).
for (const k of ['maceBounceLow', 'maceMore', 'pearlLow']) { DEF[k] = true; if (CFG[k] === undefined) CFG[k] = true; }
const MT = { bounce: 0.65, dmg: 1.2, pearlV: 1.0, pearlG: 0.03 };   // pearls are back at vanilla numbers: 1.5 blocks/tick, gravity 0.03 (steep throws are slowed by jzzzzzz-windpearl.js)
const _attackMT = attack;
attack = function (a, t, reach) {
  const mace = !!(a.held && a.held.k === 'mace'), vy0 = a.vy;
  a._mm = mace && CFG.maceMore && a.isPlayer ? MT.dmg : 1;     // the +20% is for YOUR mace; bots' smashes keep their balanced numbers
  const r = _attackMT(a, t, reach);
  a._mm = 1;
  if (r && mace && CFG.maceBounceLow && CFG.maceMode === 'bounce' && a.vy > Math.max(1, vy0 + 0.6)) a.vy *= MT.bounce;
  return r;
};
const _dealDamageMT = dealDamage;
dealDamage = function (t, amt, src) {
  if (src && src.kind === 'melee' && src.att && src.att._mm > 1 && !src.noProt) amt *= src.att._mm;
  return _dealDamageMT(t, amt, src);
};
const _throwPearlMT = throwPearl;
throwPearl = function (p) {
  const n = PEARLS.length, r = _throwPearlMT.apply(this, arguments);
  if (!CFG.pearlLow) return r;
  for (let i = n; i < PEARLS.length; i++) {
    const q = PEARLS[i], ox = p.vx || 0, oy = p.onGround ? 0 : (p.vy || 0), oz = p.vz || 0, k = MT.pearlV;
    q.vx = (q.vx - ox) * k + ox; q.vy = (q.vy - oy) * k + oy; q.vz = (q.vz - oz) * k + oz;
    q.slow = false; q.lowG = true;
  }
  return r;
};
const _gameTickMT = gameTick;
gameTick = function () {
  const t0 = tick, r = _gameTickMT.apply(this, arguments);
  if (tick !== t0) for (const q of PEARLS) if (q.lowG) q.vy += 0.03 - MT.pearlG;          // base adds -0.03 per tick; net gravity = 0.02
  return r;
};
