// ===== jm-lava: real lava everywhere, that looks like lava and flows (slower than water) =====
// 1) Lava gets its own block number (70) and texture slot (64). It used to be block 34 / texture 39, which the Mafia files
//    reuse for their chest, so in the Mafia builds (and Explore) poured lava turned into a glitchy half-chest block.
// 2) A brighter molten texture: orange with yellow-hot veins and a few dark crust flecks.
// 3) Lava flows like the water does (j0), but slower and shorter, like Minecraft: one ring every 1.5 s (water: 0.5 s),
//    3 blocks out (water: 5), lower with each ring, falls over edges and spreads again, dries up ring by ring when the
//    source is scooped. Where flowing lava meets water it still hardens (cobblestone / obsidian). Map lava (lakes,
//    ravines) is source lava and only starts flowing if something next to it changes.
(function () {
  srand(4343);
  const f = []; for (let i = 0; i < 256; i++) f.push(rnd());
  makeTile2(64, (x, y) => {
    const v = (Math.sin(x * 0.8 + y * 0.35) + Math.cos(y * 0.9 - x * 0.45)) * 0.22 + f[y * 16 + x] * 0.45 + 0.3;
    if (v > 0.86) return [255, 236, 120, 255];                     // white-hot
    if (v > 0.68) return [255, 178, 40, 255];                      // yellow
    if (v > 0.42) return [244, 108, 14, 255];                      // orange
    if (v > 0.2) return [206, 62, 8, 255];                         // red-orange
    return [120, 26, 6, 255];                                      // crust
  });
  const old = BL[B.LAVA] || {};
  defB(70, 'Lava', [64, 64, 64], -1, null, { solid: false, opaque: false, liquid: true, drop: 0, color: '#ff7a14', friction: old.friction || 0.6 });
  B.LAVA = 70;
  atlasTex.needsUpdate = true;
})();

