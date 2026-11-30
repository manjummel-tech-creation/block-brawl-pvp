// ===== j8-kbevery: every hit knocks back (unless the one hit jump-resets) =====
// Measured before: ~1 in 5 hits barely moved the target. The push was applied, but (a) a target already running
// at you just had its speed reduced to ~0, and (b) walking forward ate the rest of the push within 1-2 ticks.
// Now, for every melee hit that lands (you on bots, bots on you, bots on bots):
//  - right after the hit the target is moving AWAY from the attacker at least KBE.min blocks/tick
//  - for the next 3 ticks that push can't be walked/sprinted out of (it fades like normal friction: x0.6 per tick)
//  - a jump reset (jumping just before or within 4 ticks after the hit) still cuts it, as before (i2): enforcement stops
// Mace smashes are left alone (j7 launches the victim). Netherite's knockback resistance still reduces it.
if (CFG.kbEvery === undefined) CFG.kbEvery = true;
const KBE = { min: 0.32, hold: 3, fade: 0.6 };   // min is at the default 20% knockback setting; scales with it
const _attackKbEvery = attack;
attack = function (a, t, reach) {
  const smash = a && a.held && a.held.k === 'mace' && !a.onGround && a.fallDistance > 1.5;
  const r = _attackKbEvery(a, t, reach);
  if (!r || !CFG.kbEvery || smash || !t || t.dead || t.inWater || (game && game.mafia && !t.isPlayer && !a.isPlayer)) return r;
  let ux = t.x - a.x, uz = t.z - a.z, d = Math.hypot(ux, uz);
  if (d < 0.05) { const yr = a.yaw * DEG; ux = -Math.sin(yr); uz = Math.cos(yr); d = 1; }
  ux /= d; uz /= d;
  const min = KBE.min * (typeof kbK === 'function' ? kbK() / 0.2 : 1) * (1 - (t.kbRes || 0));
  t._kbE = { t0: tick, ux, uz, min };
  if (!(t.jumpResetDone && t._jrHitT === tick)) kbFloor(t, min);
  return r;
};
function kbFloor(t, floor) {
  const E = t._kbE, proj = t.vx * E.ux + t.vz * E.uz;
  if (proj < floor) { t.vx += (floor - proj) * E.ux; t.vz += (floor - proj) * E.uz; }
}
const _physicsTickKbEvery = physicsTick;
physicsTick = function (e, ...rest) {
  const r = _physicsTickKbEvery(e, ...rest);
  const E = e && e._kbE;
  if (E) {
    const k = tick - E.t0;
    if (k > KBE.hold || e.dead || e.inWater || (e.jumpResetDone && (e._jrHitT || -1) >= E.t0)) e._kbE = null;   // jump reset = they keep control
    else if (k >= 0) kbFloor(e, E.min * Math.pow(KBE.fade, k + 1));
  }
  return r;
};
