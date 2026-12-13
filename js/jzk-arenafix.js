// ================= NO WATER SPAWNS · NO COBWEBS · COVER BLOCKS IN THE ARENA =================
// 1) Nobody spawns or respawns in water: a spawn in a pond is moved to the nearest dry floor.
// 2) Cobwebs are gone (setting "Allow cobwebs", off by default): web items are taken out of every kit, bag and respawn kit.
// 3) The arena starts with cover already placed: a handful of pillars and short walls of stone/cobble/planks standing on dry ground,
//    away from the spawns (setting "Cover blocks", on by default; not on the bridges / house maps).
if (CFG.allowWebs === undefined) CFG.allowWebs = false; DEF.allowWebs = false;
if (CFG.coverBlocks === undefined) CFG.coverBlocks = true; DEF.coverBlocks = true;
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
const COVER_SKIP = ['bridges', 'house'];
function placeCover() {
  const sp = spawns || [], pts = [];
  for (const m of mobs) pts.push([m.x, m.z]); for (const s of sp) pts.push([s[0], s[2]]);
  const far = (x, z, r) => pts.every(([px, pz]) => Math.hypot(px - x, pz - z) > r);
  const MAT = [B.COBBLE, B.STONE, B.PLANKS, B.COBBLE];
  const solidGround = (x, z) => { const y = topY(x, z); if (y < 0) return -1; const g = getB(x, y - 1, z); return (isSolid(g) && !(BL[g] && BL[g].liquid) && g !== B.ICE && getB(x, y, z) === 0) ? y : -1; };
  let made = 0;
  for (let tries = 0; tries < 80 && made < 12; tries++) {
    const x0 = 5 + Math.floor(Math.random() * (WX - 10)), z0 = 5 + Math.floor(Math.random() * (WZ - 10));
    const wall = Math.random() < 0.5, len = wall ? 3 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 2);
    const alongX = Math.random() < 0.5, h = wall ? 2 : 2 + Math.floor(Math.random() * 2), mat = MAT[Math.floor(Math.random() * MAT.length)];
    const cells = [];
    for (let i = 0; i < len; i++) for (let j = 0; j < (wall ? 1 : len); j++) cells.push(wall ? (alongX ? [x0 + i, z0] : [x0, z0 + i]) : [x0 + i, z0 + j]);
    const y0 = solidGround(cells[0][0], cells[0][1]); if (y0 < 0) continue;
    if (!cells.every(([x, z]) => x < WX - 2 && z < WZ - 2 && solidGround(x, z) === y0 && far(x + 0.5, z + 0.5, 5))) continue;
    for (const [x, z] of cells) for (let k = 0; k < h; k++) setB(x, y0 + k, z, mat);
    made++;
  }
  return made;
}
const _startGameArenaFix = startGame;
startGame = function () {
  _startGameArenaFix();
  if (!game || game.client || game.mafia) return;
  for (const m of mobs) { dryFix(m); if (!CFG.allowWebs) stripWebs(m); }
  if (CFG.coverBlocks && !COVER_SKIP.includes(CFG.map)) placeCover();
};
G.startGame = startGame;
(function () {
  for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'map'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['coverBlocks', 'Cover blocks (pillars & walls pre-placed in the arena)', 'tg'], ['allowWebs', 'Allow cobwebs (off = no cobwebs in anyone\'s kit, whatever the cobweb count says)', 'tg']); break; } }
})();
buildMenu();
