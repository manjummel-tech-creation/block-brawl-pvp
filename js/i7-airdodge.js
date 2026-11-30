// ===== i7-airdodge: harder for bots to bow you while you're mid-air =====
// When a bot looses an arrow at a human who is off the ground (jumping, falling, gliding), the shot gets extra spread. Ground shots are unchanged.
// extra spread is sized so the arrow lands ~`miss`/2 blocks off (gauss() std is 0.5) at any range, never below `spread` radians
const AIRDODGE = { miss: 1.6, spread: 0.08, minAir: 2 };
const _releaseBowAD = releaseBow;
releaseBow = function (e, ...rest) {
  const n0 = arrows.length;
  const r = _releaseBowAD(e, ...rest);
  if (e.isPlayer || arrows.length === n0) return r;
  const t = e.ai && e.ai.t;
  if (!t || !t.isPlayer || t.dead) return r;
  const air = !t.onGround && !t.inWater && !t.inWeb;
  if (!air || (t._adAirT || 0) < AIRDODGE.minAir) return r;
  const a = arrows[arrows.length - 1];
  if (!a || a.shooter !== e) return r;
  const sp = Math.hypot(a.vx, a.vy, a.vz);
  const k = Math.max(AIRDODGE.spread, AIRDODGE.miss / Math.max(1, Math.hypot(t.x - e.x, t.y - e.y, t.z - e.z)));
  let dx = a.vx / sp + gauss() * k, dy = a.vy / sp + gauss() * k, dz = a.vz / sp + gauss() * k;
  const n = Math.hypot(dx, dy, dz);
  a.vx = dx / n * sp; a.vy = dy / n * sp; a.vz = dz / n * sp;
  return r;
};
// count how long each human has been airborne (ticks) so a tiny step/bump doesn't count
const _physicsTickAD = physicsTick;
physicsTick = function (e, ...rest) {
  const r = _physicsTickAD(e, ...rest);
  if (e && e.isPlayer) e._adAirT = (!e.onGround && !e.inWater && !e.inWeb) ? (e._adAirT || 0) + 1 : 0;
  return r;
};
