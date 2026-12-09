// ================= NO SOURCE, NO FLOW =================
// When a water or lava SOURCE block is gone (scooped up, blocked with a block, or lava hardened by water), the flowing
// water / lava it was feeding disappears right away instead of hanging around or draining slowly ring by ring.
// Flow that is still touching another source keeps flowing as normal.
const DRAIN_MAX = 4000;
function drainUnfed(x, y, z, liquid) {
  const LV = liquid === B.LAVA ? LLVL : WLVL;
  const clear = liquid === B.LAVA ? (a, b, c) => lSet(a, b, c, null) : (a, b, c) => wSet(a, b, c, null);
  const N6 = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]];
  const isSrc = (a, b, c) => getB(a, b, c) === liquid && !LV.has(wkey(a, b, c));
  // every flowing cell connected to the old source
  const seen = new Set(), comp = [], q = [];
  for (const [a, b, c] of N6) { const k = wkey(x + a, y + b, z + c); if (LV.has(k) && getB(x + a, y + b, z + c) === liquid) { seen.add(k); q.push([x + a, y + b, z + c]); } }
  let fed = false;
  while (q.length && !fed) {
    const [a, b, c] = q.pop(); comp.push([a, b, c]);
    if (comp.length > DRAIN_MAX) return;                                    // huge: leave it to the normal flow code
    for (const [da, db, dc] of N6) {
      const na = a + da, nb = b + db, nc = c + dc;
      if (db === -1) { /* flow never comes UP from below */ }
      else if (isSrc(na, nb, nc)) { fed = true; break; }                   // still fed by another source
      const k = wkey(na, nb, nc);
      if (!seen.has(k) && LV.has(k) && getB(na, nb, nc) === liquid) { seen.add(k); q.push([na, nb, nc]); }
    }
  }
  if (fed) return;
  for (const [a, b, c] of comp) clear(a, b, c);
}
const _setBDrain = setB;
setB = function (x, y, z, id) {
  const before = getB(x, y, z);
  const liquid = before === B.WATER ? B.WATER : before === B.LAVA ? B.LAVA : 0;
  const wasSource = liquid && !(liquid === B.LAVA ? LLVL : WLVL).has(wkey(x, y, z));
  const r = _setBDrain(x, y, z, id);
  if (wasSource && id !== liquid && state === 'play' && game && !(typeof NET !== 'undefined' && NET.role === 'client')) drainUnfed(x, y, z, liquid);
  return r;
};
