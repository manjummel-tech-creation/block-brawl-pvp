// ===== jzzd-pearlhome: pearl someone and you teleport right next to them =====
// A flying pearl that passes within ~1.1 blocks of another player / bot (not just through their thin hitbox) counts as hitting them:
// it lands on the spot beside them (on the side it came from) and you teleport there, so you can follow up with a hit.
// (You still take the usual 5 pearl damage.) Applies to everyone's pearls. Setting: CFG.pearlHome (default on).
if (CFG.pearlHome === undefined) CFG.pearlHome = true; DEF.pearlHome = true;
const PH_R = 1.1;
const _gameTickPH = gameTick;
gameTick = function () {
  if (CFG.pearlHome && game && !game.over && PEARLS.length) {
    for (const q of PEARLS) {
      if (q._ph || !q.o || q.o.dead) continue;
      let best = null, bd = 1e9;
      for (const m of mobs) {
        if (m === q.o || m.dead) continue;
        const d = segDist(q.x, q.y, q.z, q.x + q.vx, q.y + q.vy, q.z + q.vz, m.x, m.y + 0.9, m.z);
        if (d <= PH_R && d < bd) { bd = d; best = m; }
      }
      if (!best) continue;
      const hl = Math.hypot(q.vx, q.vz) || 1;
      q.x = best.x - q.vx / hl * 0.85; q.z = best.z - q.vz / hl * 0.85; q.y = best.y + 0.6;        // beside them, on the side it came from
      q.vx = q.vy = q.vz = 0; q.t = 401; q._ph = true;                                              // land now
    }
  }
  return _gameTickPH.apply(this, arguments);
};
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'webFight')) || MENU[2];
  const i = sec.rows.findIndex(x => x[0] === 'webFight');
  sec.rows.splice(i + 1, 0, ['pearlHome', 'Pearl near someone = you teleport right next to them', 'tg']);
})();
buildMenu();
