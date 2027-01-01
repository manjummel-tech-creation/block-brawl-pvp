// ===== jzz-hitfall: get launched BY someone else -> you take fall damage =====
// Being hit by a wind charge burst, or launched up by a mace / combo hit, used to give you "no fall damage until you land".
// Now that only protects whoever fired their OWN wind charge (the mace-combo bounce stays safe). Anyone launched by an ENEMY keeps
// their fall distance and takes normal fall damage when they land. Applies to you and to bots.
// Setting: CFG.hitFall (default on).
if (CFG.hitFall === undefined) CFG.hitFall = true; DEF.hitFall = true;
const _windBurstHF = windBurst;
windBurst = function (x, y, z, owner) {
  const pre = new Map(); for (const m of mobs) if (!m.dead) pre.set(m, m.fallDistance || 0);
  _windBurstHF(x, y, z, owner);
  if (!CFG.hitFall) return;
  for (const m of mobs) {
    if (m.dead || m === owner || !pre.has(m)) continue;
    if (Math.hypot(m.x - x, m.y + 0.9 - y, m.z - z) > 2.5) continue;
    m.windSafe = false; m.fallDistance = Math.max(m.fallDistance || 0, pre.get(m));
  }
};
const _launchVictimHF = launchVictim;
launchVictim = function (a, t, dmg) {
  const fd = t.fallDistance || 0;
  _launchVictimHF(a, t, dmg);
  if (CFG.hitFall && a !== t) { t.windSafe = false; t.fallDistance = Math.max(t.fallDistance || 0, fd); }
};
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'swingFix')) || MENU[2];
  const i = sec.rows.findIndex(x => x[0] === 'swingFix');
  sec.rows.splice(i + 1, 0, ['hitFall', 'Fall damage after being launched by a wind charge / mace hit', 'tg']);
})();
buildMenu();
