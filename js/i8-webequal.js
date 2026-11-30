// ===== i8-webequal: you crawl out of cobwebs as fast as the bots do =====
// Bots drag themselves out of a web at 0.05 blocks/tick (i0q-webbed), even while eating or blocking.
// A player walking in a web only managed ~0.027/tick (and less while using an item), so you were
// about twice as slow. Now, whenever you move in a web, your step is topped up to the same 0.05/tick
// in the direction you're moving. The 0.75 s web stun on entering a web is unchanged (bots wait that long too).
const WEB_CRAWL = 0.05;
const _physicsTickWE = physicsTick;
physicsTick = function (e, ...rest) {
  if (!e || !e.isPlayer || e.dead || !e.inWeb || e.sneaking || (e.stunT || 0) > tick) return _physicsTickWE(e, ...rest);
  const x0 = e.x, z0 = e.z;
  const r = _physicsTickWE(e, ...rest);
  if (!e.inWeb) return r;
  const dx = e.x - x0, dz = e.z - z0, d = Math.hypot(dx, dz);
  if (d > 0.002 && d < WEB_CRAWL) {
    const k = (WEB_CRAWL - d) / d;
    e.inWeb = false; try { move(e, dx * k, 0, dz * k); } finally { e.inWeb = true; }
  }
  return r;
};
