// ================= NO WATER SPAWNS · NO COBWEBS =================
// 1) Nobody spawns or respawns in water: a spawn in a pond is moved to the nearest dry floor.
// 2) Cobwebs are gone (setting "Allow cobwebs", off by default): web items are taken out of every kit, bag and respawn kit.
if (CFG.allowWebs === undefined) CFG.allowWebs = false; DEF.allowWebs = false;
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
function stripWebs(m) {
  const strip = arr => { if (arr) for (let i = 0; i < arr.length; i++) if (isWeb(arr[i])) arr[i] = null; };
  strip(m.inv); strip(m.bag); if (m.kitProto) strip(m.kitProto.inv);
  if (m.held && isWeb(m.held)) setHeldVisual(m);
}
const _startGameArenaFix = startGame;
startGame = function () {
  _startGameArenaFix();
  if (!game || game.client || game.mafia) return;
  for (const m of mobs) { dryFix(m); if (!CFG.allowWebs) stripWebs(m); }
};
G.startGame = startGame;
(function () {
  for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'map'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['allowWebs', 'Allow cobwebs (off = no cobwebs in anyone\'s kit, whatever the cobweb count says)', 'tg']); break; } }
})();
buildMenu();
