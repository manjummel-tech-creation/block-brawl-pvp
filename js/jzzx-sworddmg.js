// ===== jzzx-sworddmg: swords do less damage (everyone's, in every mode) =====
// Only SWORD melee hits are scaled (not maces, axes, spears, arrows, explosions). Menu: Match -> "Sword damage" (default 75%).
if (CFG.swordDmg === undefined) CFG.swordDmg = 0.75; DEF.swordDmg = 0.75;
const _dealDamageSD = dealDamage;
dealDamage = function (t, amt, src) {
  if (CFG.swordDmg !== 1 && src && src.kind === 'melee' && src.att && src.att.held && src.att.held.k === 'sword') amt *= CFG.swordDmg;
  return _dealDamageSD(t, amt, src);
};
(function () {
  const rows = MENU[0].rows, i = rows.findIndex(x => x[0] === 'kbPreset');
  const row = ['swordDmg', 'Sword damage (swords only: maces, axes, arrows unchanged)', 'ch', [[1, '100% (vanilla)'], [0.85, '85%'], [0.75, '75% (default)'], [0.6, '60%'], [0.45, '45%']]];
  if (!rows.some(x => x[0] === 'swordDmg')) rows.splice(i >= 0 ? i + 1 : rows.length, 0, row);
})();
buildMenu();
