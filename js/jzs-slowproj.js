// ===== jzs-slowproj: slower ender pearls & wind charges, so you can intercept them =====
// Wind charges fly at 2/3 of vanilla speed (pearls are now back at the full vanilla 1.5 blocks/tick: see PEARL_SPEED).
// Pearl gravity is lowered to match (0.03 -> ~0.013 per tick), so a pearl still goes about as far and the
// arc looks the same, it just takes ~1.5x longer to get there: time to see it coming and get in its way.
// Wind charges fly in a straight line anyway, so they're just slower (range is still ~100 blocks).
const SLOWPROJ = 2 / 3;                 // wind charges
const PEARL_SPEED = 1.0;                // pearls: back to vanilla speed (1.5 blocks/tick, gravity 0.03, drag 0.99 per tick: Minecraft's real numbers)
const _throwPearlSlow = throwPearl;
throwPearl = function (p) {
  const n = PEARLS.length, r = _throwPearlSlow.apply(this, arguments);
  for (let i = n; i < PEARLS.length; i++) {
    const q = PEARLS[i], k = PEARL_SPEED;
    // slow the throw itself (not the thrower's own movement that got added on)
    const ox = p.vx || 0, oy = p.onGround ? 0 : (p.vy || 0), oz = p.vz || 0;
    q.vx = (q.vx - ox) * k + ox; q.vy = (q.vy - oy) * k + oy; q.vz = (q.vz - oz) * k + oz;
    q.slow = true;
  }
  return r;
};
const _throwWindSlow = throwWind;
throwWind = function (e) {
  const n = windProj.length, r = _throwWindSlow.apply(this, arguments);
  for (let i = n; i < windProj.length; i++) { const w = windProj[i]; w.vx *= SLOWPROJ; w.vy *= SLOWPROJ; w.vz *= SLOWPROJ; }
  return r;
};
const _gameTickSlowProj = gameTick;
gameTick = function () {
  const t0 = tick, r = _gameTickSlowProj.apply(this, arguments);
  if (tick !== t0) for (const q of PEARLS) if (q.slow) q.vy += 0.03 * (1 - PEARL_SPEED * PEARL_SPEED);   // gravity scaled with speed², so same range
  return r;
};
