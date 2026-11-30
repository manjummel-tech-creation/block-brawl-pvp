// ===== jq-waterpace: water you can take back =====
// 1) A freshly poured source waits 1.5 s before its first spread, the first ring waits another 1 s, the second 0.5 s,
//    then it spreads at the normal pace (0.5 s per ring). So a quick pour-and-scoop (clutch, web wash, block a path)
//    doesn't leave a big square behind. Falling water still falls straight away.
// 2) Scooping a source takes every bit of flowing water that came from it away at once, instead of it draining ring by
//    ring. (Water fed by another source just flows back in from that one.)
const WPACE = { source: 30, ring1: 20, ring2: 10 };       // ticks a cell must exist before it spreads (20 ticks = 1 s)
const WBORN = new Map();                                  // "x,y,z" -> tick it became water (poured or flowed)
const _placeWaterPace = placeWater;
placeWater = function (x, y, z) {
  const r = _placeWaterPace(x, y, z);
  if (r && getB(x, y, z) === B.WATER) WBORN.set(wkey(x, y, z), tick);
  return r;
};
const _wSetPace = wSet;
wSet = function (x, y, z, lvl) {
  const k = wkey(x, y, z), was = getB(x, y, z) === B.WATER;
  const r = _wSetPace(x, y, z, lvl);
  if (lvl === null) WBORN.delete(k); else if (!was) WBORN.set(k, tick);
  return r;
};
const _waterStepPace = waterStep;
waterStep = function () {
  const hold = [];
  for (const k of WACT) {
    const b = WBORN.get(k); if (b === undefined) continue;
    const p = k.split(','); if (!isWater(+p[0], +p[1], +p[2])) continue;
    const flowing = WLVL.has(k), lvl = flowing ? WLVL.get(k) : -1;          // -1 = a source
    const need = lvl === -1 ? WPACE.source : lvl === 1 ? WPACE.ring1 : lvl === 2 ? WPACE.ring2 : 0;
    if (tick - b < need) hold.push(k);
  }
  for (const k of hold) WACT.delete(k);
  try { return _waterStepPace(); } finally { for (const k of hold) WACT.add(k); }
};
const _pickupWaterPace = pickupWater;
pickupWater = function (x, y, z) {
  const r = _pickupWaterPace(x, y, z);
  if (!r) return r;
  WBORN.delete(wkey(x, y, z));
  // everything flowing that's connected to where the source was goes too
  const seen = new Set(), q = [[x + 1, y, z], [x - 1, y, z], [x, y - 1, z], [x, y, z + 1], [x, y, z - 1], [x, y + 1, z]], gone = [];
  while (q.length && gone.length < 3000) {
    const c = q.pop(), k = wkey(c[0], c[1], c[2]);
    if (seen.has(k)) continue; seen.add(k);
    if (!WLVL.has(k) || !isWater(c[0], c[1], c[2])) continue;
    gone.push(c);
    for (const [a, b, d] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) q.push([c[0] + a, c[1] + b, c[2] + d]);
  }
  for (const c of gone) wSet(c[0], c[1], c[2], null);
  return r;
};
const _startGamePace = startGame;
startGame = function (...a) { WBORN.clear(); return _startGamePace(...a); };
G.startGame = startGame;
