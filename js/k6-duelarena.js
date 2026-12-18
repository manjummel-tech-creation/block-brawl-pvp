// ===== k6-duelarena: the Duel 1v1 mode plays in a smaller arena =====
// Right after the map is generated, a tall brick wall goes up around a square (CFG.duelHalf blocks from the middle, default 13 -> 26x26 inside)
// and any spawn outside it is moved in onto the ground. Duel mode only (not the dungeon / FFA / teams / Sky Bridges).
if (CFG.duelHalf === undefined) CFG.duelHalf = 13;
let _duelSqueeze = false;
const _startGameDA = startGame;
startGame = function (...a) {
  _duelSqueeze = CFG.mode === 'duel' && CFG.map !== 'bridges';
  const sz = CFG.arenaSize; if (_duelSqueeze) CFG.arenaSize = 'normal';                        // no 'Big / Huge' padding in duels (the saved setting is put back after)
  try { return _startGameDA.apply(this, a); } finally { _duelSqueeze = false; CFG.arenaSize = sz; }
};
const _rebuildAllDA = rebuildAll;
rebuildAll = function (...a) {
  if (_duelSqueeze) {
    _duelSqueeze = false;
    const cx = WX / 2, cz = WZ / 2, h = Math.min(CFG.duelHalf, Math.floor(Math.min(WX, WZ) / 2) - 2);
    for (let x = 0; x < WX; x++) for (let z = 0; z < WZ; z++) {
      const d = Math.max(Math.abs(x + 0.5 - cx), Math.abs(z + 0.5 - cz));
      if (d >= h && d < h + 1) for (let y = 1; y < WY; y++) rawSet(x, y, z, B.BRICK);
    }
    for (const s of spawns) {
      const dx = s[0] - cx, dz = s[2] - cz, d = Math.max(Math.abs(dx), Math.abs(dz)), lim = h - 3;
      if (d <= lim) continue;
      const k = lim / d, nx = cx + dx * k, nz = cz + dz * k;
      let y = s[1];
      for (let yy = WY - 3; yy >= 1; yy--) { const fx = Math.floor(nx), fz = Math.floor(nz); if (getB(fx, yy, fz) && !getB(fx, yy + 1, fz) && !getB(fx, yy + 2, fz)) { y = yy + 1.01; break; } }
      s[0] = nx; s[1] = y; s[2] = nz;
    }
  }
  return _rebuildAllDA.apply(this, a);
};
