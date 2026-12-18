// ===== 21-meleecap: no melee hit (axe / sword / fists, not the mace) can do more than 12 damage (6 hearts) before armour. =====
// This file loads right after the core combat code, so it is the innermost damage wrapper: it sees the number AFTER every
// multiplier added by later files (axe damage x crit x1.3 x hit-balance x1.45 x crit-streak up to x1.75 ...). CFG.meleeCap changes it.
if (CFG.meleeCap === undefined) CFG.meleeCap = 12;
const _dealDamageMC = dealDamage;
dealDamage = function (t, amt, src) {
  if (src && src.kind === 'melee' && src.att && !(src.att.held && src.att.held.k === 'mace') && amt > CFG.meleeCap) amt = CFG.meleeCap;
  return _dealDamageMC(t, amt, src);
};