const LFLOW = { range: 3, every: 30, maxCells: 3000 };
const LLVL = new Map();                // "x,y,z" -> 0 (falling) or 1..3 (flowing). Lava NOT in here is source lava.
let LACT = new Set(), _lfApplying = false;
const isLava = (x, y, z) => getB(x, y, z) === B.LAVA;
const lReplace = id => id === 0 || id === B.WEB || (typeof PLANTS !== 'undefined' && PLANTS.has(id));
function lLevel(x, y, z) { const v = LLVL.get(wkey(x, y, z)); return v === undefined ? 0 : v; }
function lHeight(x, y, z) { if (isLava(x, y + 1, z)) return 1; const v = LLVL.get(wkey(x, y, z)); return v ? 0.875 - v * 0.2 : 0.875; }
function lCanSpread(x, y, z) { const below = getB(x, y - 1, z); if (below === 255) return true; if (lReplace(below)) return false; return below !== B.LAVA || !LLVL.has(wkey(x, y - 1, z)); }
function lActivate(x, y, z) { LACT.add(wkey(x, y, z)); for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) LACT.add(wkey(x + a, y + b, z + c)); }
function lOwnerNear(x, y, z) { for (const [a, b, c] of [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) { const o = lavaOwner.get(wkey(x + a, y + b, z + c)); if (o) return o; } return null; }
function lSet(x, y, z, lvl) {
  const k = wkey(x, y, z);
  _lfApplying = true;
  try {
    if (lvl === null) { LLVL.delete(k); lavaFlowCells.delete(k); lavaOwner.delete(k); if (isLava(x, y, z)) setB(x, y, z, 0); }
    else { const o = lOwnerNear(x, y, z); if (!isLava(x, y, z)) setB(x, y, z, B.LAVA); LLVL.set(k, lvl); lavaFlowCells.add(k); if (o) lavaOwner.set(k, o); }
  } finally { _lfApplying = false; }
  markDirty(x, z); markDirty(x - 1, z); markDirty(x + 1, z); markDirty(x, z - 1); markDirty(x, z + 1);
  lActivate(x, y, z);
}
function lavaStep() {
  if (!LACT.size) return;
  const cells = LACT; LACT = new Set();
  const changes = [], seen = new Set();
  for (const k of cells) {
    const p = k.split(','), x = +p[0], y = +p[1], z = +p[2];
    if (isLava(x, y, z)) {
      if (LLVL.has(k)) {
        let want = null; const cur = LLVL.get(k);
        if (isLava(x, y + 1, z)) want = 0;
        else if (cur > 0) {
          let best = 99;
          for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (!isLava(x + a, y, z + c) || !lCanSpread(x + a, y, z + c)) continue;
            const l = lLevel(x + a, y, z + c); if (l < cur && l + 1 < best) best = l + 1;
          }
          if (best <= LFLOW.range) want = best;
        }
        if (want !== LLVL.get(k)) { changes.push([x, y, z, want]); seen.add(k); continue; }
      }
      const l = lLevel(x, y, z), below = getB(x, y - 1, z);
      if (lReplace(below) && below !== 255) { const bk = wkey(x, y - 1, z); if (!seen.has(bk)) { changes.push([x, y - 1, z, 0]); seen.add(bk); } continue; }
      if (!lCanSpread(x, y, z) || l >= LFLOW.range) continue;
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + a, nz = z + c, nk = wkey(nx, y, nz), nid = getB(nx, y, nz);
        if (nid === 255 || seen.has(nk)) continue;
        if (lReplace(nid)) { changes.push([nx, y, nz, l + 1]); seen.add(nk); }
        else if (nid === B.LAVA && LLVL.has(nk) && LLVL.get(nk) > l + 1) { changes.push([nx, y, nz, l + 1]); seen.add(nk); }
      }
    } else if (LLVL.has(k)) { LLVL.delete(k); lavaFlowCells.delete(k); }
  }
  if (LLVL.size > LFLOW.maxCells) for (let i = changes.length - 1; i >= 0; i--) if (changes[i][3] !== null && !LLVL.has(wkey(changes[i][0], changes[i][1], changes[i][2]))) changes.splice(i, 1);
  for (const [x, y, z, l] of changes) { if (l !== null && !isLava(x, y, z) && !lReplace(getB(x, y, z))) continue; lSet(x, y, z, l); }
  if (changes.length && typeof quenchLava === 'function') quenchLava();
}
// pouring: let the old code place it (owner, sounds, water contact), then take back its instant spread and flow instead
const _placeLavaFlow = placeLava;
placeLava = function (x, y, z, owner) {
  const r = _placeLavaFlow(x, y, z, owner);
  if (!r) return r;
  const k = wkey(x, y, z), flows = lavaFlows.get(k);
  if (flows) {
    _lfApplying = true;
    try { for (const [a, b, c] of flows) { const fk = wkey(a, b, c); if (lavaFlowCells.has(fk) && !LLVL.has(fk) && isLava(a, b, c)) { lavaFlowCells.delete(fk); lavaOwner.delete(fk); setB(a, b, c, 0); } } }
    finally { _lfApplying = false; }
    lavaFlows.delete(k);
  }
  if (isLava(x, y, z)) { LLVL.delete(k); lavaFlowCells.delete(k); lActivate(x, y, z); }
  return r;
};
const _setBLavaFlow = setB;
setB = function (x, y, z, id) {
  const r = _setBLavaFlow(x, y, z, id);
  if (r && !_lfApplying && state === 'play') {
    const k = wkey(x, y, z);
    if (id !== B.LAVA && LLVL.has(k)) { LLVL.delete(k); lavaFlowCells.delete(k); }
    if (id === B.LAVA && !lavaFlowCells.has(k)) LLVL.delete(k);
    lActivate(x, y, z);
  }
  return r;
};
let _lfT = 0;
const _gameTickLavaFlow = gameTick;
gameTick = function (...a) {
  const t0 = tick, r = _gameTickLavaFlow(...a);
  if (!game || tick === t0 || (typeof NET !== 'undefined' && NET.role === 'client')) return r;
  if (++_lfT % LFLOW.every === 0) lavaStep();
  return r;
};
const _startGameLavaFlow = startGame;
startGame = function (...a) { LLVL.clear(); LACT = new Set(); return _startGameLavaFlow(...a); };
G.startGame = startGame;
// lower lava looks lower (same corner smoothing as water)
const _quadLavaFlow = quad;
quad = function (g, x, y, z, F, tile, sh, yTop) {
  const n0 = g.p.length;
  _quadLavaFlow(g, x, y, z, F, tile, sh, yTop);
  if (yTop === undefined || yTop === 1 || !LLVL.size || getB(x, y, z) !== B.LAVA) return;
  for (let k = 0; k < 4; k++) {
    const c = F.c[k]; if (c[1] !== 1) continue;
    let s = 0, n = 0, full = false;
    for (const ox of [c[0] - 1, c[0]]) for (const oz of [c[2] - 1, c[2]]) {
      const cx = x + ox, cz = z + oz; if (!isLava(cx, y, cz)) continue;
      const h = lHeight(cx, y, cz); if (h >= 1) { full = true; break; } s += h; n++;
    }
    g.p[n0 + k * 3 + 1] = y + (full ? 1 : n ? s / n : yTop);
  }
};
// ---- water and lava: only the blocks that actually touch harden ----
// Pour water into lava and that lava block turns into cobblestone. Pour it onto or beside lava and every lava block
// touching the water turns into cobblestone. As the water then flows, each lava block it runs into hardens too.
// The rest of a lava lake or vein that the water never reaches stays lava.
function quenchLavaAt(x, y, z) {
  if (getB(x, y, z) !== B.LAVA) return false;
  const k = x + ',' + y + ',' + z;
  _lfApplying = true;
  try { setB(x, y, z, B.COBBLE); } finally { _lfApplying = false; }
  LLVL.delete(k); lavaFlowCells.delete(k); lavaOwner.delete(k); lavaFlows.delete(k);
  burst(x + 0.5, y + 1, z + 0.5, 6, ['#dddddd', '#aaaaaa'], 1.1, 0.8, 0.1, -2);
  return true;
}
const LAVA_SIDES = [[0, -1, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
function quenchTouching(x, y, z) {                                   // lava next to a water block at x,y,z
  let n = 0;
  for (const [a, b, c] of LAVA_SIDES) if (quenchLavaAt(x + a, y + b, z + c)) n++;
  return n;
}
const _placeWaterQuench = placeWater;
placeWater = function (x, y, z) {
  if (B.LAVA && getB(x, y, z) === B.LAVA) { quenchLavaAt(x, y, z); sfx('splash', x + 0.5, y + 0.5, z + 0.5, 0.7); return true; }   // poured straight into it
  const n = B.LAVA ? quenchTouching(x, y, z) : 0;                                                                                 // onto it / beside it
  if (n) sfx('splash', x + 0.5, y + 0.5, z + 0.5, 0.7);
  return _placeWaterQuench(x, y, z);
};
// flowing water that runs into lava hardens just the lava it touches
const _wSetQuench = wSet;
wSet = function (x, y, z, lvl) {
  const r = _wSetQuench(x, y, z, lvl);
  if (lvl !== null && B.LAVA && getB(x, y, z) === B.WATER && quenchTouching(x, y, z)) sfx('splash', x + 0.5, y + 0.5, z + 0.5, 0.4);
  return r;
};
