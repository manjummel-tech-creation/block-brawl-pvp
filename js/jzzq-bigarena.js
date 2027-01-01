// ===== jzzq-bigarena: bigger, more spacious arenas =====
// The normal arenas (Arena 48, Plains 64-72, Cave / Nether / Snowy Peaks / Canyon 64) are made bigger when a match starts: the map is
// padded all the way round with mirrored copies of its own ground (hills, ponds, cover, trees), the boundary wall moves out to the new
// edge, and everyone's spawn ring spreads out with it. "Big" = x1.5 (about 2.2x the area), "Huge" = x2 (4x the area).
// Not used for Sky Bridges (void islands), the Big House, the Dungeon, the huge worlds, or online matches (so everyone gets identical maps).
// Setting: Match -> "Arena size" (default Big).
if (CFG.arenaSize === undefined) CFG.arenaSize = 'normal'; DEF.arenaSize = 'normal';
if (!CFG._arenaNormal) { CFG.arenaSize = 'normal'; CFG._arenaNormal = 1; try { saveCfg(); } catch (e) {} }   // one-time: back to the original arena size (Big / Huge are still in the menu)
const ARX = { pending: false };
function arxExpand() {
  const f = { normal: 1, big: 1.5, huge: 2 }[CFG.arenaSize] || 1; if (f <= 1) return;
  if (['bridges', 'house', 'dungeon'].includes(CFG.map) || WX > 96 || WZ > 96) return;
  const oW = world, oWX = WX, oWY = WY, oWZ = WZ, oY = YOFF, oSp = spawns, layers = oWY + oY;
  const PXs = Math.round((f - 1) * oWX / 2), PZs = Math.round((f - 1) * oWZ / 2), nWX = oWX + 2 * PXs, nWZ = oWZ + 2 * PZs;
  const nw = new Uint8Array(nWX * layers * nWZ);
  const map = (n, P, W) => { const N = W + 2 * P; if (n <= 0 || n >= N - 1) return 0; const L = W - 2, r = (((n - P - 1) % (2 * L)) + 2 * L) % (2 * L); return 1 + (r < L ? r : 2 * L - 1 - r); };   // ping-pong over the old interior; the very edge = the old wall
  const mx = new Int16Array(nWX), mz = new Int16Array(nWZ);
  for (let x = 0; x < nWX; x++) mx[x] = map(x, PXs, oWX);
  for (let z = 0; z < nWZ; z++) mz[z] = map(z, PZs, oWZ);
  for (let y = 0; y < layers; y++) for (let z = 0; z < nWZ; z++) { const so = (y * oWZ + mz[z]) * oWX, dO = (y * nWZ + z) * nWX; for (let x = 0; x < nWX; x++) nw[dO + x] = oW[so + mx[x]]; }
  world = nw; WX = nWX; WZ = nWZ;
  const sx = nWX / oWX, sz = nWZ / oWZ, ns = oSp.map(p => [nWX / 2 + (p[0] - oWX / 2) * sx, p[1], nWZ / 2 + (p[2] - oWZ / 2) * sz]);
  for (const k of Object.keys(oSp)) if (isNaN(+k)) ns[k] = oSp[k];
  spawns = ns;
}
const _startGameARX = startGame;
startGame = function (...a) {
  ARX.pending = !(typeof NET !== 'undefined' && NET.role) && CFG.mode !== 'dungeon';
  try { return _startGameARX(...a); } finally { ARX.pending = false; }
};
G.startGame = startGame;
const _rebuildAllARX = rebuildAll;
rebuildAll = function () {
  if (ARX.pending) { ARX.pending = false; try { arxExpand(); } catch (e) { console.error('arena expand failed', e); } }
  return _rebuildAllARX();
};
(function () {
  const rows = MENU[0].rows, i = rows.findIndex(x => x[0] === 'map');
  if (!rows.some(x => x[0] === 'arenaSize')) rows.splice(i + 1, 0, ['arenaSize', 'Arena size', 'ch', [['normal', 'Normal'], ['big', 'Big (x1.5)'], ['huge', 'Huge (x2)']]]);
})();
buildMenu();
