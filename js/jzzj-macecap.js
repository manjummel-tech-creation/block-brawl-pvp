// ===== jzzj-macecap: a bot's mace smash can't one-shot you, and a low "tower" drop can't do big damage =====
// Bots sometimes pillar up 3 blocks, drop on you and smash. Smash damage grows with the fall, but stacked bonuses (armour-less kits, punish /
// level bonuses) could still delete you from full health. Now a single mace smash from a BOT on you is capped:
//   - fall of 5 blocks or less (a self-built tower, a small hop): at most 7 damage (3.5 hearts),
//   - any other smash (real wind-charge dives): at most 12 (6 hearts), and never more than 60% of your max health.
// Real high dives still hurt a lot, they just don't one-shot a healthy player. Setting: CFG.botMaceCap (default on).
if (CFG.botMaceCap === undefined) CFG.botMaceCap = true; DEF.botMaceCap = true;
const _dealDamageCap = dealDamage;
dealDamage = function (t, amt, src) {
  const a = src && src.att;
  if (CFG.botMaceCap && t && t.isPlayer && a && !a.isPlayer && src.kind === 'melee' && a.held && a.held.k === 'mace' && (a.fallDistance > 1.5 || (typeof maceHeight === 'function' && maceHeight(a) > 1.5))) {
    const h = typeof maceHeight === 'function' ? maceHeight(a) : a.fallDistance, cap = h <= 5 ? 7 : Math.min(12, (t.maxHealth || 20) * 0.6);
    if (amt > cap) amt = cap;
  }
  return _dealDamageCap(t, amt, src);
};
