// ===== jzzo-slowdrain: when you remove a water / lava SOURCE, the flow fades away slowly instead of vanishing at once =====
// (jzd-sourcedrain used to delete every flowing cell the instant its source was gone.) Now the flow retreats ring by ring,
// starting from the far end and moving back towards where the source was: water about 0.3 s per ring, lava slower (0.5 s).
// If you put a source back (or another source reaches it) while it's fading, the rest stays. Setting: CFG.slowDrain (default on).
if (CFG.slowDrain === undefined) CFG.slowDrain = true; DEF.slowDrain = true;
const SD = { jobs: [] };
const _drainUnfedSD = drainUnfed;
drainUnfed = function (x, y, z, liquid) {
  if (!CFG.slowDrain) return _drainUnfedSD(x, y, z, liquid);
  const cells = [], _w = wSet, _l = lSet;                                       // let the old code work out WHICH cells are unfed, but just collect them
  wSet = function (a, b, c, v) { if (v === null && liquid === B.WATER) cells.push([a, b, c]); else _w(a, b, c, v); };
  lSet = function (a, b, c, v) { if (v === null && liquid === B.LAVA) cells.push([a, b, c]); else _l(a, b, c, v); };
  try { _drainUnfedSD(x, y, z, liquid); } finally { wSet = _w; lSet = _l; }
  if (!cells.length) return;
  const rings = new Map();                                                       // group by distance from the old source
  for (const c of cells) { const d = Math.abs(c[0] - x) + Math.abs(c[1] - y) + Math.abs(c[2] - z); (rings.get(d) || rings.set(d, []).get(d)).push(c); }
  const order = [...rings.keys()].sort((a, b) => b - a).map(k => rings.get(k));  // farthest ring first
  SD.jobs.push({ liquid, order, next: tick + 2, every: liquid === B.LAVA ? 10 : 6 });
};
function sdFed(liquid, cell) {                                                   // is this cell touching a (new) source now?
  const LV = liquid === B.LAVA ? LLVL : WLVL;
  for (const [da, db, dc] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]]) {
    const a = cell[0] + da, b = cell[1] + db, c = cell[2] + dc;
    if (getB(a, b, c) === liquid && !LV.has(wkey(a, b, c))) return true;
  }
  return false;
}
const _gameTickSD = gameTick;
gameTick = function () {
  const t0 = tick; _gameTickSD();
  if (tick === t0 || !SD.jobs.length || !game) return;
  for (const j of SD.jobs) {
    if (tick < j.next) continue;
    const ring = j.order.shift(); j.next = tick + j.every;
    if (!ring) continue;
    if (j.order.flat().some(c => sdFed(j.liquid, c)) || ring.some(c => sdFed(j.liquid, c))) { j.order.length = 0; continue; }   // a source is back: stop draining
    const LV = j.liquid === B.LAVA ? LLVL : WLVL, clear = j.liquid === B.LAVA ? lSet : wSet;
    for (const c of ring) if (getB(c[0], c[1], c[2]) === j.liquid && LV.has(wkey(c[0], c[1], c[2]))) clear(c[0], c[1], c[2], null);
  }
  SD.jobs = SD.jobs.filter(j => j.order.length);
};
const _startGameSD = startGame;
startGame = function (...a) { SD.jobs.length = 0; return _startGameSD(...a); };
G.startGame = startGame;
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'skyCycle' || x[0] === 'botPunish')) || MENU[2];
  let i = sec.rows.findIndex(x => x[0] === 'skyCycle'); if (i < 0) i = sec.rows.findIndex(x => x[0] === 'botPunish');
  sec.rows.splice(i + 1, 0, ['slowDrain', 'Water / lava fades slowly when you remove the source', 'tg']);
})();
buildMenu();
