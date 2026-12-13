// ================= NO WATER SPAWNS =================
// 1) Nobody spawns or respawns in water: a spawn in a pond is moved to the nearest dry floor.
const wetAt = (x, y, z) => { const a = getB(x, y, z), b = getB(x, y + 1, z); return (BL[a] && BL[a].liquid) || (BL[b] && BL[b].liquid); };
function dryFix(m) {
  if (!m || !BL) return;
  const below = getB(m.x, m.y - 0.5, m.z);
  if (!wetAt(m.x, m.y, m.z) && !(BL[below] && BL[below].liquid)) return;
  for (let r = 1; r <= 16; r++) for (let a = 0; a < 16; a++) {
    const ang = a / 16 * 6.2832, x = Math.floor(m.x + Math.cos(ang) * r) + 0.5, z = Math.floor(m.z + Math.sin(ang) * r) + 0.5;
    if (x < 1 || z < 1 || x > WX - 1 || z > WZ - 1) continue;
    for (let y = Math.floor(m.y) + 4; y >= Math.floor(m.y) - 4; y--) {
      const g = getB(x, y - 1, z);
      if (!isSolid(g) || (BL[g] && BL[g].liquid) || wetAt(x, y, z)) continue;
      if (boxFree([x - 0.3, y, z - 0.3, x + 0.3, y + 1.8, z + 0.3])) { m.x = m.px = x; m.y = m.py = y; m.z = m.pz = z; m.vx = m.vy = m.vz = 0; m.fallDistance = 0; return; }
    }
  }
}
const _spawnPointDry = spawnPoint;
spawnPoint = function (m, sp) { _spawnPointDry(m, sp); dryFix(m); };
const _respawnDry = respawn;
respawn = function (m) { _respawnDry(m); dryFix(m); };

const isWeb = it => it && it.k === 'block' && it.id === B.WEB;
const _startGameArenaFix = startGame;
startGame = function () {
  _startGameArenaFix();
  if (!game || game.client || game.mafia) return;
  for (const m of mobs) { dryFix(m); }
};
G.startGame = startGame;
