// ===== k1-shieldboom: shields block explosions; bots' swords hit softer =====
//  * A raised shield facing an explosion (TNT cart, orbital strike, crystal, TNT...) takes the damage for you, but you still get knocked back,
//    and it costs 2 durability (shields have 30 in duels and in the dungeon).
//  * Bots' sword hits do 65% of what they did (on top of the global "Sword damage" setting).
let _blast = null;
const _explodeSB = explode;
explode = function (x, y, z, by, power) { _blast = { x, z, t: tick }; return _explodeSB.apply(this, arguments); };
if (typeof cartDetonate === 'function') { const _cartSB = cartDetonate; cartDetonate = function (c) { _blast = { x: c.x, z: c.z, t: tick }; return _cartSB.apply(this, arguments); }; }
const _hurtSB = hurt;
hurt = function (t, amount, src) {
  if (src && src.kind === 'explosion' && _blast && _blast.t === tick && game && !game.over && isBlocking(t) && frontal(t, _blast.x, _blast.z)) {
    if (t._sbTick !== tick) {
      t._sbTick = tick;
      sfx('shieldBlock', t.x, t.y, t.z);
      burst(t.x - Math.sin(t.yaw * DEG) * 0.5, t.y + 1.1, t.z + Math.cos(t.yaw * DEG) * 0.5, 10, ['#c8a060', '#dddddd', '#ffcc66'], 2.5, 0.4, 0.07, 6);
      if (shieldDuelOn()) { t.shieldHits = (t.shieldHits || 0) + 2; if (t.shieldHits >= SHIELD_HITS) breakShield(t, src.att || null); }
    }
    return false;                                         // no damage (the blast's knockback still happens)
  }
  return _hurtSB(t, amount, src);
};
CFG.botSwordMult = 0.65;
const _dealDamageK1 = dealDamage;
dealDamage = function (t, amt, src) {
  if (src && src.kind === 'melee' && src.att && src.att !== player && src.att.held && src.att.held.k === 'sword') amt *= CFG.botSwordMult;
  return _dealDamageK1(t, amt, src);
};
