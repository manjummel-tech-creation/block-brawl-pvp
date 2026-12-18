// ================= BOTS CAN'T SWING WHILE AIRBORNE · FAST REGEN NEEDS A FULL HUNGER BAR =================
// 1) Bots can't land sword/axe/fist hits while they're off the ground (jumping, falling, knocked up) - it looked wrong and wrecked fights.
//    The mace is the exception (that's what dives are), and so are water / cobweb (you can't stand in those).
// 2) The fast saturation heal (1 HP per 0.5 s) only happens with a full hunger bar (20 food), like Minecraft. Below that you only get the slow regen.
const _attackAirHit = attack;
attack = function (a, t, reach) {
  if (a && !a.isPlayer && !a.onGround && !a.inWater && !a.inWeb && a.held && a.held.k !== 'mace' && !(a._spearUntil >= tick)) return false;
  return _attackAirHit(a, t, reach);
};
const _tickHealthSat = tickHealth;
tickHealth = function (e) {
  if (e.isPlayer && typeof hungerOn === 'function' && hungerOn(e) && e.food !== undefined && e.food < 20 && e.saturation > 0) {
    const s = e.saturation; e.saturation = 0;
    try { _tickHealthSat(e); } finally { e.saturation = s; }
    return;
  }
  _tickHealthSat(e);
};
