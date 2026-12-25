// ===== jzzzzzz-windpearl: wind charges don't launch as high; pearls thrown steeply upward hit heavy air resistance =====
//  * wind charge: the upward launch you get is 65% of what it was (sideways push unchanged), top speed capped lower.
//  * pearls: the more vertical a rising pearl is, the more it's slowed each tick (a straight-up pearl dies after a few blocks;
//    a flat or lobbed one flies as before). Applies to everyone's pearls, including ones kicked up by a wind charge.
if (CFG.windLift6 === undefined) CFG.windLift6 = 1.2; if (CFG.pearlUpDrag === undefined) CFG.pearlUpDrag = true;
const WIND_VY_CAP2 = 2.05;
const _windBurstLift = windBurst;
windBurst = function (x, y, z, owner) {
  const pre = new Map(); for (const m of mobs) pre.set(m, m.vy);
  _windBurstLift(x, y, z, owner);
  for (const m of mobs) {
    const v0 = pre.get(m); if (v0 === undefined || m.dead) continue;
    const gain = m.vy - v0;
    const pc = tick - (m._pearlLand || -999) < 50 && !m.onGround;                      // pearl, then a wind charge in the air: you go much higher
    if (gain > 0.02 && pc) { m._slowFall = tick + 200; m._hang = 0; }                                   // and you float down slowly afterwards
    if (gain > 0.02) m.vy = pc ? Math.min(Math.max(v0, 2.7), v0 + gain * CFG.windLift6 * 1.25) : Math.min(Math.max(v0, WIND_VY_CAP2), v0 + gain * CFG.windLift6);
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

// remember when each mob's pearl lands, for the pearl-then-wind-charge boost above
const _gameTickPL = gameTick;
gameTick = function (...a) {
  const had = new Map(); for (const q of PEARLS) had.set(q, q.o);
  const r = _gameTickPL(...a);
  for (const [q, o] of had) if (!PEARLS.includes(q)) o._pearlLand = tick;
  return r;
};

// after a pearl + wind charge you HANG for a split second at the top of the launch (about 0.5 s), then fall normally.
// (_slowFall = the window in which the launch counts; _hang counts the ticks spent hanging.) Fall damage is capped a little after a boosted launch.
const HANG_TICKS = 10, HANG_VY = -0.06;
const _gameTickSF = gameTick;
gameTick = function (...a) {
  const t0 = tick, r = _gameTickSF(...a);
  if (tick === t0) return r;
  for (const m of mobs) {
    if (m.dead || !(m._slowFall > tick)) continue;
    if (m.onGround || m.inWater) { m._slowFall = 0; m._hang = 0; continue; }
    if (m.vy <= 0.02 && (m._hang || 0) < HANG_TICKS) { m._hang = (m._hang || 0) + 1; m.vy = Math.max(m.vy, HANG_VY); }   // the hang
    if (m.fallDistance > 6) m.fallDistance = 6 + (m.fallDistance - 6) * 0.4;
  }
  return r;
};
