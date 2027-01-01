// ===== jzzx-sworddmg: swords do less damage (everyone's, in every mode) =====
// Only SWORD melee hits are scaled (not maces, axes, spears, arrows, explosions). Menu: Match -> "Sword damage" (default 40%).
if (CFG.swordMult === undefined) CFG.swordMult = 0.4; DEF.swordMult = 0.4;
const _dealDamageSD = dealDamage;
dealDamage = function (t, amt, src) {
  if (CFG.swordMult !== 1 && src && src.kind === 'melee' && src.att && src.att.held && src.att.held.k === 'sword') amt *= CFG.swordMult;
  return _dealDamageSD(t, amt, src);
};
(function () {
  const rows = MENU[0].rows, i = rows.findIndex(x => x[0] === 'kbPreset');
  const row = ['swordMult', 'Sword damage (swords only: maces, axes, arrows unchanged)', 'ch', [[1, '100% (vanilla)'], [0.75, '75%'], [0.55, '55%'], [0.4, '40% (default)'], [0.3, '30%'], [0.2, '20%']]];
  if (!rows.some(x => x[0] === 'swordMult')) rows.splice(i >= 0 ? i + 1 : rows.length, 0, row);
})();
buildMenu();
