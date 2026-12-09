// ===== j0-waterflow: water spreads like Minecraft (5 blocks), gets lower as it spreads, and drains when the source is gone =====
// - A poured source spreads one ring every 10 ticks (0.5 s), up to 5 blocks out. Each ring sits lower than the last,
//   and the surface slopes smoothly between them.
// - It falls straight down over edges and spreads again where it lands.
// - Take the source away (scoop it up) and the flowing water dries up ring by ring, the same speed it spread.
// - Flowing water washes away cobwebs and flowers it runs into, and still hardens lava it touches.
// Natural water from the map counts as source water. It only starts flowing if something next to it changes
// (break the bank of a lake and it pours out, like MC).
const WFLOW = { range: 5, every: 8, maxCells: 6000 };   // every: ticks per ring (8 = 0.4 s; was 10 = 0.5 s, nudged faster on request)
const WLVL = new Map();                // "x,y,z" -> 0 (falling) or 1..5 (flowing). Water NOT in here is source water.
let WACT = new Set();                  // cells to re-check on the next flow step
let _wfApplying = false;
const wkey = (x, y, z) => x + ',' + y + ',' + z;
const wReplace = id => id === 0 || id === B.WEB || (typeof PLANTS !== 'undefined' && PLANTS.has(id));
const isWater = (x, y, z) => getB(x, y, z) === B.WATER;
function wLevel(x, y, z) { const v = WLVL.get(wkey(x, y, z)); return v === undefined ? 0 : v; }      // source = 0
function wHeight(x, y, z) { if (isWater(x, y + 1, z)) return 1; const v = WLVL.get(wkey(x, y, z)); return v ? 0.875 - v * 0.14 : 0.875; }
// can water in this cell spread sideways? (not while it can still fall)
function wCanSpread(x, y, z) { const below = getB(x, y - 1, z); if (below === 255) return true; if (wReplace(below)) return false; return below !== B.WATER || !WLVL.has(wkey(x, y - 1, z)); }
function wActivate(x, y, z) { WACT.add(wkey(x, y, z)); for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) WACT.add(wkey(x + a, y + b, z + c)); }
function wSet(x, y, z, lvl) {          // lvl null = remove flowing water
  const k = wkey(x, y, z);
  _wfApplying = true;
  try {
    if (lvl === null) { WLVL.delete(k); flowCells.delete(k); if (isWater(x, y, z)) setB(x, y, z, 0); }
    else { if (!isWater(x, y, z)) setB(x, y, z, B.WATER); WLVL.set(k, lvl); flowCells.add(k); }
  } finally { _wfApplying = false; }
  markDirty(x, z); markDirty(x - 1, z); markDirty(x + 1, z); markDirty(x, z - 1); markDirty(x, z + 1);   // neighbours' slopes change too
  wActivate(x, y, z);
}
function waterStep() {
  if (!WACT.size) return;
  const cells = WACT; WACT = new Set();
  const changes = [];                                   // [x, y, z, level|null]
  const seen = new Set();
  for (const k of cells) {
    const p = k.split(','), x = +p[0], y = +p[1], z = +p[2];
    const id = getB(x, y, z);
    if (id === B.WATER) {
      if (WLVL.has(k)) {                                 // flowing water: is it still fed?
        let want = null;
        const cur = WLVL.get(k);
        if (isWater(x, y + 1, z)) want = 0;              // water above → falling column
        else if (cur > 0) {                              // flowing: only fed from a neighbour closer to the source (so it drains ring by ring)
          let best = 99;
          for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (!isWater(x + a, y, z + c) || !wCanSpread(x + a, y, z + c)) continue;
            const l = wLevel(x + a, y, z + c); if (l < cur && l + 1 < best) best = l + 1;
          }
          if (best <= WFLOW.range) want = best;
        }                                                // falling water with nothing above it dries up
        if (want !== WLVL.get(k)) { changes.push([x, y, z, want]); seen.add(k); continue; }
      }
      // spread from this cell
      const l = wLevel(x, y, z);
      const below = getB(x, y - 1, z);
      if (wReplace(below) && below !== 255) { const bk = wkey(x, y - 1, z); if (!seen.has(bk)) { changes.push([x, y - 1, z, 0]); seen.add(bk); } continue; }
      if (!wCanSpread(x, y, z) || l >= WFLOW.range) continue;
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + a, nz = z + c, nk = wkey(nx, y, nz), nid = getB(nx, y, nz);
        if (nid === 255 || seen.has(nk)) continue;
        if (wReplace(nid)) { changes.push([nx, y, nz, l + 1]); seen.add(nk); }
        else if (nid === B.WATER && WLVL.has(nk) && WLVL.get(nk) > l + 1) { changes.push([nx, y, nz, l + 1]); seen.add(nk); }
      }
    } else if (WLVL.has(k)) { WLVL.delete(k); flowCells.delete(k); }      // something replaced it
  }
  if (WLVL.size > WFLOW.maxCells) for (let i = changes.length - 1; i >= 0; i--) if (changes[i][3] !== null && !WLVL.has(wkey(changes[i][0], changes[i][1], changes[i][2]))) changes.splice(i, 1);
  for (const [x, y, z, l] of changes) {
    if (l !== null && getB(x, y, z) !== B.WATER && !wReplace(getB(x, y, z))) continue;
    wSet(x, y, z, l);
  }
  if (changes.length && typeof quenchLava === 'function') quenchLava();
}

