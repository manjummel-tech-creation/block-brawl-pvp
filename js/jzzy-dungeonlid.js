// ===== jzzy-dungeonlid: nobody (and no pearl) gets above the dungeon's roof =====
// Pearls that fly over the roof are removed (wasted) and anyone who ends up above the ceiling is put back where they last were inside.
const _gameTickLid = gameTick;
gameTick = function () {
  _gameTickLid();
  if (typeof DNG === 'undefined' || !DNG || !game || typeof DG === 'undefined') return;
  const top = DG.G + DG.H;                                     // ceiling height (rock above)
  for (let i = PEARLS.length - 1; i >= 0; i--) {
    const q = PEARLS[i];
    if (q.y > top + 0.5) { scene.remove(q.m); PEARLS.splice(i, 1); if (q.o === player) feed('Your pearl hit the ceiling.', '#aaaaaa'); }
  }
  for (const m of mobs) {
    if (m.dead) continue;
    if (m.y <= top - 2) { m._lidX = m.x; m._lidY = m.y; m._lidZ = m.z; continue; }
    if (m.y > top - 0.5 && m._lidX !== undefined) { m.x = m._lidX; m.y = m._lidY; m.z = m._lidZ; m.vx = m.vy = m.vz = 0; m.fallDistance = 0; }
  }
};
