// ===== jzzzzzz-windpearl: wind charges don't launch as high; pearls thrown steeply upward hit heavy air resistance =====
//  * wind charge: the upward launch you get is 65% of what it was (sideways push unchanged), top speed capped lower.
//  * pearls: the more vertical a rising pearl is, the more it's slowed each tick (a straight-up pearl dies after a few blocks;
//    a flat or lobbed one flies as before). Applies to everyone's pearls, including ones kicked up by a wind charge.
if (CFG.windLift === undefined) CFG.windLift = 0.65; if (CFG.pearlUpDrag === undefined) CFG.pearlUpDrag = true;
const WIND_VY_CAP2 = 1.45;
const _windBurstLift = windBurst;
windBurst = function (x, y, z, owner) {
  const pre = new Map(); for (const m of mobs) pre.set(m, m.vy);
  _windBurstLift(x, y, z, owner);
  for (const m of mobs) {
    const v0 = pre.get(m); if (v0 === undefined || m.dead) continue;
    const gain = m.vy - v0;
    if (gain > 0.02) m.vy = Math.min(Math.max(v0, WIND_VY_CAP2), v0 + gain * CFG.windLift);
  }
};
const _gameTickWP = gameTick;
gameTick = function (...a) {
  const t0 = tick, r = _gameTickWP(...a);
  if (tick === t0 || !CFG.pearlUpDrag) return r;
  for (const q of PEARLS) {
    if (q.vy <= 0.15) continue;
    const sp = Math.hypot(q.vx, q.vy, q.vz) || 1, up = q.vy / sp;               // 1 = straight up
    if (up > 0.8) q.vy *= 1 - 0.2 * Math.pow((up - 0.8) / 0.2, 1.2);          // from ~53 degrees up: up to -20% per tick when vertical
  }
  return r;
};