// pouring: let the old code do its thing (lava, bot cooldowns, sounds), then take back its instant spread
const _placeWaterFlow = placeWater;
placeWater = function (x, y, z) {
  const r = _placeWaterFlow(x, y, z);
  if (!r) return r;
  const k = wkey(x, y, z), flows = waterFlows.get(k);
  if (flows) {
    _wfApplying = true;
    try { for (const [a, b, c] of flows) { const fk = wkey(a, b, c); if (flowCells.has(fk) && !WLVL.has(fk) && isWater(a, b, c)) { flowCells.delete(fk); setB(a, b, c, 0); } } }
    finally { _wfApplying = false; }
    waterFlows.delete(k);
  }
  if (isWater(x, y, z)) { WLVL.delete(k); flowCells.delete(k); wActivate(x, y, z); }
  return r;
};
// any block change wakes up water next to it (break a lake's bank → it pours out; place a block in a flow → it re-routes)
const _setBFlow = setB;
setB = function (x, y, z, id) {
  const r = _setBFlow(x, y, z, id);
  if (r && !_wfApplying && state === 'play') {
    const k = wkey(x, y, z);
    if (id !== B.WATER && WLVL.has(k)) { WLVL.delete(k); flowCells.delete(k); }
    if (id === B.WATER && !flowCells.has(k)) WLVL.delete(k);
    wActivate(x, y, z);
  }
  return r;
};
let _wfT = 0;
const _gameTickFlow = gameTick;
gameTick = function () {
  _gameTickFlow();
  if (!game || (typeof NET !== 'undefined' && NET.role === 'client')) return;      // online guests get the host's blocks
  if (++_wfT % WFLOW.every === 0) waterStep();
};
const _startGameFlow = startGame;
startGame = function (...a) { WLVL.clear(); WACT = new Set(); return _startGameFlow(...a); };

// lower water looks lower: each top corner sits at the average height of the water cells around it
const _quadFlow = quad;
quad = function (g, x, y, z, F, tile, sh, yTop) {
  const n0 = g.p.length;
  _quadFlow(g, x, y, z, F, tile, sh, yTop);
  if (yTop === undefined || yTop === 1 || getB(x, y, z) !== B.WATER || !WLVL.size) return;
  for (let k = 0; k < 4; k++) {
    const c = F.c[k]; if (c[1] !== 1) continue;
    let s = 0, n = 0, full = false;
    for (const ox of [c[0] - 1, c[0]]) for (const oz of [c[2] - 1, c[2]]) {
      const cx = x + ox, cz = z + oz; if (!isWater(cx, y, cz)) continue;
      const h = wHeight(cx, y, cz); if (h >= 1) { full = true; break; } s += h; n++;
    }
    g.p[n0 + k * 3 + 1] = y + (full ? 1 : n ? s / n : yTop);
  }
};
